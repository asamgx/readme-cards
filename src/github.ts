import { calculateStreak, type Day } from "./streak.ts";
import { CardError, type Activity, type Language, type Repo, type Stats, type Streak, type Year } from "./types.ts";

type GraphError = { type?: string; message: string };

// Requests for the same data in different designs share one answer while this instance is running.
const recent = new Map<string, { at: number; value: Promise<unknown> }>();
const KEEP_MS = 10 * 60 * 1000;

function remember<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = recent.get(key);
  if (hit && Date.now() - hit.at < KEEP_MS) return hit.value as Promise<T>;
  if (recent.size > 200) recent.clear();
  const value = load();
  recent.set(key, { at: Date.now(), value });
  value.catch(() => recent.delete(key));
  return value;
}

export const forget = () => recent.clear();

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new CardError("GITHUB_TOKEN is not set on this deployment.");
  const res = await fetch(url, {
    ...init,
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "readme-cards" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  return (await res.json()) as T;
}

async function graphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const { data, errors } = await call<{ data?: T; errors?: GraphError[] }>("https://api.github.com/graphql", { method: "POST", body: JSON.stringify({ query, variables }) });
  if (errors?.some((e) => e.type === "NOT_FOUND")) throw new CardError("GitHub has no user or repo with that name.");
  if (errors?.length || !data) throw new Error(`GitHub query failed: ${errors?.map((e) => e.type ?? "unknown").join(", ") ?? "no data"}`);
  return data;
}

type Page<T> = { nodes: T[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } };

async function ownedRepos<T>(login: string, fields: string, filter = ""): Promise<T[]> {
  const all: T[] = [];
  let after: string | null = null;
  do {
    const data: { user: { repositories: Page<T> } } = await graphql(
      `query($login:String!,$after:String){user(login:$login){repositories(first:100,after:$after,ownerAffiliations:OWNER${filter}){nodes{${fields}} pageInfo{hasNextPage endCursor}}}}`,
      { login, after },
    );
    const { nodes, pageInfo } = data.user.repositories;
    all.push(...nodes);
    after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
  } while (after);
  return all;
}

/** Commit search covers all time, and includes the private repos the token can read. */
async function countCommits(query: string): Promise<number> {
  const found = await call<{ total_count: number; incomplete_results: boolean }>(`https://api.github.com/search/commits?per_page=1&q=${encodeURIComponent(query)}`);
  if (found.incomplete_results) throw new Error("GitHub's commit search timed out");
  return found.total_count;
}

export const getStats = (login: string): Promise<Stats> =>
  remember(`stats:${login}`, async () => {
    const [{ user }, repos, commits] = await Promise.all([
      graphql<{ user: { name: string | null; login: string; pullRequests: { totalCount: number }; issues: { totalCount: number } } }>(
        "query($login:String!){user(login:$login){name login pullRequests{totalCount} issues{totalCount}}}", { login }),
      ownedRepos<{ stargazerCount: number }>(login, "stargazerCount"),
      countCommits(`author:${login}`),
    ]);
    return {
      name: user.name || user.login,
      commits,
      prs: user.pullRequests.totalCount,
      issues: user.issues.totalCount,
      stars: repos.reduce((n, r) => n + r.stargazerCount, 0),
    };
  });

type RepoLanguages = { pushedAt?: string | null; languages: { edges: { size: number; node: { name: string; color: string | null } }[] } };

const allLanguages = (login: string) =>
  remember(`langs:${login}`, () => ownedRepos<RepoLanguages>(login, "pushedAt languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}", ",isFork:false"));

/** The `count` largest languages. Percentages are shares of the languages shown. */
export function topLanguages(repos: RepoLanguages[], count: number, hide: string[]): Language[] {
  const hidden = new Set(hide.map((h) => h.toLowerCase()));
  const sizes = new Map<string, { size: number; color: string }>();
  for (const { languages } of repos) for (const { size, node } of languages.edges) {
    if (hidden.has(node.name.toLowerCase())) continue;
    sizes.set(node.name, { size: (sizes.get(node.name)?.size ?? 0) + size, color: node.color ?? "#858585" });
  }
  const top = [...sizes].filter(([, l]) => l.size > 0).sort((a, b) => b[1].size - a[1].size).slice(0, count);
  const total = top.reduce((n, [, l]) => n + l.size, 0);
  return top.map(([name, { size, color }]) => ({ name, color, percent: (size / total) * 100 }));
}

/** With `days`, only repos pushed to in that many days count. */
export async function getLanguages(login: string, count: number, hide: string[], days?: number): Promise<Language[]> {
  const repos = await allLanguages(login);
  const since = days ? Date.now() - days * 86_400_000 : -Infinity;
  const langs = topLanguages(days ? repos.filter((r) => r.pushedAt && Date.parse(r.pushedAt) >= since) : repos, count, hide);
  if (!langs.length) throw new CardError(days ? `There are no languages to show from the last ${days} ${days === 1 ? "day" : "days"}.` : "There are no languages to show.");
  return langs;
}

