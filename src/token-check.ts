const WARN_DAYS = 30;

/**
 * Finds out when GITHUB_TOKEN expires. When that is close, asks the "Token
 * reminder" workflow in this project's own repo to open an issue. The workflow
 * does it because GitHub does not notify you about issues you open yourself.
 */
export async function checkToken(now: Date): Promise<string> {
  const headers = { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "user-agent": "readme-cards" };
  const me = await fetch("https://api.github.com/user", { headers, signal: AbortSignal.timeout(8000) });
  if (!me.ok) throw new Error(`GitHub refused the token with status ${me.status}`);

  // Looks like "2027-12-28 22:00:00 UTC". Tokens that never expire do not have it.
  const date = me.headers.get("github-authentication-token-expiration")?.slice(0, 10);
  if (!date) return "The token has no expiry date.";
  const days = Math.ceil((Date.parse(date + "T00:00:00Z") - now.getTime()) / 86_400_000);
  if (days > WARN_DAYS) return `The token expires in ${days} days.`;

  const { VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: repo } = process.env;
  if (!owner || !repo) throw new Error(`The token expires in ${days} days, but this project is not connected to a GitHub repo`);
  const sent = await fetch(`https://api.github.com/repos/${owner}/${repo}/dispatches`, {
    method: "POST",
    headers,
    body: JSON.stringify({ event_type: "token-expiring", client_payload: { date } }),
    signal: AbortSignal.timeout(8000),
  });
  if (!sent.ok) throw new Error(`The token expires in ${days} days, but the reminder failed with status ${sent.status}`);
  return `The token expires in ${days} days. Sent a reminder.`;
}
