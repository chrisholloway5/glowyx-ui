/** Which prop of a part gets which control: the props table's words, the scene's, and the entry's notes. */
import type { DrawnItem, PanelControl } from "../../../apps/docs/src/content/item.ts";
import type { PropRow } from "../../../apps/docs/src/content/types.ts";
import {
  type Control,
  type ControlOption,
  TEXT,
} from "../../../apps/docs/src/site/panel/control.ts";
import type { Tag } from "./tags.ts";
import { field, literalOf, parse } from "./tree.ts";

/** Props that nobody chooses to see a difference. */
const NEVER = new Set(
  `ref id name key form className style render container nonce value checked open pressed paused
  href src target rel lang autoFocus autoComplete tabIndex as`.split(/\s+/),
);

/** What a control changes that the stage hardly shows. These come after the others. */
const QUIET =
  /.Label$|^(?:required|inputMode|largeStep|maxLength|hiddenUntilFound|keepMounted|focusableWhenDisabled|loopFocus|replay|respondTo|timeZone|serverZone)$/;

/** Texts of which only a few mean something, by the end of the prop's name. */
const OFFERED = [
  [/^currency$/, ["EUR", "USD", "GBP", "CHF", "INR"]],
  [/[zZ]one$/, ["UTC", "Europe/London", "America/New_York", "Asia/Tokyo"]],
] as const;
/** A date, a month, a time of the day, a key: half of one while somebody types it is none at all. */
const FORMED = /^\d{4}-\d{2}|^\d{1,2}:\d{2}|^(?:mod|ctrl|alt|shift|meta)\+|^code:/;
/** What somebody looks at first, whichever part it belongs to. */
const LOOKS =
  /^(?:open|variant|loading|disabled|size|tone|shape|colors?|orientation|side|children)$/;

/** Where a control stands among the others: 0 before 1 before 2. */
export const rankOf = ({ prop }: Pick<Control, "prop">): 0 | 1 | 2 =>
  LOOKS.test(prop) ? 0 : QUIET.test(prop) ? 2 : 1;

/** What is in view. One or two more aren't worth a button. */
const SHOWN = 8;

/** Marks what stays behind "3 more": the ones that show the least, wherever they stand. */
export function fold(controls: readonly Control[]): readonly Control[] {
  if (controls.length <= SHOWN + 1) return controls;
  const first = new Set([...controls].sort((a, b) => rankOf(a) - rankOf(b)).slice(0, SHOWN));
  return controls.map((control) => (first.has(control) ? control : { ...control, folded: true }));
}

/**
 * Whether a piece opens over the page by hover alone, as a tooltip does. It never takes the focus, so
 * the panel can hold it open while its side and its distance change. A menu would take it, and so
 * would a hover card, which a press keeps open.
 */
const opensByHover = ({ props }: DrawnItem) =>
  !props.some(({ rows }) => "openOnHover" in rows) &&
  props.some(({ component, rows }) => component.startsWith("Tooltip") || "delay" in rows);

/** The names of our colours in a table's words. */
const COLOURS = { cobalt: "var(--glow-1)", coral: "var(--glow-2)", sun: "var(--glow-3)" };

/** "a | b" → ["a", "b"], but not inside brackets or quotes. */
export function membersOf(type: string): string[] {
  const members: string[] = [];
  let depth = 0;
  let quote = "";
  let from = 0;
  for (const [at, char] of [...type].entries()) {
    if (quote) quote = char === quote ? "" : quote;
    else if (char === '"' || char === "'") quote = char;
    else if ("(<[{".includes(char)) depth += 1;
    else if (")]}".includes(char) || (char === ">" && type[at - 1] !== "=")) depth -= 1;
    else if (char === "|" && depth === 0) {
      members.push(type.slice(from, at).trim());
      from = at + 1;
    }
  }
  return [...members, type.slice(from).trim()].filter(Boolean);
}

const isLiteral = (text: string) => /^(?:"[^"]*"|-?\d+(?:\.\d+)?|true|false)$/.test(text);

