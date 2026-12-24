/**
 * Prints what the live panel of a piece shows, or why it has none:
 *   node scripts/docs/panels.ts [<id>…]
 * Without an id it counts them all and names those with fewer than two controls.
 */
import { pathToFileURL } from "node:url";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import type { Control } from "../../apps/docs/src/site/panel/control.ts";
import { loadItems } from "../items/load.ts";
import { findPanel } from "./panel/scene.ts";

const shown = (value: unknown) => (value === undefined ? "–" : JSON.stringify(value));

function lineOf({ prop, kind, start, options, range }: Control): string {
  const offers = options ? options.map(String).join(" ") : (range?.join(" ") ?? "");
  return `  ${prop}: ${kind}${offers ? ` (${offers})` : ""}, starts at ${shown(start)}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const ids = process.argv.slice(2);
  const items = (await loadItems()).filter(isDrawn);
  if (ids.length === 0) {
    const counts = items.map((item) => ({ item, count: findPanel(item)?.controls.length ?? 0 }));
    const share = (least: number) => {
      const some = counts.filter(({ count }) => count >= least).length;
      return `${some} of ${items.length} (${Math.round((some / items.length) * 100)}%)`;
    };
    console.log(`a control: ${share(1)}, two or more: ${share(2)}`);
    for (const { item, count } of counts) if (count < 2) console.log(`${item.id}: ${count}`);
  }
  for (const id of ids) {
    const item = items.find((each) => each.id === id);
    if (!item) {
      console.log(`${id}: no drawn piece has this id`);
      process.exitCode = 1;
      continue;
    }
    const panel = findPanel(item);
    if (!panel) {
      const why = item.panel?.none ?? "no part with a choice stands just once in a scene";
      console.log(`${id}: no panel (${why})`);
      continue;
    }
    const { scene, stage, moves, controls } = panel;
    console.log(`${id}: ${scene}, stage ${stage}${moves ? `, moves ${moves.how}` : ""}`);
    for (const part of new Set(controls.map((control) => control.part))) {
      console.log(` ${part}`);
      for (const control of controls) if (control.part === part) console.log(lineOf(control));
    }
  }
}
