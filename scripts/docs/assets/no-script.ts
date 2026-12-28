import { NO_SCRIPT, noScriptCss } from "../../../apps/docs/src/content/no-script.ts";
import type { AssetWriter } from "../pages/types.ts";

/** no-script.css: how a page looks without script. */
export const noScriptFile: AssetWriter = async () => new Map([[NO_SCRIPT.slice(1), noScriptCss]]);
