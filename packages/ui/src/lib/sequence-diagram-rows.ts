import { round } from "./chart-utils.js";

/** Who takes part. */
export interface SequenceActor {
  id: string;
  label: string;
  /** The picture on its card. Default none. */
  kind?: "person" | "system" | "store" | undefined;
}

export type SequenceMessageKind = "call" | "answer" | "async" | "lost";

/** One sends something to another, or to itself. */
export interface SequenceMessage {
  /** An actor's id. One that isn't among the actors is added at the end. */
  from: string;
  to: string;
  text: string;
  /** A question that waits, its answer, one that nobody waits for, or one that never arrives. Default "call". */
  kind?: SequenceMessageKind | undefined;
  /** A line in small under the text. */
  note?: string | undefined;
}

/** A remark on one actor, or on all from the first to the last of several. An empty list is one on all. */
export interface SequenceNote {
  note: string;
  over: string | readonly string[];
}

/** Steps that repeat, that depend on something, or that happen at the same time. */
export interface SequenceGroup {
  group: "loop" | "if" | "parallel";
  /** How often, on what, or what for. */
  label: string;
  steps: readonly SequenceStep[];
  /** What happens otherwise. */
  else?: readonly SequenceStep[] | undefined;
  /** When that is. */
  elseLabel?: string | undefined;
}

export type SequenceStep = SequenceMessage | SequenceNote | SequenceGroup;

/** The words the diagram writes itself. Those with names get them, so that each language has its own order. */
export interface SequenceDiagramText {
  /** Default "Browser to Server:". */
  call: (from: string, to: string) => string;
  /** Default "Server answers Browser:". */
  answer: (from: string, to: string) => string;
  /** Default "Server tells Mail, without waiting:". */
  async: (from: string, to: string) => string;
  /** Default "Server to Mail, which never arrives:". */
  lost: (from: string, to: string) => string;
  /** Default "Server to itself:". */
  self: (name: string) => string;
  /** Default "Note on Browser, Server:". */
  note: (names: readonly string[]) => string;
  /** Default "Repeat". */
  loop: string;
  /** Default "If". */
  if: string;
  /** Default "Otherwise". */
  else: string;
  /** Default "At the same time". */
  parallel: string;
}

/** The words in English. */
export const sequenceWords: SequenceDiagramText = {
  call: (from, to) => `${from} to ${to}:`,
  answer: (from, to) => `${from} answers ${to}:`,
  async: (from, to) => `${from} tells ${to}, without waiting:`,
  lost: (from, to) => `${from} to ${to}, which never arrives:`,
  self: (name) => `${name} to itself:`,
  note: (names) => `Note on ${names.join(", ")}:`,
  loop: "Repeat",
  if: "If",
  else: "Otherwise",
  parallel: "At the same time",
};

/** An actor at work in a row: from the arrow in it on, up to that arrow, all through, or only just after the arrow. */
export interface SequenceBar {
  actor: number;
  /** How many of its bars are open below this one. */
  depth: number;
  part: "start" | "end" | "whole" | "short";
}

interface Row {
  bars: SequenceBar[];
}

/** From one life line to another, both by the actor's place. A group with a loop at its last actor reaches one further. */
interface Reach {
  from: number;
  to: number;
}

export type SequenceRow =
  | (Row &
      Reach & {
        type: "message";
        number: number;
        step: SequenceMessage;
        /** The gap that its text stands in, by the life line before it. */
        gap: number;
      })
  | (Row &
      Reach & {
        type: "note";
        step: SequenceNote;
        /** How many groups it is in. */
        depth: number;
        names: string[];
      })
  | (Row &
      Reach & {
        type: "group";
        step: SequenceGroup;
        /** 0 for one that isn't in another. */
        depth: number;
        rows: SequenceRow[];
        otherwise: (Row & { rows: SequenceRow[] }) | undefined;
        /** The bars that go through its lower edge. */
        end: Row;
      });

