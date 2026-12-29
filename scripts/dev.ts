// Serves the cards at http://localhost:3000 with the token from .env.local.
import { createServer } from "node:http";
import { handle } from "../src/handler.ts";
import { widths, type Card } from "../src/options.ts";

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost:3000");
  const card = url.pathname.slice(1);
  if (!Object.hasOwn(widths, card)) return void res.writeHead(404).end("Try /stats, /top-langs, /streak or /pin\n");
  const out = await handle(card as Card, new Request(url));
  res.writeHead(out.status, Object.fromEntries(out.headers)).end(await out.text());
}).listen(3000, "127.0.0.1", () => console.log("http://localhost:3000/stats?username=asamgx"));
