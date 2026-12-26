import type { Ink } from "../code/runs.ts";
import { type Given, TEXT } from "./control.ts";

/**
 * Prints the code of a scene with what the visitor has chosen. It isn't a formatter: it only decides
 * about the tags that a control changes, and lays them out as Biome would at 80 columns.
 */

/** A run of code. `of` names the control that has just written it: "Button.size". */
export type Run = readonly [ink: Ink, text: string, of?: string];

/** A tag that controls can change, or a whole element when they change its words too. */
export interface Slot {
  part: string;
  /** As the file has it. */
  raw: readonly Run[];
  /** How far in the line stands that the tag starts on. */
  indent: number;
  /**
   * Whether it may be broken over several lines: `line`, alone on its own; `return`, all of a return
   * on one line, which gets brackets then. Among other things on its line it stays in one.
   */
  breaks: "line" | "return" | "never";
  /** What the scene says, each with its name, and lines after the first as if it stood at the margin. */
  attributes: readonly (readonly [prop: string, code: readonly Run[]])[];
  /** "<Person>" */
  type?: readonly Run[];
  end: ">" | "/>";
  /** The words between the tags, for a part whose words have a control. */
  text?: string;
}

export interface Template {
  pieces: readonly (Run | Slot)[];
  /** The number of pieces before the component: imports, and the data above it. */
  head: number;
}

const WIDTH = 80;

const isSlot = (piece: Run | Slot): piece is Slot => "part" in piece;

const codeOf = (runs: readonly Run[]) => runs.map(([, text]) => text).join("");

/** In double quotes, or in single ones when that saves escaping, as the formatter would. */
function quoted(text: string): string {
  const json = JSON.stringify(text);
  const count = (mark: string) => text.split(mark).length;
  if (count('"') <= count("'")) return json;
  return `'${json.slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`;
}

function literal(value: unknown): Run[] {
  if (typeof value === "string") return [["s", quoted(value)]];
  if (typeof value === "number" && value < 0) {
    return [
      ["k", "-"],
      ["c", String(-value)],
    ];
  }
  return [["c", String(value)]];
}

/** `name="value"`, on several lines when it is a list that doesn't fit into `room`. */
function attribute(name: string, value: unknown, room: number): Run[] {
  if (value === true) return [["f", name]];
  const start: Run[] = [
    ["f", name],
    ["k", "="],
  ];
  // An entity would change its meaning inside a JSX string, and so would a backslash in braces.
  if (typeof value === "string" && !/[&\\\n]/.test(value)) {
    if (!value.includes('"')) return [...start, ["s", `"${value}"`]];
    if (!value.includes("'")) return [...start, ["s", `'${value}'`]];
  }
  if (!Array.isArray(value)) return [...start, ["f", "{"], ...literal(value), ["f", "}"]];
  const items = value.map((item) => literal(item));
  const line: Run[] = [
    ...start,
    ["f", "{["],
    ...items.flatMap((item, index): Run[] => (index > 0 ? [["p", ", "], ...item] : item)),
    ["f", "]}"],
  ];
  if (codeOf(line).length <= room) return line;
  return [
    ...start,
    ["f", "{[\n"],
    ...items.flatMap((item): Run[] => [["f", "  "], ...item, ["p", ","], ["f", "\n"]]),
    ["f", "]}"],
  ];
}

/** Words between tags, in braces where JSX would read them differently. */
const wordsOf = (text: string): Run =>
  /[{}<>&]|^\s|\s$|\s\s/.test(text) ? ["s", `{${quoted(text)}}`] : ["f", text];

/** Words over as many lines as they need. */
function filled(text: string, indent: number): string {
  const pad = " ".repeat(indent);
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && indent + last.length + 1 + word.length <= WIDTH) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else lines.push(word);
  }
  return lines.join(`\n${pad}`);
}

const pushedIn = (runs: readonly Run[], by: number): Run[] =>
  runs.map(([ink, text, of]) => [ink, text.replaceAll("\n", `\n${" ".repeat(by)}`), of]);

