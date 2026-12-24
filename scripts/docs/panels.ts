/**
 * Prints what the live panel of a piece shows, or why it has none:
 *   node scripts/docs/panels.ts [<id>…]
 * Without an id it counts them all and names those with fewer than two controls.
 */
import { pathToFileURL } from "node:url";
import type { DrawnItem } from "../../apps/docs/src/content/item.ts";
import { isDrawn } from "../../apps/docs/src/content/kinds.ts";
import type { Control } from "../../apps/docs/src/site/panel/control.ts";
import { loadItems } from "../items/load.ts";
import { findPanel } from "./panel/scene.ts";

const shown = (value: unknown) => (value === undefined ? "–" : JSON.stringify(value));

function lineOf({ prop, kind, start, options, range, folded }: Control): string {
  const offers = options ? options.map(String).join(" ") : (range?.join(" ") ?? "");
  return `  ${prop}: ${kind}${offers ? ` (${offers})` : ""}, starts at ${shown(start)}${folded ? ", folded" : ""}`;
}

/** What a piece's panel shows, line by line, or why it has none. */
export function panelLines(item: DrawnItem): string[] {
  const panel = findPanel(item);
  if (!panel) {
    const why = item.panel?.none ?? "no part with a choice stands just once in a scene";
    return [`no panel (${why})`];
  }
  const { scene, stage, moves, controls } = panel;
  return [
    `${scene}, stage ${stage}${moves ? `, moves ${moves.how}` : ""}`,
    ...[...new Set(controls.map(({ part }) => part))].flatMap((part) => [
      ` ${part}`,
      ...controls.filter((control) => control.part === part).map(lineOf),
    ]),
  ];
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
    console.log(`${id}: ${panelLines(item).join("\n")}`);
  }
}
