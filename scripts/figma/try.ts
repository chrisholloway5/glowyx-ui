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
import type { Measure } from "./stand-in/document.ts";
import { makeStandIn } from "./stand-in/figma.ts";
import type { StandInFrame, StandInNode, StandInText } from "./stand-in/nodes.ts";

/** How far a layer may be from where the browser had it, in pixels. */
export const NEAR = 0.75;

const letterKey = (characters: string, size: number, style: string) =>
  `${size.toFixed(2)}/${style}/${characters}`;

/** Knows how large texts are because the browser measured them. */
export class Ruler {
  readonly #known = new Map<string, { width: number; height: number; lines: number }[]>();

  note(node: KitNode): void {
    if (node.kind === "frame") for (const child of node.children) this.note(child);
    if (node.kind !== "text") return;
    const list = this.#list(node);
    const { width, height, lines } = node;
    // A text that fills more than it needs says nothing about its letters.
    list.push({ width: node.across === "HUG" ? width : -width, height, lines });
  }
  #list({ runs }: KitText) {
    const [first] = runs;
    const words = runs.map(({ text }) => text).join("");
    const key = letterKey(words, first?.size ?? 0, `${first?.family}`);
    const list = this.#known.get(key) ?? [];
    this.#known.set(key, list);
    return list;
  }

  readonly measure: Measure = (text: StandInText, wide) => {
    const [first] = text.letters;
    const family = Object.entries(kitFonts).find(([, name]) => name === first?.font.family)?.[0];
    const list = this.#known.get(letterKey(text.characters, first?.size ?? 0, `${family}`)) ?? [];
    const size = first?.size ?? 12;
    const line = first && "value" in first.line ? first.line.value : undefined;
    const guess = text.letters.reduce((sum, letter) => sum + letter.size * 0.55, 0);
    if (wide === null) {
      const known = list.find(({ width }) => width >= 0);
      return known ? [known.width, known.height] : [guess, line ?? size * 1.21];
    }
    const known = list.find(({ width }) => Math.abs(Math.abs(width) - wide) < 1.5);
    if (known) return [wide, known.height];
    const natural = list.find(({ width }) => width >= 0)?.width ?? guess;
    const lines = Math.min(text.maxLines ?? 99, Math.max(1, Math.ceil(natural / wide - 0.01)));
    return [wide, lines * (line ?? size * 1.21)];
  };
}

/** The first layer that lies elsewhere, by the frames on the way to it. */
function strayed(
  node: StandInNode,
  kit: KitNode,
  path: readonly KitFrame[],
): { path: readonly KitFrame[]; why: string } | undefined {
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
      if (child.kind === "vector" && (side === "width" || side === "height")) continue;
      if (Math.abs(is - was) > NEAR)
        return {
          path: inside,
          why: `${child.name}: ${side} is ${is.toFixed(2)}, not ${was.toFixed(2)}`,
        };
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
    picture: () => figma.createImage(new Uint8Array([1])).hash,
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
