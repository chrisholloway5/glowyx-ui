/** Reads the looks of a component from a page: each variant at rest, and some of them held in a state. */
import type { Page } from "@playwright/test";
import type { DrawnItem } from "../../apps/docs/src/content/item.ts";
import type { KitFrame } from "../../apps/figma/src/kit.ts";
import { type BoxDraft, type Draft, Drafter, union } from "./draft.ts";
import type { Dyes } from "./dyes.ts";
import { calm, onlyAt, readPage, type View } from "./open.ts";
import type { Rect } from "./page/read.ts";
import type { Palette } from "./paints.ts";
import { Placer } from "./place.ts";
import { type Opening, VARIANTS, type Values } from "./recipes.ts";
import { HELD, Holder, restingOnes, STATE, type State, states } from "./states.ts";
import { type Bench, type Ruler, settle } from "./try.ts";
import { type LeftOut, unfit } from "./unfit.ts";

/** The window a page is read in. An example takes the room it gets, as on the docs site. */
export const viewOf = (show: string): Required<Omit<View, "scale">> =>
  show === "variants" ? { width: 1280, height: 900 } : { width: 688, height: 1000 };

/** Opens what a page only shows when something is done to it. */
export async function openUp(
  page: Page,
  { how, select, within }: { how: Opening; select: string; within?: number | undefined },
): Promise<void> {
  const place = within === undefined ? page.locator("main") : page.locator(VARIANTS).nth(within);
  const triggers = place.locator('[data-slot$="trigger"], button');
  const trigger = how === "last" ? triggers.last() : triggers.first();
  // Some examples open by a key alone, and show nothing before.
  if ((await trigger.count()) === 0) return;
  if (how === "press" || how === "last") {
    await trigger.click();
    // What opens may come under the pointer, and would look pointed at.
    await page.mouse.move(0, 0);
  }
  if (how === "hover") await trigger.hover();
  if (how === "right") await trigger.click({ button: "right" });
  // A tooltip waits before it comes, and a toast for an answer. What never comes is missed later.
  await page
    .locator(select)
    .first()
    .waitFor({ timeout: 5000 })
    .catch(() => {});
  await calm(page);
  // A field that has the focus shows its ring, and this is the piece at rest. What opened it may keep the
  // focus, for some close without it.
  await page.evaluate((select) => {
    const focused = document.activeElement as HTMLElement | null;
    if (focused?.closest(select)) focused.blur();
  }, select);
}

/** What a variant is without the box that the page puts round it. */
function unwrapped(draft: BoxDraft, bare: boolean): BoxDraft {
  if (!bare) return draft;
  const [kid, ...others] = draft.kids;
  if (kid?.is === "box" && others.length === 0) {
    const { loose: _, ...rest } = kid;
    return rest;
  }
  // Several things, or a text or a drawing alone: a frame just round them.
  const box = draft.kids.length > 0 ? union(draft.kids.map((each: Draft) => each.box)) : draft.box;
  return { ...draft, box, said: ["auto", "auto"] };
}

/** A variant to read: its values, and its place among the elements that the page's selector finds. */
export interface Wanted {
  values: Values;
  at: number;
}

/** What was read of a variant, and where. */
export interface Found extends Wanted {
  node: KitFrame;
  show: string;
  /** The place of the variant that was opened, on a page of variants. */
  within?: number;
  box: Rect;
  /** How far that is from the corner of the element that the page's selector finds, which may be a box around it. */
  off: readonly [number, number];
  /** The state in which it was held. */
  held?: State;
}

/** What reads a component, and what it hears on the way. */
export interface Taking {
  item: DrawnItem;
  dyes: Dyes;
  palette: Palette;
  bench: Bench;
  ruler: Ruler;
  /** PNG files as base64, by the names that the paints have for them. */
  pictures: Map<string, string>;
  /** What can't be shown as it is, and how often. */
  odd: Map<string, number>;
  /** The looks that are left out for it. */
  left: LeftOut[];
  /** Frames that do without auto layout, and what strayed. */
  gave: Map<string, number>;
}

