import { Link } from "glowyx-ui";
import { isPretend, sampleMail } from "@/lib/server";

/** Below a form that has been sent, for as long as lib/server.ts only plays a server. */
export const sampleNote = isPretend && (
  <>
    This is a sample: nothing was sent. <Link href={sampleMail}>Here is the mail</Link> that would
    come.
  </>
);
