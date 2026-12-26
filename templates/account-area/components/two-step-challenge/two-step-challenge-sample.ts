import type { TwoStepCheck, TwoStepSend, TwoStepTap } from "./two-step-challenge-form";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
export const sampleNote = "Nothing is connected here.";
export const pretendToCheck: TwoStepCheck = async () => ({ ok: false, message: sampleNote });
export const pretendToSend: TwoStepSend = async () => ({ ok: false, message: sampleNote });
export const pretendToAsk: TwoStepTap = async () => ({ ok: false, message: sampleNote });
