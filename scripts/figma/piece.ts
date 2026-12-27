/** Reads one piece of the library and makes what the kit has of it: a component set for each part. */
import { createHash } from "node:crypto";
import type { Browser, Page } from "@playwright/test";
import type { DrawnItem } from "../../apps/docs/src/content/item.ts";
import { itemHref } from "../../apps/docs/src/content/kinds.ts";
import type { KitComponent, KitFrame, KitSet } from "../../apps/figma/src/kit.ts";
import type { Dyes } from "./dyes.ts";
import { type Found, openUp, readLooks, readStates, type Taking, viewOf } from "./looks.ts";
import { markAt, onlyAt, openPage } from "./open.ts";
import type { Palette } from "./paints.ts";
import { ordered, recipeFor, type Take, thinned, type Values } from "./recipes.ts";
import { STATE } from "./states.ts";
import { shareTexts } from "./texts.ts";
import { makeBench, Ruler } from "./try.ts";
import { missing, wholeLeft } from "./unfit.ts";

export interface Tools {
  browser: Browser;
  dyes: Dyes;
  palette: Palette;
  /** The site's address, for the links. */
  site: string;
}

/** Where a variant is on its page, to compare it with. */
export interface Spot extends Omit<Found, "node"> {
  /** The id of its set. */
  set: string;
}

/** A set as it was read. It may have more variants than the kit has room for. */
export interface ReadSet extends Omit<KitSet, "description"> {
  /** What its description says, a paragraph each. */
  about: readonly string[];
  /** The properties whose values were only read one by one. */
  alone: readonly string[];
}

export interface ReadComponent extends Omit<KitComponent, "sets"> {
  sets: readonly ReadSet[];
}

export interface Piece extends Pick<Taking, "pictures" | "odd" | "gave"> {
  component: ReadComponent;
  spots: Spot[];
  /** Why it can't be in the kit. */
  left?: string;
  /** The parts of it that can't, by the ids of their sets. */
  without: Record<string, string>;
}

const TAKEN = "data-figma-taken";
const drawingOf = (node: KitFrame) => JSON.stringify(node);
const printOf = (node: KitFrame) =>
  createHash("sha1").update(drawingOf(node)).digest("base64url").slice(0, 16);

/** A page with more elements than this takes many minutes to read, and the kit has no room for all of it. */
const LARGE = 20_000;
const isLarge = async (page: Page, select: string) =>
  (await page.locator(`${select} *`).count()) > LARGE;
/** Each value once, with everything else as it is when nobody sets it. */
const onceEach = (values: Take["pages"][number]["values"], first: Values) =>
  thinned(
    values.filter((each) => each !== null),
    first,
    0,
  ).kept;

/** Every look of a take, with those that were held in a state last. */
async function readAllLooks(taking: Taking, browser: Browser, take: Take, first: Values) {
  const looks: Found[] = [];
  for (const { show, open, within, select, values } of take.pages) {
    const page = await openPage(browser, { id: taking.item.id, show }, viewOf(show));
    try {
      if (open) await openUp(page, { how: open, select, within });
      const kept = (await isLarge(page, select)) ? onceEach(values, first) : undefined;
      const wanted = values.flatMap((each, at) =>
        each && (!kept || kept.has(each)) ? [{ values: each, at }] : [],
      );
      const places = wanted.map(({ at }) => at);
      const count = await markAt(page, select, places, TAKEN);
      // In some examples it only opens after another step, or is gone again by now.
      if (count === 0 && open && show !== "variants") continue;
      if (count !== values.length)
        throw new Error(`${show} has ${count} of ${values.length} looks`);
      if (places.length < count) await onlyAt(page, select, places);
      const about = { page, show, wanted, names: `${take.id}-${show}` };
      const bare = open !== undefined;
      const found = await readLooks(taking, { ...about, select: `[${TAKEN}]`, bare });
      looks.push(...found.map((one) => ({ ...one, ...(within !== undefined && { within }) })));
      if (show === "variants" && !open)
        looks.push(...(await readStates(taking, { ...about, select }, first)));
    } finally {
      await page.close();
    }
  }
  if (looks.length === 0 && taking.left.length === 0)
    throw new Error(`Nothing opened in ${take.pages.map(({ show }) => show).join(", ")}`);
  return looks;
}

/**
 * Gives every look a value for its state. A state in which nothing looks other than at rest is left out,
 * and a component that has none left goes without the property.
 */
export function withStates<T extends Pick<Found, "node" | "values" | "held">>(
  looks: readonly T[],
  first: Values,
): T[] {
  const resting = looks.filter(({ held }) => !held);
  const usual = first[STATE] ?? resting[0]?.values[STATE] ?? "default";
  const named = resting.map((look) => ({
    ...look,
    values: { ...look.values, [STATE]: look.values[STATE] ?? usual },
  }));
  const key = (values: Values) => JSON.stringify(Object.entries(values).sort());
  const still = new Map(named.map(({ values, node }) => [key(values), drawingOf(node)]));
  const moves = new Set(
    looks.flatMap(({ held, values, node }) =>
      held && still.get(key({ ...values, [STATE]: usual })) !== drawingOf(node) ? [held] : [],
    ),
  );
  if (moves.size === 0) return resting;
  return [...named, ...looks.filter(({ held }) => held && moves.has(held))];
}

async function readTake(
  tools: Tools,
  taking: Taking,
  take: Take,
  first: Values,
): Promise<{ set: ReadSet; spots: Spot[]; left: string | undefined }> {
  const { item } = taking;
  const looks = withStates(await readAllLooks(taking, tools.browser, take, first), first);
  const { left } = taking;
  if (looks.length + left.length === 0) throw new Error("it shows nothing");
  const all = take.pages.flatMap(({ values }) =>
    values.flatMap((each) => (each ? [{ values: each }] : [])),
  );
  const [usual] = ordered(all, first);
  const without = missing(left, looks);
  const drawn = looks.map(({ node, values }) => ({ values, node, print: "" }));
  const { variants, texts } = shareTexts(ordered(drawn, first));
  return {
    left: wholeLeft(left, looks, usual?.values),
    spots: looks.map(({ node: _, ...where }) => ({ ...where, set: take.id })),
    set: {
      id: take.id,
      name: take.name,
      about: [item.description, ...(without ? [without] : []), item.keywords.join(", ")],
      alone: take.alone ?? [],
      link: `${tools.site}${itemHref(item)}`,
      texts,
      variants: variants.map((variant) => ({ ...variant, print: printOf(variant.node) })),
    },
  };
}

export async function readPiece(tools: Tools, item: DrawnItem): Promise<Piece> {
  const { takes, first } = recipeFor(item);
  const { id, title, category } = item;
  const { dyes, palette } = tools;
  const heard = {
    pictures: new Map<string, string>(),
    odd: new Map<string, number>(),
    gave: new Map<string, number>(),
  };
  const made: Awaited<ReturnType<typeof readTake>>[] = [];
  for (const take of takes) {
    const ruler = new Ruler();
    const bench = await makeBench(ruler);
    const taking = { item, dyes, palette, ruler, bench, left: [], ...heard };
    made.push(await readTake(tools, taking, take, first));
  }
  const left = made[0]?.left;
  // The component is worth having without a list that can't be shown.
  const shown = left ? made : made.filter((one) => !one.left);
  const without = made.slice(1).flatMap((one) => (one.left ? [[one.set.id, one.left]] : []));
  return {
    ...heard,
    ...(left && { left }),
    without: Object.fromEntries(without),
    component: { id, title, category, sets: shown.map(({ set }) => set) },
    spots: shown.flatMap(({ spots }) => spots),
  };
}
