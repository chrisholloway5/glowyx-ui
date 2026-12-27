import { serve } from "@/server/answer";
import { connected } from "@/server/connect";

/** Takes everything that the pages ask for, one act for each request: `/api?act=signIn`. */
export function POST(request: Request) {
  return serve(request, connected);
}
