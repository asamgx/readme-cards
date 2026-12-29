import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { forget, getYear, topLanguages } from "../src/github.ts";
import { handle, openLatest } from "../src/handler.ts";
import type { Card } from "../src/options.ts";
import { checkToken } from "../src/token-check.ts";
import { checkSvg } from "./svg.ts";

const TOKEN = "secret-token-value";
const realFetch = globalThis.fetch;
const realError = console.error;
let calls: { url: string; body: { query: string; variables: Record<string, string> } | null }[];
let logs: string[];
let reply: (url: string, query: string, vars: Record<string, string>) => unknown;

const today = new Date().toISOString().slice(0, 10);
const lang = (name: string, size: number) => ({ size, node: { name, color: "#123456" } });
const page = (nodes: unknown[], next: string | null = null) => ({ data: { user: { repositories: { nodes, pageInfo: { hasNextPage: !!next, endCursor: next } } } } });

const node = (name: string, more = {}) => ({ name, description: `About ${name}`, isPrivate: false, isArchived: false, stargazerCount: 2, primaryLanguage: null, ...more });

function github(url: string, query: string, vars: Record<string, string>): unknown {
  if (url.includes("/search/commits")) return { total_count: 3943, incomplete_results: false };
  if (query.includes("pullRequests")) return { data: { user: { name: "Andrew", login: "asamgx", pullRequests: { totalCount: 584 }, issues: { totalCount: 0 } } } };
  if (query.includes("stargazerCount}")) return vars.after ? page([{ stargazerCount: 1 }]) : page([{ stargazerCount: 60 }, { stargazerCount: 40 }], "next");
  if (query.includes("languages(")) return page([{ pushedAt: "2020-01-01T00:00:00Z", languages: { edges: [lang("Go", 300), lang("HTML", 900)] } }, { pushedAt: `${today}T00:00:00Z`, languages: { edges: [lang("Go", 300), lang("Lua", 200)] } }]);
  if (query.includes("contributionLevel")) return { data: { user: { contributionsCollection: { contributionCalendar: { totalContributions: 5, weeks: [{ contributionDays: [{ date: today, contributionCount: 5, contributionLevel: "FOURTH_QUARTILE" }] }] } } } } };
  if (query.includes("PUSHED_AT")) return { data: { user: { repositories: { nodes: [node("asamgx"), node("secret", { isPrivate: true }), node("old", { isArchived: true }), node("Newest"), node("second")] } } } };
  if (query.includes("totalPullRequestContributions")) return { data: { user: { contributionsCollection: { totalPullRequestContributions: 7, contributionCalendar: { totalContributions: 12, weeks: [{ contributionDays: [{ contributionCount: 12 }, { contributionCount: 0 }] }] } } } } };
  if (query.includes("contributionYears")) return { data: { user: { contributionsCollection: { contributionYears: [Number(today.slice(0, 4))] } } } };
  if (query.includes("contributionCalendar")) return { data: { user: { contributionsCollection: { contributionCalendar: { weeks: [{ contributionDays: [{ date: today, contributionCount: 5 }] }] } } } } };
  if (query.includes("repository(")) return { data: { repository: { name: "echo-engine", description: "An HTTP service", isPrivate: vars.name === "hidden", stargazerCount: 1, primaryLanguage: null } } };
  throw new Error("unexpected query");
}

beforeEach(() => {
  forget();
  calls = [];
  logs = [];
  reply = github;
  process.env.GITHUB_TOKEN = TOKEN;
  delete process.env.ALLOWED_USERNAMES;
  console.error = (...a) => void logs.push(a.join(" "));
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url, body });
    const out = reply(url, body?.query ?? "", body?.variables ?? {});
    return out instanceof Response ? out : Response.json(out);
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