/** What a table's default says: a value, or one with words after it that say when it is another. */
function defaultOf(text: string | undefined): { value?: unknown; always: boolean } {
  if (text === undefined) return { always: false };
  if (isLiteral(text)) return { value: JSON.parse(text), always: true };
  if (/^\[.*\]$/.test(text)) {
    const read = readCode(text);
    if (read) return { value: read.value, always: true };
  }
  // Of several words nobody can say which one it is here.
  const [, first] = /^("[^"]*"(?! or ")|-?\d+(?:\.\d+)?),? /.exec(text) ?? [];
  return { ...(first && { value: JSON.parse(first) }), always: false };
}

/** Any code that is written out, objects too. Nothing for brackets round words: "[lowest, highest]". */
function readCode(code: string): { value: unknown } | undefined {
  let program: ReturnType<typeof parse>["program"];
  try {
    ({ program } = parse(`(${code})`));
  } catch {
    return undefined;
  }
  const [statement] = (program.body ?? []) as Parameters<typeof field>[0][];
  const inner =
    field(field(statement, "expression"), "expression") ?? field(statement, "expression");
  return literalOf(inner);
}

/** The colours that a table's words name: "the theme's coral and cobalt glows", "chart-1 to chart-5". */
function coloursIn(words = ""): string[] {
  const charts = /chart-(\d) to chart-(\d)/.exec(words);
  if (charts) {
    const [from, to] = [Number(charts[1]), Number(charts[2])];
    return Array.from({ length: to - from + 1 }, (_, index) => `var(--chart-${from + index})`);
  }
  if (/^var\(--[\w-]+\)$/.test(words)) return [words];
  const named = [...words.matchAll(/cobalt|coral|sun/g)].map(
    ([name]) => COLOURS[name as keyof typeof COLOURS],
  );
  if (named.length > 0) return named;
  return /theme's glows/.test(words) ? Object.values(COLOURS) : [];
}

const niceUp = (value: number) => {
  const size = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 3, 5, 10].find((times) => times * size >= value * 0.999) ?? 10) * size;
};
const tidy = (value: number) => Number(value.toPrecision(6));

/**
 * How far a number of an effect goes when its row has no range: from a step above nothing to three
 * times its default. A part of one stays under one.
 */
function rangeAround(value: number): [number, number, number] {
  if (value === 0) return [0, 2, 0.1];
  const whole = Number.isInteger(value) && value > 4;
  const step = tidy(Math.max(niceUp(value / 25), whole ? 1 : 0));
  return [step, tidy(Math.ceil(niceUp(value * 2.4) / step) * step), step];
}

/** The step of a number field, by the size of the number. */
function stepOf(value: number): number {
  const decimals = String(value).split(".")[1]?.length ?? 0;
  if (decimals > 0) return tidy(10 ** -decimals);
  const size = Math.abs(value);
  return size >= 1000 ? 500 : size >= 100 ? 50 : 1;
}

export interface Asked {
  item: DrawnItem;
  tag: Tag;
  prop: string;
  row: PropRow;
  /** The part that the piece is named after: its variants are about it. */
  main: boolean;
}

