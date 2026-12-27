import type { VerifyCodeAction, VerifyCodeSend } from "./verify-code-form";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
export const sampleNote = "Nothing is connected here.";
export const pretendToVerify: VerifyCodeAction = async () => ({ ok: false, message: sampleNote });
export const pretendToSend: VerifyCodeSend = async () => ({ ok: false, message: sampleNote });
