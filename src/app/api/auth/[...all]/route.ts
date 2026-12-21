import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, resetAuth } from "@/lib/auth";

async function handle(request: Request) {
  const { GET, POST } = toNextJsHandler(await getAuth());
  return request.method === "GET" ? GET(request) : POST(request);
}

async function handler(request: Request) {
  const retryRequest = request.clone();
  const first = await handle(request);
  if (first.status !== 500) return first;

  // A warm serverless instance can be left holding a MongoDB client whose topology
  // was closed after a failed initial connection. Recreate it and retry once.
  await resetAuth();
  return handle(retryRequest);
}

export const GET = handler;
export const POST = handler;
