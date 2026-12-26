/** The first page: what the kit is, and all colours, text styles and shadows to look at. */
import type {
  KitFrame,
  KitHead,
  KitLayout,
  KitNode,
  KitRun,
  KitShadow,
  KitText,
  KitVariable,
  Rgba,
} from "./kit.ts";

const INK: Rgba = [0.1, 0.1, 0.1, 1];
const ink = { kind: "solid", color: INK, variable: "foreground" } as const;
const pale = { kind: "solid", color: [0.45, 0.45, 0.45, 1], variable: "muted-foreground" } as const;
const line = {
  paint: { kind: "solid", color: [0.9, 0.9, 0.9, 1], variable: "border" },
  weight: 1,
  align: "INSIDE",
} as const;
const ground = { kind: "solid", color: [1, 1, 1, 1], variable: "background" } as const;

type Words = Partial<Omit<KitRun, "text">> & { width?: number };

function text(words: string, { width, ...look }: Words = {}): KitText {
  const run: KitRun = {
    text: words,
    family: "sans",
    weight: 400,
    size: 13,
    line: 18,
    fill: ink,
    ...look,
  };
  const height = run.line ?? run.size * 1.25;
  return {
    kind: "text",
    name: words.slice(0, 40),
    ...{ x: 0, y: 0, width: width ?? words.length * run.size * 0.55, height },
    across: width === undefined ? "HUG" : "FIXED",
    down: "HUG",
    runs: [run],
    lines: 1,
  };
}

function group(
  name: string,
  direction: KitLayout["direction"],
  gap: number,
  children: readonly KitNode[],
  more: Partial<KitFrame> = {},
): KitFrame {
  return {
    kind: "frame",
    name,
    ...{ x: 0, y: 0, width: 100, height: 100 },
    across: "HUG",
    down: "HUG",
    layout: { direction, gap, padding: [0, 0, 0, 0], main: "MIN", cross: "MIN" },
    children,
    ...more,
  };
}

/** Rows of so many, since a frame of the kit doesn't wrap. */
function rows(name: string, each: number, gap: number, all: readonly KitNode[]): KitFrame {
  const count = Math.ceil(all.length / each);
  return group(
    name,
    "VERTICAL",
    gap,
    Array.from({ length: count }, (_, at) =>
      group("row", "HORIZONTAL", gap, all.slice(at * each, (at + 1) * each)),
    ),
  );
}

const board = (name: string, children: readonly KitNode[]): KitFrame =>
  group(name, "VERTICAL", 32, [text(name, { size: 28, weight: 600, line: 36 }), ...children], {
    layout: {
      direction: "VERTICAL",
      gap: 32,
      padding: [48, 48, 48, 48],
      main: "MIN",
      cross: "MIN",
    },
    fills: [ground],
  });

function swatch({ name, light }: KitVariable): KitFrame {
  const chip: KitNode = {
    kind: "rect",
    name: "colour",
    ...{ x: 0, y: 0, width: 144, height: 48 },
    across: "FIXED",
    down: "FIXED",
    radius: [8, 8, 8, 8],
    fills: [{ kind: "solid", color: light as Rgba, variable: name }],
    stroke: line,
  };
  return group(name, "VERTICAL", 6, [chip, text(name, { size: 11, line: 16, width: 144 })]);
}

/** The folder of a variable: "core" of "core/primary". */
const folder = ({ path }: KitVariable) => path.split("/").slice(0, -1).join("/") || "other";

function colours(head: KitHead): KitFrame {
  const all = head.variables.filter(({ type, made }) => type === "COLOR" && !made);
  const folders = [...new Set(all.map(folder))];
  return board(
    "Colours",
    folders.map((name) =>
      group(name, "VERTICAL", 12, [
        text(name, { weight: 600, size: 15, line: 20 }),
        rows("colours", 8, 16, all.filter((one) => folder(one) === name).map(swatch)),
      ]),
    ),
  );
}

const styles = (head: KitHead): KitFrame =>
  board(
    "Text styles",
    head.textStyles.map(({ name, run }) =>
      group(name, "VERTICAL", 4, [
        text(name, { size: 11, line: 16, fill: pale }),
        text("A quick look at every letter", { ...run, fill: ink }),
      ]),
    ),
  );

function shadows(head: KitHead): KitFrame {
  const card = ({ name, shadows }: { name: string; shadows: readonly KitShadow[] }): KitNode => ({
    ...group(name, "VERTICAL", 0, [text(name, { size: 12, line: 16 })]),
    across: "FIXED",
    down: "FIXED",
    width: 176,
    height: 96,
    layout: {
      direction: "VERTICAL",
      gap: 0,
      padding: [0, 0, 0, 0],
      main: "CENTER",
      cross: "CENTER",
    },
    radius: [12, 12, 12, 12],
    fills: [ground],
    clips: true,
    shadows,
    shadowStyle: name,
  });
  return board("Shadows", [rows("shadows", 4, 48, head.effectStyles.map(card))]);
}

function about(head: KitHead, modes: boolean): KitFrame {
  const wide = 640;
  const lines = [
    `Made from version ${head.version} of the library, by the plugin in its repository.`,
    "Every colour, size, corner and font is a variable or a style, named as in the code. Change a variable and everything that uses it follows.",
    modes
      ? "For the dark look, choose the mode Dark of the collection Colours on a frame, a section or a page."
      : "This file's plan has one mode for each collection, so the dark look has variables and components of its own. Their names end in “dark”.",
    "To bring the kit up to a newer version, run the plugin of that version in this file. It changes what is here and leaves what you made alone.",
  ];
  return board(
    "Glowyx UI",
    lines.map((words) => ({
      ...text(words, { size: 15, line: 24, width: wide }),
      lines: Math.ceil((words.length * 7.4) / wide),
    })),
  );
}

/** The boards of the first page, by the key that a second run finds them with. */
export const boards = (head: KitHead, modes: boolean): Record<string, KitFrame> => ({
  about: about(head, modes),
  colours: colours(head),
  type: styles(head),
  shadows: shadows(head),
});