/** The control for one row of a table, or none. */
export function controlFor({ item, tag, prop, row, main }: Asked): Control | undefined {
  const { part } = tag;
  const note = (item.panel?.controls?.[part] as Record<string, false | PanelControl> | undefined)?.[
    prop
  ];
  if (note === false) return undefined;
  const written = tag.attributes.find((each) => each.prop === prop);
  if (prop === "open" && !written && row.type === "boolean" && opensByHover(item)) {
    // Switched off, it is the visitor's pointer again that opens it, and only a new start lets go.
    return { part, prop, kind: "switch", start: false, default: false, remount: true };
  }
  if (written && !written.literal && !(note && "presets" in note)) return undefined;
  if (!note && (NEVER.has(prop) || prop.startsWith("on") || !/^[a-z][\w-]*$/i.test(prop))) {
    // "on" is a prop of the icons that change; onSelect and the like are functions.
    if (prop !== "on") return undefined;
  }
  // Opening one of these moves the focus: the visitor does that on the stage.
  const opens = ["overlays", "forms", "dates", "navigation"];
  if (prop === "defaultOpen" && opens.includes(item.category)) return undefined;

  const said = defaultOf(row.default);
  const start = written?.literal ? written.literal.value : said.value;
  const base = {
    part,
    prop,
    ...(start !== undefined && { start }),
    ...(said.always && { default: said.value }),
    ...((/^default[A-Z]/.test(prop) || prop === "multiple") && { remount: true as const }),
  };
  if (note) return noted(base, note);

  const type = /^Responsive<(.*)>$/.exec(row.type)?.[1] ?? row.type;
  const members = membersOf(type).filter((each) => !["null", "undefined", "…"].includes(each));
  const literals = members.filter(isLiteral).map((each) => JSON.parse(each) as ControlOption);
  const others = members.filter((each) => !isLiteral(each));

  if (/^colou?rs?$/.test(prop) && others.every((each) => /string/.test(each))) {
    const colours = written ? start : coloursIn(row.default);
    const several = /\[/.test(type);
    if (typeof colours === "string") return { ...base, kind: "colors", start: colours };
    if (!Array.isArray(colours) || colours.length === 0) return undefined;
    return { ...base, kind: "colors", start: several ? colours : colours[0] };
  }
  if (others.includes("boolean")) {
    if (literals.length > 0) {
      return chips({ ...base, options: [true, false, ...literals] });
    }
    if (others.some((each) => !["boolean", "string", "ReactNode"].includes(each))) return undefined;
    // What it is by itself depends on something else: then "false" is a choice of its own.
    if (row.default !== undefined && !said.always && !written) {
      return chips({ ...base, options: [true, false] });
    }
    if (start !== undefined && typeof start !== "boolean") return undefined;
    return { ...base, kind: "switch", start: start ?? false, default: said.value ?? false };
  }
  if (literals.length > 1) {
    const options = optionsOf(item, tag, prop, literals, main);
    // The way back to what it starts with, such as "auto", which is no look of its own.
    const first = literals.find((value) => value === start && !options.includes(value));
    return chips({ ...base, options: first === undefined ? options : [first, ...options] });
  }
  if (others.length === 1 && others[0] === "number") {
    if (start !== undefined && typeof start !== "number") return undefined;
    const number = start as number | undefined;
    const around = row.range ?? guessed(item, prop, number);
    if (around && number !== undefined && around[0] <= number && number <= around[1]) {
      return { ...base, kind: "slider", range: around };
    }
    return { ...base, kind: "number", step: stepOf(number ?? 1) };
  }
  if (
    literals.length === 0 &&
    typeof start === "string" &&
    others.every((each) => each === "string" || each === "ReactNode")
  ) {
    const [, few] = OFFERED.find(([name]) => name.test(prop)) ?? [];
    if (few) return { ...base, kind: "select", options: [...new Set([start, ...few])] };
    return FORMED.test(start) ? undefined : { ...base, kind: "text" };
  }
  return undefined;
}

function guessed(item: DrawnItem, prop: string, value: number | undefined) {
  if (value === undefined || value < 0) return undefined;
  if (/^(?:side|align)Offset$/.test(prop)) return [0, 32, 1] as const;
  return item.kind === "effect" || item.kind === "icon" ? rangeAround(value) : undefined;
}

const chips = (
  control: Omit<Control, "kind"> & { options: readonly ControlOption[] },
): Control => ({
  ...control,
  kind: control.options.length > 8 ? "select" : "chips",
});

/** A union's values without the second names some have, and without those that need an icon for words. */
function optionsOf(
  { variants }: DrawnItem,
  tag: Tag,
  prop: string,
  literals: readonly ControlOption[],
  main: boolean,
): ControlOption[] {
  const axis: readonly ControlOption[] = (main && variants?.axes[prop]) || [];
  const known =
    axis.length > 1 && axis.every((value) => literals.includes(value))
      ? [...axis]
      : literals.filter((value) => value !== "default" || !literals.includes("md"));
  const words = tag.text !== undefined;
  return known.filter((value) => !words || !/^icon(?:-|$)/.test(String(value)));
}

function noted(base: Omit<Control, "kind">, note: PanelControl): Control {
  if ("options" in note) return chips({ ...base, options: note.options });
  if ("range" in note) return { ...base, kind: "slider", range: note.range };
  const { default: _, ...rest } = base;
  return {
    ...rest,
    kind: "presets",
    start: undefined,
    options: Object.keys(note.presets),
    presets: Object.fromEntries(
      Object.entries(note.presets).map(([name, code]) => [name, [undefined, code]]),
    ),
  };
}

/** The control for the words between a part's tags. */
export const textControl = (part: string, text: string): Control => ({
  part,
  prop: TEXT,
  kind: "text",
  start: text,
});
