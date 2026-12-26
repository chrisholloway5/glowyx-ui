/** Reads pieces for the kit, some at a time, and keeps what comes out. */
import type { DrawnItem, Item } from "../../apps/docs/src/content/item.ts";
import { SITE_URL } from "../../apps/docs/src/content/site.ts";
import { workThrough } from "../docs/pictures/queue.ts";
import { componentGroups, loadGroups } from "../theme/tokens.ts";
import { makeDyes } from "./dyes.ts";
import { openPage, resolveValues } from "./open.ts";
import { Palette } from "./paints.ts";
import { readPiece } from "./piece.ts";
import { type Kept, type KeptVariables, keep, keepVariables } from "./store.ts";
import { readVariables } from "./variables.ts";

/** A heavy page needs a core of its own, and others work on this computer too. */
const AT_ONCE = 2;

/** What makes a piece something else than what the browser shows, so that it can't be in the kit. */
const UNFIT = [
  "a canvas",
  "a video",
  "an iframe",
  "a turned box",
  "a filter",
  "a mask",
  "a blend mode",
  "letters with a gradient",
  "upright text",
  "a clip path",
  "a control that the browser draws",
  "a background that is no plain gradient",
  "a shadow without a surface",
];

/** The reason to leave a piece out, from what was odd about it, or nothing. */
export function unfit(odd: Readonly<Record<string, number>>): string | undefined {
  const found = Object.keys(odd).filter((what) => UNFIT.some((one) => what.startsWith(one)));
  return found.length > 0 ? found.join(", ") : undefined;
}

export interface Reading {
  /** Every item, for the variables that components have of their own. */
  items: readonly Item[];
  /** What to read, and the state it is in. */
  wanted: readonly (DrawnItem & { hash: string })[];
  /** The variables as they were read before, if they still hold. */
  variables: KeptVariables | undefined;
  /** The state that the variables are in. */
  hash: string;
  say(line: string): void;
}

/** Reads what is wanted. Gives the variables, and a line for each piece that failed. */
export async function readAll({ items, wanted, variables, hash, say }: Reading) {
  const { chromium } = await import("@playwright/test");
  // Letters are smoothed in grey, for a coloured edge would count as another colour.
  const browser = await chromium.launch({ args: ["--disable-lcd-text"] });
  try {
    const [shared, own] = [loadGroups(), componentGroups(items)];
    const groups = [...shared, ...own];
    const dyes = makeDyes(
      groups.flatMap(({ tokens }) => tokens),
      new Set(own.flatMap(({ tokens }) => tokens.map(({ name }) => name))),
    );
    let known = variables;
    if (!known) {
      const page = await openPage(browser, { id: "button", show: "variants" });
      const { palette, ...read } = await readVariables(groups, dyes, (asked) =>
        resolveValues(page, asked),
      );
      await page.close();
      known = { hash, ...read, made: [...palette.made.values()] };
      keepVariables(known);
    }
    const { variables: all, effectStyles } = known;
    const { failed } = await workThrough(
      wanted,
      async (item) => {
        const palette = new Palette(all, effectStyles, dyes);
        const piece = await readPiece({ browser, dyes, palette, site: SITE_URL }, item);
        const odd = Object.fromEntries(piece.odd);
        const left = unfit(odd);
        const kept: Kept = {
          hash: item.hash,
          ...(left && { left }),
          component: piece.component,
          made: [...palette.made.values()],
          pictures: Object.fromEntries(piece.pictures),
          odd,
          gave: Object.fromEntries(piece.gave),
          spots: piece.spots,
        };
        keep(item.id, kept);
        const count = piece.spots.length;
        const looks = `${count} ${count === 1 ? "look" : "looks"}`;
        say(`${item.id}: ${looks}${left ? `, left out for ${left}` : ""}`);
      },
      { atOnce: AT_ONCE },
    );
    return { variables: known, failed };
  } finally {
    await browser.close();
  }
}