export interface Looks {
  page: Page;
  show: string;
  /** Finds the elements to read, one for each that is wanted. */
  select: string;
  wanted: readonly Wanted[];
  /** What the names of its pictures begin with. */
  names: string;
  /** Whether the element is the thing itself and no box of the page around it. */
  bare: boolean;
  held?: State;
}

const more = (counts: Map<string, number>, what: string) =>
  counts.set(what, (counts.get(what) ?? 0) + 1);

/** Makes a frame of each element that is wanted and that Figma can show, tried in the stand-in. */
export async function readLooks(
  { dyes, palette, item, bench, ruler, pictures, odd, left, gave }: Taking,
  { page, show, select, wanted, names, bare, held }: Looks,
): Promise<Found[]> {
  const { roots, ...reading } = await readPage(page, select, dyes);
  if (roots.length !== wanted.length)
    throw new Error(`${show} has ${roots.length} of ${wanted.length} looks`);
  let heard: string[] = [];
  const say = (what: string) => {
    heard.push(what);
    more(odd, what);
  };
  const drafter = new Drafter({ reading: { roots, ...reading }, palette, odd: say, names });
  const placer = new Placer(drafter, say);
  const made = wanted.flatMap((about, index): Found[] => {
    heard = [];
    const raw = roots[index];
    const [draft] = raw ? drafter.draft(raw, true) : [];
    const shows =
      draft?.is === "box" && (draft.kids.length > 0 || drafter.paints(draft.look, draft.box));
    if (!shows) {
      say("a look that shows nothing");
      return [];
    }
    const root = unwrapped(draft, !bare);
    const node = { ...placer.root(root), name: item.id, x: 0, y: 0 };
    const why = unfit(heard);
    if (why.length > 0) {
      left.push({ values: about.values, why });
      return [];
    }
    ruler.note(node);
    const off = [root.box[0] - (raw?.box[0] ?? 0), root.box[1] - (raw?.box[1] ?? 0)] as const;
    return [{ ...about, node, box: root.box, off, show, ...(held && { held }) }];
  });
  const found: Found[] = [];
  for (const one of made) {
    const { kit, gave: why } = await settle(bench, one.node);
    for (const each of why) more(gave, each);
    found.push({ ...one, node: kit });
  }
  for (const [name, picture] of drafter.pictures)
    pictures.set(name, await page.evaluate((one) => window.figmaRead.picture(one), picture));
  return found;
}

/** Room for the states of a set that is full already. */
const MOST_WITH_STATES = 200;

/** The states that a component hasn't as a value of its own, for as many looks as the set has room for. */
export async function readStates(
  taking: Taking,
  { page, show, select, names, wanted }: Omit<Looks, "bare" | "held">,
  first: Values,
): Promise<Found[]> {
  const values = wanted.map((one) => one.values);
  const known = new Set(values.map((each) => each[STATE]));
  const others = states.filter((state) => !known.has(state));
  const resting = restingOnes(values, first).flatMap((at) => wanted[at] ?? []);
  const fits = wanted.length + resting.length * others.length <= MOST_WITH_STATES;
  const chosen = fits ? resting : resting.slice(0, 1);
  const places = chosen.map(({ at }) => at);
  const holder = await Holder.of(page, select, places);
  if (!holder) return [];
  // The others have been read, and nothing is wanted of them any more.
  await onlyAt(page, select, places);
  const found: Found[] = [];
  try {
    for (const held of others) {
      await holder.hold(held);
      const own = chosen.map(({ values, at }) => ({ values: { ...values, [STATE]: held }, at }));
      const looks = { page, show, select: HELD, wanted: own, bare: false, held };
      found.push(...(await readLooks(taking, { ...looks, names: `${names}-${held}` })));
    }
  } finally {
    await holder.release();
  }
  return found;
}