/** What the slot reads with `props` in it. `rest` is how much of its last line the code after it fills. */
function filledSlot(
  slot: Slot,
  props: Readonly<Record<string, unknown>>,
  written: Readonly<Record<string, string>>,
  column: number,
  rest: number,
): Run[] {
  const { part, type = [], end: fileEnd } = slot;
  const inBrackets = slot.breaks === "return";
  const indent = slot.indent + (inBrackets ? 2 : 0);
  const room = slot.breaks === "never" ? Number.POSITIVE_INFINITY : WIDTH - indent - 2;
  const own = ([ink, text]: Run, prop: string): Run => [ink, text, `${part}.${prop}`];
  const print = (prop: string): Run[] => {
    const code = written[`${part}.${prop}`];
    const runs: Run[] =
      code === undefined
        ? attribute(prop, props[prop], room)
        : [
            ["f", prop],
            ["k", "="],
            ["f", `{${code}}`],
          ];
    return runs.map((run) => own(run, prop));
  };
  const attributes: (readonly Run[])[] = slot.attributes.flatMap(([prop, code]) => {
    if (!(prop in props)) return [code];
    return props[prop] === undefined ? [] : [print(prop)];
  });
  const there = new Set(slot.attributes.map(([prop]) => prop));
  for (const prop of Object.keys(props)) {
    if (prop !== TEXT && !there.has(prop) && props[prop] !== undefined)
      attributes.push(print(prop));
  }

  const given = TEXT in props ? String(props[TEXT] ?? "") : slot.text;
  // A part without words closes itself.
  const text = given === "" ? undefined : given;
  const end = slot.text !== undefined && text === undefined ? "/>" : fileEnd;
  const name: Run[] = [["f", "<"], ["c", part], ...type];
  const line: Run[] = [
    ...name,
    ...attributes.flatMap((runs): Run[] => [["f", " "], ...runs]),
    ["f", end === "/>" ? " />" : ">"],
  ];
  const words = text === undefined ? undefined : wordsOf(text);
  const lit = (run: Run): Run => (TEXT in props ? own(run, TEXT) : run);
  const closing: Run[] =
    text === undefined
      ? []
      : [
          ["f", "</"],
          ["c", part],
          ["f", ">"],
        ];
  const whole: Run[] = words ? [...line, lit(words), ...closing] : line;
  if (slot.breaks === "never") return whole;

  const several = attributes.some((runs) => codeOf(runs).includes("\n"));
  // One plain text stays beside the tag's name however long it is, as the formatter leaves it.
  const alone = attributes.length === 1 && /^[\w-]+="[^"]*"$/.test(codeOf(attributes[0] ?? []));
  const fits = (runs: readonly Run[], from: number, after: number) =>
    from + codeOf(runs).length + after <= WIDTH;
  const tagFits = (from: number, after: number) =>
    !several && (attributes.length === 0 || alone || fits(line, from, after));
  // Words after a tag with two props or more go on a line of their own, as in Prettier.
  const inOneLine = (from: number, after: number) =>
    words ? !several && attributes.length < 2 && fits(whole, from, after) : tagFits(from, after);
  // A return without brackets has to fit, also with one long text.
  if (inOneLine(column, rest) && (!inBrackets || fits(whole, column, rest))) return whole;

  const breakAt = (by: number): Run => ["f", `\n${" ".repeat(indent + by)}`];
  const tag: Run[] = tagFits(indent, 0)
    ? line
    : [
        ...name,
        ...attributes.flatMap((runs) => [breakAt(2), ...pushedIn(runs, indent + 2)]),
        breakAt(0),
        ["f", end],
      ];
  const oneInBrackets = inBrackets && inOneLine(indent, 0);
  const element: Run[] = oneInBrackets
    ? whole
    : words
      ? [
          ...tag,
          breakAt(2),
          lit([words[0], words[0] === "f" ? filled(words[1], indent + 2) : words[1]]),
          breakAt(0),
          ...closing,
        ]
      : tag;
  if (!inBrackets) return element;
  return [["f", `(\n${" ".repeat(indent)}`], ...element, ["f", `\n${" ".repeat(slot.indent)})`]];
}

/** How much of the line the code after a piece still fills. */
function restOfLine(pieces: Template["pieces"], index: number): number {
  let sum = 0;
  for (const piece of pieces.slice(index + 1)) {
    if (isSlot(piece)) break;
    const newline = piece[1].indexOf("\n");
    if (newline !== -1) return sum + newline;
    sum += piece[1].length;
  }
  return sum;
}

/** Brackets round an element that is all a function gives back. The formatter wants none round a single line. */
const OPENING = /(?:return|=>) \(\n *$/;
const CLOSING = /^\n *\)/;

export interface Printed {
  runs: readonly Run[];
  /** The number of runs before the component. */
  head: number;
}

/** The scene's code with each part's props written in. `written` has the code of those that aren't plain. */
export function print(
  { pieces, head }: Template,
  given: Given,
  written: Readonly<Record<string, string>> = {},
): Printed {
  const runs: Run[] = [];
  let start = 0;
  let column = 0;
  let isOpen = false;
  pieces.forEach((piece, index) => {
    if (index === head) start = runs.length;
    let more: readonly Run[];
    if (isSlot(piece)) {
      const props = given[piece.part];
      more = props
        ? filledSlot(piece, props, written, column, restOfLine(pieces, index))
        : piece.raw;
      const next = pieces[index + 1];
      const [ink, before] = runs.at(-1) ?? ["f", ""];
      if (props && next && !isSlot(next) && CLOSING.test(next[1])) {
        const above = codeOf(runs);
        const code = codeOf(more);
        const line = above.replace(/\(\n *$/, "").replace(/^.*\n/s, "");
        const after = next[1].replace(CLOSING, "").split("\n")[0] ?? "";
        isOpen =
          OPENING.test(above) &&
          !code.includes("\n") &&
          line.length + code.length + after.length <= WIDTH;
        if (isOpen) runs[runs.length - 1] = [ink, before.replace(/\(\n *$/, "")];
      }
    } else {
      more = isOpen ? [[piece[0], piece[1].replace(CLOSING, "")]] : [piece];
      isOpen = false;
    }
    for (const run of more) {
      runs.push(run);
      const newline = run[1].lastIndexOf("\n");
      column = newline === -1 ? column + run[1].length : run[1].length - newline - 1;
    }
  });
  return { runs, head: start };
}

/** What Copy takes. */
export const copyOf = ({ runs }: Printed): string => codeOf(runs);