export interface SequenceLayout {
  actors: SequenceActor[];
  rows: SequenceRow[];
  /** How many messages there are. */
  count: number;
  /** The columns of every row: half a head, the gaps between the life lines, and room after the last one. */
  columns: string;
  /** How wide a head is, how wide the diagram has to be, and how wide it needs to be at most: in rem. */
  head: number;
  least: number;
  most: number;
}

interface OpenBar {
  actor: number;
  start: number;
  end: number | undefined;
}

/** How wide a text is, about, in rem. A sign of Chinese, Japanese or Korean is as wide as it is high. */
const widthOf = (text: string, code: boolean) =>
  Array.from(text).reduce(
    (sum, sign) => sum + ((sign.codePointAt(0) ?? 0) > 0x2e80 ? 0.9 : code ? 0.54 : 0.47),
    0,
  );

/**
 * What a sequence diagram draws, worked out from its steps alone: the rows with the actors that are at work in each,
 * and columns that are wide where the texts are long. So a server draws the same as a browser.
 */
export function sequenceRows(
  given: readonly SequenceActor[],
  steps: readonly SequenceStep[],
  { code = false, activations = true }: { code?: boolean; activations?: boolean } = {},
): SequenceLayout {
  const actors: SequenceActor[] = [];
  const places = new Map<string, number>();
  const add = (actor: SequenceActor) => {
    if (places.has(actor.id)) return;
    places.set(actor.id, actors.length);
    actors.push(actor);
  };
  const placeOf = (id: string) => {
    add({ id, label: id });
    return places.get(id) as number;
  };
  given.forEach(add);

  /** Every line of the drawing, from top to bottom. */
  const lines: Row[] = [];
  const line = <T extends object>(row: T): T & Row => {
    const whole = Object.assign(row, { bars: [] });
    lines.push(whole);
    return whole;
  };
  const bars: OpenBar[] = [];
  const sent: { actor: number; at: number }[] = [];
  const called: { actor: number; at: number }[] = [];
  let count = 0;

  /** Goes through the steps, and gives back who is still at work after them. */
  function walk(
    list: readonly SequenceStep[],
    depth: number,
    before: readonly OpenBar[],
  ): { rows: SequenceRow[]; open: readonly OpenBar[] } {
    let open = before;
    const rows = list.map((step): SequenceRow => {
      const at = lines.length;
      if ("over" in step) {
        const ids = typeof step.over === "string" ? [step.over] : step.over;
        const over = ids.length > 0 ? ids.map(placeOf) : actors.map((_, i) => i);
        const to = Math.max(0, ...over);
        return line({
          type: "note",
          step,
          depth,
          from: Math.min(to, ...over),
          to,
          names: over.map((place) => (actors[place] as SequenceActor).label),
        } as const);
      }
      if ("group" in step) {
        const row = line({ type: "group", step, depth, from: 0, to: 0 } as const);
        const first = walk(step.steps, depth + 1, open);
        let otherwise: (Row & { rows: SequenceRow[] }) | undefined;
        if (step.else) {
          const head = line({});
          const second = walk(step.else, depth + 1, step.group === "if" ? open : first.open);
          otherwise = Object.assign(head, { rows: second.rows });
          open = second.open.filter((bar) => step.group !== "if" || first.open.includes(bar));
        } else if (step.group !== "if") {
          // What is only answered if something holds is still at work where it doesn't.
          open = first.open;
        }
        const all = [...first.rows, ...(otherwise?.rows ?? [])];
        const from = Math.min(...all.map((one) => Math.min(one.from, one.to)));
        // A loop to oneself stands beside the life line, and so does the end of a group on one actor.
        const to = Math.max(
          ...all.map(
            (one) =>
              Math.max(one.from, one.to) + (one.type !== "note" && one.from === one.to ? 1 : 0),
          ),
        );
        return Object.assign(row, {
          from: all.length > 0 ? from : 0,
          to: all.length > 0 ? Math.max(to, from + 1) : Math.max(1, actors.length - 1),
          rows: first.rows,
          otherwise,
          end: line({}),
        });
      }
      const [from, to] = [placeOf(step.from), placeOf(step.to)];
      count += 1;
      const row = line({ type: "message", number: count, step, from, to, gap: from } as const);
      const kind = step.kind ?? "call";
      if (from !== to) {
        sent.push({ actor: from, at });
        if (kind === "answer") {
          const bar = open.filter((one) => one.actor === from).at(-1);
          if (bar) {
            bar.end = at;
            open = open.filter((one) => one !== bar);
          }
        } else if (kind === "call") {
          called.push({ actor: to, at });
          const bar = { actor: to, start: at, end: undefined };
          bars.push(bar);
          open = [...open, bar];
        }
      }
      return row;
    });
    return { rows, open };
  }
  const { rows } = walk(steps, 0, []);

  for (const [i, bar] of activations ? bars.entries() : []) {
    let { end } = bar;
    if (end === undefined) {
      // Never answered: it works for as long as it sends, until somebody calls it again.
      const next =
        called.find(({ actor, at }) => actor === bar.actor && at > bar.start)?.at ?? lines.length;
      const last = sent
        .filter(({ actor, at }) => actor === bar.actor && at > bar.start && at < next)
        .at(-1);
      end = last?.at ?? bar.start;
      bar.end = end;
    }
    const depth = bars
      .slice(0, i)
      .filter((one) => one.actor === bar.actor && (one.end ?? 0) > bar.start).length;
    for (let at = bar.start; at <= end; at++) {
      const part =
        bar.start === end ? "short" : at === bar.start ? "start" : at === end ? "end" : "whole";
      lines[at]?.bars.push({ actor: bar.actor, depth, part });
    }
  }

  const amount = actors.length;
  const gaps: number[] = Array.from({ length: amount }, () => 0);
  const widen = (list: readonly SequenceRow[]) => {
    for (const row of list) {
      if (row.type === "group") {
        widen(row.rows);
        widen(row.otherwise?.rows ?? []);
      } else if (row.type === "message" && Math.abs(row.from - row.to) < 2) {
        // Room for the number, or for the loop beside which the text stands.
        const { text, note = "" } = row.step;
        const need =
          Math.max(widthOf(text, code), widthOf(note, false) * 0.86) +
          (row.from === row.to ? 4.5 : 4);
        const gap = Math.min(row.from, row.to);
        gaps[gap] = Math.max(gaps[gap] ?? 0, Math.min(row.from === row.to ? 13 : 19, need));
      }
    }
  };
  widen(rows);
  // A text that crosses several gaps stands in the widest, and the first of them from its sender on. So none ever runs
  // across a life line, or the bar on one.
  const floors = gaps.map(() => 0);
  for (const row of lines as SequenceRow[]) {
    if (row.type !== "message") continue;
    const step = Math.sign(row.to - row.from);
    let best = Math.min(row.from, row.from + step);
    for (let at = row.from; at !== row.to; at += step) {
      const gap = Math.min(at, at + step);
      if ((gaps[gap] ?? 0) > (gaps[best] ?? 0)) best = gap;
    }
    row.gap = best;
    // However narrow the diagram is, a word of usual length stays in one piece.
    const word = Math.max(...row.step.text.split(/\s/).map((one) => widthOf(one, code)));
    floors[best] = Math.max(floors[best] ?? 0, Math.min(5, word) + (step ? 3.6 : 4.4));
  }
  // The heads are as wide as leaves all of it in 32rem, where the list ends. More than six need a wider place.
  let head = amount > 6 ? 7 : 8;
  let narrow: number[];
  let least: number;
  do {
    narrow = floors.map((floor, i) => Math.max(floor, i === amount - 1 ? head / 2 : head));
    least = narrow.reduce((sum, gap) => sum + gap, head / 2);
    head -= 0.25;
  } while (amount <= 6 && least > 31 && head >= 5);
  head += 0.25;
  return {
    actors,
    rows,
    count,
    columns: [
      `${round(head / 2)}rem`,
      ...narrow.map((gap, i) => `minmax(${round(gap)}rem,${round(Math.max(gap, gaps[i] ?? 0))}fr)`),
    ].join(" "),
    head: round(head - 0.5),
    least: round(least),
    most: round(narrow.reduce((sum, gap, i) => sum + Math.max(gap, gaps[i] ?? 0), head / 2)),
  };
}