async function get(card: Card, query: string) {
  const res = await handle(card, new Request(`https://cards.test/${card}?${query}`));
  const svg = await res.text();
  checkSvg(svg);
  assert.match(res.headers.get("content-type")!, /^image\/svg\+xml/);
  assert.ok(!svg.includes(TOKEN) && !logs.join().includes(TOKEN), "the token stays secret");
  return { res, svg, cdn: res.headers.get("vercel-cdn-cache-control")!, failed: svg.includes("could not be drawn") };
}

test("stats adds stars over every page of repos and is cached for a long time", async () => {
  const { res, svg, cdn } = await get("stats", "username=asamgx");
  assert.equal(res.status, 200);
  assert.match(svg, /3,943 commits, 584 pull requests, 101 stars, 0 issues/);
  assert.match(cdn, /s-maxage=14400, stale-while-revalidate=2592000, stale-if-error=2592000/);
});

test("a second design reuses the same GitHub answer", async () => {
  await get("stats", "username=asamgx");
  const before = calls.length;
  await get("stats", "username=ASAMGX&design=tidy");
  assert.equal(calls.length, before);
});

test("top-langs hides by name, ignoring case", async () => {
  const { svg } = await get("top-langs", "username=asamgx&hide=html,Jupyter%20Notebook");
  assert.match(svg, /Go 75\.0%, Lua 25\.0%/);
  assert.equal((await get("top-langs", "username=asamgx&hide=html,go,lua")).failed, true);
});

test("top-langs can count only repos pushed to lately", async () => {
  const { svg } = await get("top-langs", "username=asamgx&days=30&design=tidy");
  assert.match(svg, /in the last 30 days: Go 60\.0%, Lua 40\.0%/);
  assert.match(svg, />Recent languages</);
  assert.equal((await get("top-langs", "username=asamgx&days=30&hide=go,lua")).failed, true);
  assert.equal((await get("top-langs", "username=asamgx&days=0")).failed, true);
});

test("top languages are limited, then add up to 100", () => {
  const top = topLanguages([{ languages: { edges: [lang("A", 5), lang("B", 3), lang("C", 2)] } }], 2, []);
  assert.deepEqual(top.map((l) => [l.name, l.percent]), [["A", 62.5], ["B", 37.5]]);
});

test("streak draws", async () => {
  assert.match((await get("streak", "username=asamgx")).svg, /current streak 1 day/);
});

test("pin draws a public repo and never a private one", async () => {
  assert.equal((await get("pin", "username=asamgx&repo=echo-engine")).failed, false);
  const hidden = await get("pin", "username=asamgx&repo=hidden");
  assert.equal(hidden.failed, true);
  assert.ok(!hidden.svg.includes("An HTTP service"));
  reply = () => ({ data: { repository: null }, errors: [{ type: "NOT_FOUND", message: "x" }] });
  assert.equal((await get("pin", "username=asamgx&repo=missing")).svg, hidden.svg, "a private repo looks the same as a missing one");
});

test("anyone not on the list gets an error card without a call to GitHub", async () => {
  for (const q of ["username=someone", "username=", "", "username=asamgx,someone"]) {
    const { failed, cdn } = await get("stats", q);
    assert.ok(failed, q);
    assert.equal(cdn, "s-maxage=60");
  }
  assert.equal(calls.length, 0);
  process.env.ALLOWED_USERNAMES = "one, Someone";
  assert.equal((await get("stats", "username=someone")).failed, false);
  assert.equal((await get("stats", "username=asamgx")).failed, true);
});

test("bad options get an error card without a call to GitHub", async () => {
  for (const q of ["design=neon", "theme=blue", "width=9999", "width=1e3", "bg_color=red", "bg_color=%22onload", "show_icons=maybe", "hide=nothing", "hide=commits,prs,stars,issues"]) {
    assert.equal((await get("stats", `username=asamgx&${q}`)).failed, true, q);
  }
  assert.equal((await get("pin", "username=asamgx&repo=a/b")).failed, true);
  assert.equal((await get("top-langs", "username=asamgx&langs_count=9")).failed, true);
  assert.equal(calls.length, 0);
});

