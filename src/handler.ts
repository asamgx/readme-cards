import { blocks } from "./designs/blocks.ts";
import { sentences } from "./designs/sentences.ts";
import { squares } from "./designs/squares.ts";
import { tidy } from "./designs/tidy.ts";
import { unwrapped } from "./designs/unwrapped.ts";
import { errorCard } from "./error-card.ts";
import { getActivity, getLanguages, getLatestRepo, getRepo, getStats, getStreak, getYear } from "./github.ts";
import { items, readLook, visibleParts, whole, type Card } from "./options.ts";
import type { DesignName } from "./themes.ts";
import { CardError, type Design } from "./types.ts";

export const designs: Record<DesignName, Design> = { blocks, tidy, squares, sentences, unwrapped };

const HOUR = 3600;
const DAY = 24 * HOUR;

// Vercel keeps a card fresh for 4 hours. After that it still answers at once
// with the old card for up to 30 days, and fetches a new one in the background.
// If GitHub fails, the old card stays.
const CACHE_CARD = {
  "cache-control": `public, max-age=${HOUR}`,
  "vercel-cdn-cache-control": `s-maxage=${4 * HOUR}, stale-while-revalidate=${30 * DAY}, stale-if-error=${30 * DAY}`,
};
const CACHE_ERROR = { "cache-control": "public, max-age=60", "vercel-cdn-cache-control": "s-maxage=60" };

function respond(svg: string, cache: Record<string, string>, status = 200): Response {
  return new Response(svg, {
    status,
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; font-src data:",
      "x-content-type-options": "nosniff",
      ...cache,
    },
  });
}

function allowedUser(q: URLSearchParams): string {
  const name = q.get("username")?.trim().toLowerCase();
  if (!name) throw new CardError("Add ?username= to the URL.");
  const allowed = (process.env.ALLOWED_USERNAMES || "asamgx").split(",").map((s) => s.trim().toLowerCase());
  if (!allowed.includes(name)) throw new CardError("This copy does not serve cards for that username.");
  return name;
}

async function draw(card: Card, q: URLSearchParams): Promise<string> {
  const user = allowedUser(q);
  const { design, look } = readLook(q, card);
  const d = designs[design];
  switch (card) {
    case "stats": {
      const show = visibleParts(q, ["commits", "prs", "stars", "issues"]);
      return d.stats(await getStats(user), show, look);
    }
    case "top-langs": {
      const days = whole(q, "days", 0, 1, 3650) || undefined;
      return d.langs(await getLanguages(user, whole(q, "langs_count", 8, 1, 8), items(q, "hide"), days), look, days);
    }
    case "streak": {
      const show = visibleParts(q, ["current", "total", "longest"]);
      return d.streak(await getStreak(user), show, look);
    }
    case "pin": {
      const repo = q.get("repo")?.trim();
      if (!repo || !/^[\w.-]{1,100}$/.test(repo)) throw new CardError("Add the name of a repo, such as &repo=my-project.");
      return d.pin(repo === "latest" ? await getLatestRepo(user, items(q, "hide")) : await getRepo(user, repo), look);
    }
    case "activity":
      return d.activity(await getActivity(user), look);
    case "year": {
      const show = visibleParts(q, ["contributions", "commits", "prs", "days"]);
      return d.year(await getYear(user), show, look);
    }
  }
}

export async function handle(card: Card, request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const dark = q.get("theme")?.toLowerCase() === "dark";
  try {
    return respond(await draw(card, q), CACHE_CARD);
  } catch (e) {
    // GitHub's image proxy only shows a 200, so mistakes in the URL use one.
    if (e instanceof CardError) return respond(errorCard(e.message, dark), CACHE_ERROR);
    // A 5xx tells Vercel to keep serving the last good card.
    console.error(`${card}: ${e instanceof Error ? e.message : "unknown error"}`);
    return respond(errorCard("GitHub did not answer in time. Try again in a minute.", dark), CACHE_ERROR, 503);
  }
}

/** Sends the visitor to the repo that `/pin?repo=latest` shows, since a link in a README cannot change by itself. */
export async function openLatest(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const go = (path: string, cache: Record<string, string>) => new Response(null, { status: 302, headers: { location: `https://github.com/${path}`, ...cache } });
  let user: string;
  try {
    user = allowedUser(q);
  } catch (e) {
    return new Response((e as Error).message, { status: 404, headers: { "content-type": "text/plain; charset=utf-8", ...CACHE_ERROR } });
  }
  try {
    return go(`${user}/${(await getLatestRepo(user, items(q, "hide"))).name}`, CACHE_CARD);
  } catch {
    return go(`${user}?tab=repositories`, CACHE_ERROR);
  }
}
