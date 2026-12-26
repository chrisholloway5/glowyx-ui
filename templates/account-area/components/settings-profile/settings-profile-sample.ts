import type { CheckHandle } from "./settings-profile-handle";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
export const pretendToCheck: CheckHandle = async () => "free";
export const pretendToSave = async () => ({ ok: false as const });
