import type { TwoStepConfirm, TwoStepStart } from "./two-step-setup-form";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
export const sampleNote = "Nothing is connected here.";
export const codes: readonly string[] = [];
export const pretendToStart: TwoStepStart = async () => ({ ok: false, message: sampleNote });
export const pretendToConfirm: TwoStepConfirm = async () => ({ ok: false, message: sampleNote });
export const pretendToMake = async () => ({ ok: false as const, message: sampleNote });
