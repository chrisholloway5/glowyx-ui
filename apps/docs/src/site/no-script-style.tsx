import { NO_SCRIPT } from "../content/no-script.ts";
import { withBasePath } from "./base-path";

/** The look of the page without script, which nobody else fetches: content/no-script.ts. */
export function NoScriptStyle() {
  return (
    <noscript>
      <link rel="stylesheet" href={withBasePath(NO_SCRIPT)} />
    </noscript>
  );
}
