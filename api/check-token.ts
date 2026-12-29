// Runs every Monday. It has no public address: see "schedules" in vercel.json.
import { handleSchedule } from "@vercel/schedules";
import { checkToken } from "../src/token-check.ts";

export const POST = handleSchedule(async () => {
  console.log(await checkToken(new Date()));
});