test("when GitHub fails the answer is a 503, so Vercel keeps the old card", async () => {
  for (const fail of [() => new Response("no", { status: 502 }), () => ({ errors: [{ type: "RATE_LIMITED", message: TOKEN }] }), () => { throw new Error("network down"); }]) {
    reply = fail;
    const { res, failed } = await get("stats", "username=asamgx");
    assert.equal(res.status, 503);
    assert.ok(failed);
  }
  reply = github;
  assert.equal((await get("stats", "username=asamgx")).res.status, 200, "a failure is not remembered");
});

test("a missing token is explained", async () => {
  delete process.env.GITHUB_TOKEN;
  assert.match((await get("stats", "username=asamgx")).svg, /GITHUB_TOKEN is not set/);
});

test("activity draws", async () => {
  assert.match((await get("activity", "username=asamgx")).svg, /5 contributions in the last year/);
});

test("repo=latest skips the profile repo, private and archived repos, and any that are hidden", async () => {
  assert.match((await get("pin", "username=asamgx&repo=latest")).svg, /Newest: About Newest/);
  assert.match((await get("pin", "username=asamgx&repo=latest&hide=newest")).svg, /second: About second/);
  assert.equal((await get("pin", "username=asamgx&repo=latest&hide=newest,second")).failed, true);
});

test("latest sends people to the repo on GitHub, and only for allowed users", async () => {
  const open = (q: string) => openLatest(new Request(`https://cards.test/latest?${q}`));
  const res = await open("username=asamgx");
  assert.deepEqual([res.status, res.headers.get("location")], [302, "https://github.com/asamgx/Newest"]);
  assert.equal((await open("username=evil.com/x")).status, 404);
  forget();
  reply = () => new Response("no", { status: 502 });
  assert.equal((await open("username=asamgx")).headers.get("location"), "https://github.com/asamgx?tab=repositories");
});

test("the token check sends one reminder, and only in the last 30 days", async () => {
  process.env.VERCEL_GIT_REPO_OWNER = "asamgx";
  process.env.VERCEL_GIT_REPO_SLUG = "readme-cards";
  reply = (url) => url.endsWith("/user") ? new Response("{}", { headers: { "github-authentication-token-expiration": "2027-12-28 22:00:00 UTC" } }) : new Response(null, { status: 204 });
  assert.match(await checkToken(new Date("2027-11-27T08:00:00Z")), /expires in 31 days\.$/);
  assert.equal(calls.length, 1);
  assert.match(await checkToken(new Date("2027-11-29T08:00:00Z")), /Sent a reminder/);
  assert.equal(calls.at(-1)!.url, "https://api.github.com/repos/asamgx/readme-cards/dispatches");
  assert.deepEqual((calls.at(-1)!.body as unknown as { client_payload: unknown }).client_payload, { date: "2027-12-28" });
  reply = () => new Response("{}");
  assert.match(await checkToken(new Date()), /no expiry/);
  reply = () => new Response("no", { status: 401 });
  await assert.rejects(checkToken(new Date()), /status 401/);
});

test("year counts both years up to the same day, also on 29 February", async () => {
  assert.match((await get("year", "username=asamgx&hide=commits")).svg, /12 contributions, was 12; 7 pull requests, was 7; 1 active day, was 1/);
  forget();
  calls = [];
  await getYear("asamgx", new Date("2028-02-29T12:00:00Z"));
  assert.deepEqual(calls.flatMap((c) => c.body ? [`${c.body.variables.from} ${c.body.variables.to}`] : []), ["2028-01-01T00:00:00Z 2028-02-29T23:59:59Z", "2027-01-01T00:00:00Z 2027-02-28T23:59:59Z"]);
  assert.deepEqual(calls.flatMap((c) => c.body ? [] : [new URL(c.url).searchParams.get("q")]), ["author:asamgx author-date:2028-01-01..2028-02-29", "author:asamgx author-date:2027-01-01..2027-02-28"]);
});
