/** The kit as the plugin draws it into the stand-in for Figma. */
import type { Kit } from "../../apps/figma/src/kit.ts";
import { makeKit } from "../../apps/figma/src/make.ts";
import { byMark, markOf } from "../../apps/figma/src/marks.ts";
import { sourceOf } from "./gather.ts";
import { type Document, type Plan, plans } from "./stand-in/document.ts";
import { makeStandIn } from "./stand-in/figma.ts";
import { StandInComponentSet, type StandInNode, StandInSection } from "./stand-in/nodes.ts";
import { Ruler } from "./try.ts";

/** Every variant the plugin made, by its set and its name. */
export function drawnIn(file: Document): Map<string, StandInNode> {
  const found = new Map<string, StandInNode>();
  const look = (nodes: readonly StandInNode[]) => {
    for (const node of nodes) {
      const [, set] = /^set:(.*)$/.exec(markOf(node)) ?? [];
      if (set !== undefined) {
        if (node instanceof StandInComponentSet)
          for (const [mark, child] of byMark(node.children))
            found.set(`${set}|${mark.replace(/^variant:/, "")}`, child as StandInNode);
        else found.set(`${set}|`, node);
      } else if (node instanceof StandInSection) look(node.children);
    }
  };
  for (const page of file.pages) look(page.children);
  return found;
}

/** Draws the kit as the plugin does it. `again` runs the plugin a second time in the same file. */
export async function drawKit(kit: Kit, plan: Plan = plans.professional) {
  const ruler = new Ruler();
  for (const { component } of Object.values(kit.parts))
    for (const { variants } of component.sets) for (const { node } of variants) ruler.note(node);
  const { figma, document: file } = makeStandIn({ measure: ruler.measure, plan });
  const run = () => makeKit(figma, sourceOf(kit), { icons: true, components: "all", dark: true });
  return { file, notes: (await run()).notes, again: run };
}
