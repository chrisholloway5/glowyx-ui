import type { CheckInboxChange } from "./check-inbox-form";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
export const sampleNote = "Nothing is connected here.";
export const pretendToSend: CheckInboxChange = async () => ({ ok: false, message: sampleNote });
