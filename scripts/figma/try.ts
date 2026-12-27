/**
 * Tries a component in the stand-in before it goes into the kit: draws it with the plugin's own pen and
 * looks whether every layer comes out where the browser had it. Where a frame's auto layout moves
 * something, the frame does without it.
 */

import type { FrameNode } from "../../apps/figma/src/api.ts";
import { Pen } from "../../apps/figma/src/draw.ts";
import { Fonts } from "../../apps/figma/src/fonts.ts";
import type { KitFrame, KitNode, KitText } from "../../apps/figma/src/kit.ts";
import type { Supply } from "../../apps/figma/src/paint.ts";
import { kitFonts } from "./fonts.ts";
import { type Measure, weightOf } from "./stand-in/document.ts";
import { makeStandIn } from "./stand-in/figma.ts";
import {
  type StandInFrame,
  type StandInNode,
  type StandInText,
  stretchesOf,
} from "./stand-in/nodes.ts";

/** How far a layer may be from where the browser had it, in pixels. */
export const NEAR = 0.75;

/** What makes some words as wide and as high as they are. */
interface Stretch {
  text: string;
  family: string;
  weight: number;
  size: number;
  spacing: number;
  line: number | undefined;
  upper: boolean;
}
const keyOf = (stretches: readonly Stretch[]) =>
  JSON.stringify(
    stretches.map(({ text, family, weight, size, spacing, line, upper }) => [
      ...[text, family, Math.round(weight / 100), upper],
      // Figma keeps what it is given, and the browser a little less of it.
      ...[size, spacing, line ?? -1].map((each) => Math.round(each * 100)),
    ]),
  );
/** Words that look the same side by side are one stretch in Figma, in how many pieces they came. */
const joined = (stretches: readonly Stretch[]) =>
  stretches.reduce<Stretch[]>((sum, next) => {
    const last = sum.at(-1);
    if (last && keyOf([{ ...last, text: "" }]) === keyOf([{ ...next, text: "" }]))
      sum[sum.length - 1] = { ...last, text: last.text + next.text };
    else sum.push(next);
    return sum;
  }, []);
const ofKit = ({ runs }: KitText): Stretch[] =>
  joined(
    runs.map(({ text, family, weight, size, spacing = 0, line, upper = false }) => ({
      ...{ text, family: kitFonts[family], weight, size, spacing, line, upper },
    })),
  );

const ofLayer = (layer: StandInText): Stretch[] =>
  joined(
    stretchesOf(layer).map(({ look, text }) => ({
      text,
      family: look.font.family,
      weight: weightOf(look.font.style).weight,
      size: look.size,
      spacing: look.spacing.unit === "PIXELS" ? look.spacing.value : 0,
      line: "value" in look.line ? look.line.value : undefined,
      upper: look.case === "UPPER",
    })),
  );

/** Knows how large texts are because the browser measured them. */
export class Ruler {
  readonly #known = new Map<string, { width: number; height: number }[]>();
  /** The same letters are measured again whenever something around them moves. */
  readonly #keys = new WeakMap<StandInText["letters"], string>();

  note(node: KitNode): void {
    if (node.kind === "frame") for (const child of node.children) this.note(child);
    if (node.kind !== "text") return;
    const key = keyOf(ofKit(node));
    const { width, height } = node;
    // A text that fills more than it needs says nothing about its letters.
    const size = { width: node.across === "HUG" ? width : -width, height };
    this.#known.set(key, [...(this.#known.get(key) ?? []), size]);
  }

  readonly measure: Measure = (text: StandInText, wide) => {
    const key = this.#keys.get(text.letters) ?? keyOf(ofLayer(text));
    this.#keys.set(text.letters, key);
    const list = this.#known.get(key) ?? [];
    const [first] = text.letters;
    const size = first?.size ?? 12;
    const line = (first && "value" in first.line ? first.line.value : undefined) ?? size * 1.21;
    const own = list.find(({ width }) => width >= 0);
    const natural = own?.width ?? text.letters.reduce((sum, letter) => sum + letter.size * 0.55, 0);
    if (wide === null) return [natural, own?.height ?? line];
    const off = ({ width }: { width: number }) => Math.abs(Math.abs(width) - wide);
    const [known] = [...list].sort((a, b) => off(a) - off(b));
    if (known && off(known) < 1.5) return [wide, known.height];
    const lines = Math.min(text.maxLines ?? 99, Math.max(1, Math.ceil(natural / wide - 0.01)));
    return [wide, lines * line];
  };
}

/** A layer that lies elsewhere, by the frames on the way to it. */
interface Stray {
  path: readonly KitFrame[];
  why: string;
  /** Itself, where it takes the wrong length from what is in it. */
  own?: { frame: KitFrame; side: "across" | "down" };
}