export const getStreak = (login: string): Promise<Streak> =>
  remember(`streak:${login}`, async () => {
    const { user } = await graphql<{ user: { contributionsCollection: { contributionYears: number[] } } }>(
      "query($login:String!){user(login:$login){contributionsCollection{contributionYears}}}", { login });
    type Calendar = { user: { contributionsCollection: { contributionCalendar: { weeks: { contributionDays: { date: string; contributionCount: number }[] }[] } } } };
    const years = await Promise.all(user.contributionsCollection.contributionYears.map((year) =>
      graphql<Calendar>(
        "query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}",
        { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` })));
    const days: Day[] = years.flatMap((y) => y.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))));
    return calculateStreak(days, new Date().toISOString().slice(0, 10));
  });

const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

export const getActivity = (login: string): Promise<Activity> =>
  remember(`activity:${login}`, async () => {
    type Calendar = { totalContributions: number; weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: string }[] }[] };
    const { user } = await graphql<{ user: { contributionsCollection: { contributionCalendar: Calendar } } }>(
      "query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}", { login });
    const { totalContributions, weeks } = user.contributionsCollection.contributionCalendar;
    return {
      total: totalContributions,
      weeks: weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: Math.max(0, LEVELS.indexOf(d.contributionLevel)) }))),
    };
  });

/** Counts from 1 January to today, and over the same days last year, so the comparison is fair at any time of the year. */
export const getYear = (login: string, now = new Date()): Promise<Year> =>
  remember(`year:${login}`, async () => {
    const today = now.toISOString().slice(0, 10);
    const year = Number(today.slice(0, 4));
    const count = async (from: string, to: string): Promise<Year["now"]> => {
      type Counts = { totalPullRequestContributions: number; contributionCalendar: { totalContributions: number; weeks: { contributionDays: { contributionCount: number }[] }[] } };
      const [{ user }, commits] = await Promise.all([
        graphql<{ user: { contributionsCollection: Counts } }>(
          "query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){totalPullRequestContributions contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}}}",
          { login, from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` }),
        countCommits(`author:${login} author-date:${from}..${to}`),
      ]);
      const { totalPullRequestContributions: prs, contributionCalendar: calendar } = user.contributionsCollection;
      const days = calendar.weeks.flatMap((w) => w.contributionDays).filter((d) => d.contributionCount > 0).length;
      return { contributions: calendar.totalContributions, commits, prs, days };
    };
    const sameDay = today.slice(4).replace("-02-29", "-02-28");
    const [current, before] = await Promise.all([count(`${year}-01-01`, today), count(`${year - 1}-01-01`, `${year - 1}${sameDay}`)]);
    return { year, now: current, before };
  });

type RepoNode = { name: string; description: string | null; isPrivate: boolean; stargazerCount: number; primaryLanguage: { name: string; color: string | null } | null };
const REPO_FIELDS = "name description isPrivate stargazerCount primaryLanguage{name color}";
const toRepo = (r: RepoNode): Repo => ({
  name: r.name,
  description: r.description ?? "",
  stars: r.stargazerCount,
  ...(r.primaryLanguage && { language: { name: r.primaryLanguage.name, color: r.primaryLanguage.color ?? "#858585" } }),
});

/** The public repo pushed to most recently. Skips forks, archived repos, the profile repo and any in `skip`. */
export async function getLatestRepo(login: string, skip: string[]): Promise<Repo> {
  const repos = await remember(`latest:${login}`, async () => {
    const { user } = await graphql<{ user: { repositories: { nodes: (RepoNode & { isArchived: boolean })[] } } }>(
      `query($login:String!){user(login:$login){repositories(first:50,privacy:PUBLIC,isFork:false,ownerAffiliations:OWNER,orderBy:{field:PUSHED_AT,direction:DESC}){nodes{${REPO_FIELDS} isArchived}}}}`, { login });
    return user.repositories.nodes.filter((r) => !r.isPrivate && !r.isArchived);
  });
  const skipped = new Set([login, ...skip].map((s) => s.toLowerCase()));
  const latest = repos.find((r) => !skipped.has(r.name.toLowerCase()));
  if (!latest) throw new CardError("There is no public repo to show.");
  return toRepo(latest);
}

export const getRepo = (login: string, name: string): Promise<Repo> =>
  remember(`pin:${login}/${name.toLowerCase()}`, async () => {
    const { repository } = await graphql<{ repository: RepoNode }>(
      `query($login:String!,$name:String!){repository(owner:$login,name:$name){${REPO_FIELDS}}}`, { login, name });
    // The token may be able to read private repos. Never show one, or admit that it exists.
    if (repository.isPrivate) throw new CardError("GitHub has no user or repo with that name.");
    return toRepo(repository);
  });
