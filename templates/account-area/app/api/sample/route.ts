import { serve } from "@/server/answer";
import { desk } from "@/stand-in/desk";

/** The sample about itself. It goes with the folder stand-in. */
export function POST(request: Request) {
  return serve(request, desk);
}