/** The first layer that lies elsewhere. */
function strayed(node: StandInNode, kit: KitNode, path: readonly KitFrame[]): Stray | undefined {
  if (kit.kind !== "frame") return undefined;
  const inside = [...path, kit];
  const children = (node as StandInFrame).children;
  for (const [at, child] of kit.children.entries()) {
    const real = children[at];
    if (!real) return { path: inside, why: "a layer is missing" };
    const pairs = [
      ["x", real.x, child.x],
      ["y", real.y, child.y],
      ["width", real.width, child.width],
      ["height", real.height, child.height],
    ] as const;
    for (const [side, is, was] of pairs) {
      // A drawing has the size of its paths, and a text that of its letters, with a layout or without.
      const own = child.kind === "vector" || child.kind === "text";
      if (own && (side === "width" || side === "height")) continue;
      if (Math.abs(is - was) <= NEAR) continue;
      const why = `${child.name}: ${side} is ${is.toFixed(2)}, not ${was.toFixed(2)}`;
      const along = side === "width" ? "across" : side === "height" ? "down" : undefined;
      const hugs = along && child.kind === "frame" && child[along] === "HUG";
      return { path: inside, why, ...(hugs && { own: { frame: child, side: along } }) };
    }
    const deeper = strayed(real, child, inside);
    if (deeper) return deeper;
  }
  return undefined;
}

/** The same frame with its children where the browser had them, and no auto layout. */
function still(frame: KitFrame): KitFrame {
  const { layout, minHeight: _, bound = {}, ...rest } = frame;
  const kept = Object.entries(bound).filter(
    ([field]) => !/^(padding|itemSpacing|minHeight)/.test(field),
  );
  return {
    ...rest,
    across: frame.across === "HUG" ? "FIXED" : frame.across,
    down: frame.down === "HUG" ? "FIXED" : frame.down,
    ...(kept.length > 0 && { bound: Object.fromEntries(kept) }),
    // Without a layout the last one is always on top.
    children: (layout?.firstOnTop ? [...frame.children].reverse() : frame.children).map(
      (child) => ({
        ...child,
        across: child.across === "FILL" ? "FIXED" : child.across,
        down: child.down === "FILL" ? (child.kind === "text" ? "HUG" : "FIXED") : child.down,
      }),
    ) as KitNode[],
  };
}

/** The whole of it with one frame changed. */
function swap(node: KitFrame, path: readonly KitFrame[], change: KitFrame): KitFrame {
  const [, next, ...rest] = path;
  if (!next) return change;
  return {
    ...node,
    children: node.children.map((child) =>
      child === next ? swap(next, [next, ...rest], change) : child,
    ),
  };
}

/** A pen of the stand-in. Colours and pictures are no matter here. */
export async function makeBench(ruler: Ruler) {
  const { figma } = makeStandIn({ measure: ruler.measure });
  const fonts = new Fonts(figma, kitFonts);
  await fonts.open();
  const supply: Supply = {
    figma,
    variable: () => undefined,
    about: () => undefined,
    picture: () => figma.createImage(new Uint8Array([0x47, 0x49, 0x46])).hash,
  };
  const pen = new Pen(supply, fonts, new Map(), "both");
  const draw = async (kit: KitFrame): Promise<FrameNode> => {
    const frame = figma.createComponent();
    await pen.draw(frame, kit);
    pen.texts.clear();
    return frame;
  };
  return { figma, draw };
}
export type Bench = Awaited<ReturnType<typeof makeBench>>;

/** Draws a component until nothing in it strays, and says which frames had to give up their layout. */
export async function settle(
  bench: Bench,
  kit: KitFrame,
): Promise<{ kit: KitFrame; gave: string[] }> {
  let now = kit;
  const gave: string[] = [];
  for (let round = 0; round < 200; round++) {
    const frame = await bench.draw(now);
    const root = frame as unknown as StandInFrame;
    const size = [root.width - now.width, root.height - now.height].some(
      (off) => Math.abs(off) > NEAR,
    );
    const found = strayed(root, now, []);
    root.remove();
    if (!found && !size) return { kit: now, gave };
    const path = found?.path ?? [now];
    if (found?.own) {
      // It keeps its layout, and gets the length that it has in the browser.
      const { frame: child, side } = found.own;
      gave.push(`${path.map(({ name }) => name).join(" > ")}: ${found.why}, so it is set`);
      now = swap(now, [...path, child], { ...child, [side]: "FIXED" });
      continue;
    }
    // The innermost frame that has a layout is the one that moved it.
    let at = path.length - 1;
    while (at >= 0 && !path[at]?.layout) at -= 1;
    const frameOf = path[at];
    const why =
      found?.why ?? `the whole is ${root.sizes.join(" by ")}, not ${now.width} by ${now.height}`;
    if (!frameOf) throw new Error(`"${kit.name}" doesn't come out: ${why}`);
    gave.push(
      `${path
        .slice(0, at + 1)
        .map(({ name }) => name)
        .join(" > ")}: ${why}`,
    );
    now = swap(now, path.slice(0, at + 1), still(frameOf));
  }
  throw new Error(`"${kit.name}" doesn't come to rest`);
}
