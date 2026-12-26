import type { FormResult } from "glowyx-ui";

/*
 * The section has something to fall back on while nobody passes it a function. Here the page always does, so nothing
 * of this is ever called.
 */
const nothing = async (): Promise<FormResult<never>> => ({ ok: false });

export const pretendToSignOut = nothing;
export const pretendToSignOutOthers = nothing;
