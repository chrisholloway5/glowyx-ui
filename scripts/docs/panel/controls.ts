import type { Control } from "../../../apps/docs/src/site/panel/control.ts";
import { panelOf } from "./scene.ts";

/** The controls of a piece's live panel, for its page, the search and the Markdown twins. None: `[]`. */
export function readControls(id: string): readonly Control[] {
  return panelOf(id)?.controls ?? [];
}
