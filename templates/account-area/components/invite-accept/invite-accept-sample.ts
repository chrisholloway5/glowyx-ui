import type { InviteAnswer } from "./invite-accept-form";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
export const sampleNote = "Nothing is connected here.";
const nothing = async (): Promise<InviteAnswer> => ({ ok: false, message: sampleNote });

export const pretendToJoin = nothing;
export const pretendToAsk = async (): Promise<{
  ok: false;
  message?: string | undefined;
  retryAfter?: number | undefined;
}> => ({ ok: false });
