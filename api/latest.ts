import { openLatest } from "../src/handler.ts";

export const GET = (request: Request) => openLatest(request);
