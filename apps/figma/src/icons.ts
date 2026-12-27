/** Makes the icons: a component set for each, with a property for its style. */
import type { ComponentNode, ComponentSetNode, Figma, VectorNode } from "./api.ts";
import type { Ground } from "./ground.ts";
import { type IconStyle, iconStyles, type KitIcon, type KitShape } from "./kit.ts";
import { byMark, mark, printOf, setPrint } from "./marks.ts";
import { paintOf, type Supply } from "./paint.ts";

const SIZE = 24;
const GAP = 16;
const PAD = 16;
const ACROSS = 8;
const PER_STYLE = SIZE + GAP;
export const iconSetWidth = 2 * PAD + iconStyles.length * PER_STYLE - GAP;
export const iconSetHeight = 2 * PAD + SIZE;

const INK = { kind: "solid", color: [0.1, 0.1, 0.1, 1], variable: "foreground" } as const;

function layer(figma: Figma, supply: Supply, name: string, shape: KitShape): VectorNode {
  const node = figma.createVector();
  node.name = name;
  node.vectorPaths = [{ data: shape.data, windingRule: "EVENODD" }];
  node.strokes = [];
  node.fills = [paintOf(supply, INK, "both")];
  node.opacity = shape.opacity ?? 1;
  // An icon that is made larger grows as a whole.
  node.constraints = { horizontal: "SCALE", vertical: "SCALE" };
  return node;
}

function draw(
  figma: Figma,
  supply: Supply,
  node: ComponentNode,
  style: KitIcon["styles"][IconStyle],
) {
  for (const old of node.children) old.remove();
  node.resize(SIZE, SIZE);
  node.fills = [];
  node.clipsContent = false;
  for (const [name, shape] of [
    ["tone", style.tone],
    ["ink", style.ink],
  ] as const) {
    if (!shape) continue;
    const vector = layer(figma, supply, name, shape);
    node.appendChild(vector);
    vector.x = shape.x;
    vector.y = shape.y;
  }
}

/** Figma stands still while a plugin draws, so it gets a rest after so many icons. */
export const ICONS_AT_ONCE = 40;

/** Makes the icons of one category in a section of their own. Says how many it came to, and how many it drew. */
export async function makeIcons(
  figma: Figma,
  supply: Supply,
  ground: Ground,
  { id, title }: { id: string; title: string },
  icons: readonly KitIcon[],
  next: () => Promise<boolean>,
): Promise<{ done: number; drawn: number }> {
  const section = ground.section(ground.home("icons"), `section:icons:${id}`, title);
  let drawn = 0;
  for (const [at, icon] of icons.entries()) {
    if (at % ICONS_AT_ONCE === 0 && !(await next())) return { done: at, drawn };
    const key = `icon:${icon.id}`;
    const before = ground.made.get(key) as ComponentSetNode | undefined;
    const print = icon.print;
    let set = before;
    if (!before || printOf(before) !== print) {
      drawn += 1;
      const old = byMark(before?.children ?? []);
      const nodes = iconStyles.map((style, place): ComponentNode => {
        const known = old.get(`variant:${style}`) as ComponentNode | undefined;
        const node = known ?? figma.createComponent();
        node.name = `style=${style}`;
        // Figma puts it on the page that is open, and makes a set only of what is on the set's own page.
        if (!known) (before ?? section).appendChild(node);
        draw(figma, supply, node, icon.styles[style]);
        mark(node, `variant:${style}`);
        node.x = PAD + place * PER_STYLE;
        node.y = PAD;
        return node;
      });
      set = before ?? figma.combineAsVariants(nodes, section);
      for (const [place, node] of nodes.entries()) {
        node.x = PAD + place * PER_STYLE;
        node.y = PAD;
      }
      set.resizeWithoutConstraints(iconSetWidth, iconSetHeight);
      set.fills = [];
      set.strokes = [];
      set.clipsContent = false;
      set.name = icon.id;
      // Figma's search looks in here too.
      set.description = icon.tags.join(", ");
      mark(set, key);
      setPrint(set, print);
    }
    if (!set) continue;
    if (set.parent?.id !== section.id) section.appendChild(set);
    set.x = 64 + (at % ACROSS) * (iconSetWidth + GAP);
    set.y = 64 + Math.floor(at / ACROSS) * (iconSetHeight + GAP);
  }
  const rows = Math.ceil(icons.length / ACROSS);
  const columns = Math.min(ACROSS, icons.length);
  section.resizeWithoutConstraints(
    128 + columns * (iconSetWidth + GAP) - GAP,
    128 + rows * (iconSetHeight + GAP) - GAP,
  );
  return { done: icons.length, drawn };
}
