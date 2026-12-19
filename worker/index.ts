// The Worker only runs for /api/* (see run_worker_first in wrangler.jsonc).
// Every other path is a static asset and never reaches this code.
import { handleBook, handleSlots, type BookEnv } from "./book";
import { handleMessage, type MessageEnv } from "./message";

type Env = MessageEnv & BookEnv & { ASSETS: Fetcher };

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/message") return handleMessage(request, env);
    if (pathname === "/api/slots") return handleSlots(request, env);
    if (pathname === "/api/book") return handleBook(request, env);
    if (pathname.startsWith("/api/")) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
