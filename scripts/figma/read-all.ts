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
/** The longest that one piece may take, in minutes. The largest takes two where nothing else is at work. */
const LONGEST = 15;

/** Gives up what takes too long, so that one page that never answers doesn't stop all others. */
async function within<T>(work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, fail) => {
    timer = setTimeout(
      () => fail(new Error(`it took longer than ${LONGEST} minutes`)),
      LONGEST * 60_000,
    );
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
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
        const tools = { browser, dyes, palette, site: SITE_URL };
        const piece = await within(readPiece(tools, item));
        const odd = Object.fromEntries(piece.odd);
        const kept: Kept = {
          hash: item.hash,
          ...(piece.left && { left: piece.left }),
          without: piece.without,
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
        const parts = Object.entries(piece.without).map(
          ([part, why]) => `, without ${part}: ${why}`,
        );
        say(`${item.id}: ${looks}${piece.left ? `, left out for ${piece.left}` : parts.join("")}`);
      },
      { atOnce: AT_ONCE },
    );
    return { variables: known, failed };
  } finally {
    await browser.close();
  }
}
