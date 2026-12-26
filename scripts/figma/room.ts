/**
 * Lets a text take the room that is beside it. In a browser a short text is only as wide as its words, and
 * breaks when it has filled its line. A layer in Figma that is as wide as its words never breaks: a longer
 * sentence runs out of the card. One that fills its line looks the same, and breaks as in the browser.
 */
import type { KitFrame, KitLayout, KitNode, KitText } from "../../apps/figma/src/kit.ts";

/** Another program may draw the words a bit wider, and they mustn't break for that. */
const SPARE = 4;

const inFlow = ({ children }: KitFrame) => children.filter(({ loose }) => !loose);

/** A frame of which nobody sees how wide it is, for it has no colour, no line and no edge. */
const isBare = (node: KitFrame) =>
  !node.fills?.length &&
  !node.stroke &&
  !node.shadows?.length &&
  !node.clips &&
  !node.backdrop &&
  !node.masks &&
  node.children.every(({ loose }) => !loose);

/** Whether it can get wider: a gradient would stretch, and a line without a height has none to break into. */
const isPlain = ({ runs, cut, masks }: KitText) =>
  !cut && !masks && runs.every(({ fill, line }) => fill.kind === "solid" && line !== 0);

/** At which side the words of a layer lie, where it is wider than they are. */
function sideOf(node: KitNode): KitLayout["cross"] | undefined {
  if (node.kind === "text") {
    if (!isPlain(node)) return undefined;
    return node.align === "CENTER" ? "CENTER" : node.align === "RIGHT" ? "MAX" : "MIN";
  }
  if (node.kind !== "frame" || !node.layout || !isBare(node)) return undefined;
  const { direction, main, cross } = node.layout;
  const side = direction === "VERTICAL" ? cross : main;
  return side === "SPACE_BETWEEN" ? undefined : side;
}

const alignments = { MIN: undefined, CENTER: "CENTER", MAX: "RIGHT" } as const;

/** The layer over all of the room, with what is in it on the side where it was. */
function filled(node: KitNode, side: KitLayout["cross"], x: number, width: number): KitNode {
  if (node.kind === "text") {
    const { align: _, ...text } = node;
    const align = alignments[side];
    return { ...text, ...(align && { align }), x, width, across: "FILL" };
  }
  return node.kind === "frame" ? withRoom({ ...node, x, width, across: "FILL" }) : node;
}

/** The one child that may fill its line, and at which side its words are then. */
function whoFills(
  node: KitFrame,
  layout: KitLayout,
): { child: KitNode; side: KitLayout["cross"] }[] {
  const flow = inFlow(node);
  const hugging = (child: KitNode) => child.across === "HUG" && sideOf(child) !== undefined;
  if (layout.direction === "VERTICAL")
    return flow.flatMap((child) =>
      // A text by itself goes to any side. What is in a frame has to be there already.
      hugging(child) && (child.kind === "text" || sideOf(child) === layout.cross)
        ? [{ child, side: layout.cross }]
        : [],
    );
  if (flow.some(({ across }) => across === "FILL")) return [];
  const [first, last] = [flow[0], flow.at(-1)];
  const child =
    layout.main === "MIN"
      ? last
      : layout.main === "SPACE_BETWEEN" && flow.length <= 2
        ? first
        : undefined;
  if (!child || !hugging(child)) return [];
  return child.kind === "text" || sideOf(child) === "MIN" ? [{ child, side: "MIN" }] : [];
}

/** The frame with its texts as wide as their lines, wherever that changes nothing to be seen. */
export function withRoom(node: KitFrame): KitFrame {
  const { layout } = node;
  const deeper = (child: KitNode) => (child.kind === "frame" ? withRoom(child) : child);
  if (!layout || node.across === "HUG") return { ...node, children: node.children.map(deeper) };
  const [, right, , left] = layout.padding;
  const line = typeof node.stroke?.weight === "number" ? 2 * node.stroke.weight : 0;
  const others = (child: KitNode) =>
    layout.direction === "VERTICAL"
      ? 0
      : inFlow(node).reduce(
          (sum, other) => sum + (other === child ? 0 : other.width + layout.gap),
          0,
        );
  const room = new Map(
    whoFills(node, layout).flatMap(({ child, side }) => {
      const width = node.width - left - right - line - others(child);
      const x = layout.direction === "VERTICAL" ? left : child.x;
      return width >= child.width + SPARE ? [[child, filled(child, side, x, width)] as const] : [];
    }),
  );
  // The room between the two is now the first one's, and Figma has nothing left to share out.
  const isShared = layout.main === "SPACE_BETWEEN" && room.size > 0;
  return {
    ...node,
    ...(isShared && layout.direction === "HORIZONTAL" && { layout: { ...layout, main: "MIN" } }),
    children: node.children.map((child) => room.get(child) ?? deeper(child)),
  };
}
