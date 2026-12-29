import { handle } from "../src/handler.ts";

export const GET = (request: Request) => handle("activity", request);
