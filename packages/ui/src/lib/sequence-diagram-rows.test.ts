import { describe, expect, it } from "vitest";
import { type SequenceRow, type SequenceStep, sequenceRows } from "./sequence-diagram-rows.js";

const people = [
  { id: "a", label: "Ann" },
  { id: "b", label: "Ben" },
  { id: "c", label: "Cem" },
];
const plan = (steps: readonly SequenceStep[], options?: Parameters<typeof sequenceRows>[2]) =>
  sequenceRows(people, steps, options);

/** Every row from top to bottom, with its bars as "b0 start". */
function flat(rows: readonly SequenceRow[]): string[][] {
  const names = "abc";
  const write = ({ bars }: Pick<SequenceRow, "bars">) =>
    bars.map(({ actor, depth, part }) => `${names[actor]}${depth} ${part}`);
  return rows.flatMap((row) =>
    row.type === "group"
      ? [
          write(row),
          ...flat(row.rows),
          ...(row.otherwise ? [write(row.otherwise), ...flat(row.otherwise.rows)] : []),
          write(row.end),
        ]
      : [write(row)],
  );
}
const call = (from: string, to: string, text = "?") => ({ from, to, text });
const answer = (from: string, to: string) => ({ from, to, text: "!", kind: "answer" }) as const;

describe("sequenceRows", () => {
  it("adds actors that aren't listed at the end, once", () => {
    const { actors } = plan([call("a", "mail"), { note: "Hm", over: ["mail", "log"] }]);
    expect(actors.map(({ label }) => label)).toEqual(["Ann", "Ben", "Cem", "mail", "log"]);
  });

  it("numbers the messages through all groups, in the order they are read", () => {
    const { rows, count } = plan([
      call("a", "b"),
      {
        group: "loop",
        label: "twice",
        steps: [
          call("b", "c"),
          { group: "if", label: "late", steps: [call("c", "a")], else: [call("c", "b")] },
          { note: "Not a message", over: "a" },
        ],
      },
      call("b", "a"),
    ]);
    const numbers = (list: readonly SequenceRow[]): number[] =>
      list.flatMap((row) =>
        row.type === "message"
          ? [row.number]
          : row.type === "group"
            ? [...numbers(row.rows), ...numbers(row.otherwise?.rows ?? [])]
            : [],
      );
    expect(numbers(rows)).toEqual([1, 2, 3, 4, 5]);
    expect(count).toBe(5);
  });

  it("draws a bar from a call to its answer, through all rows between", () => {
    const steps = [call("a", "b"), call("b", "c"), answer("c", "b"), answer("b", "a")];
    expect(flat(plan(steps).rows)).toEqual([
      ["b0 start"],
      ["b0 whole", "c0 start"],
      ["b0 whole", "c0 end"],
      ["b0 end"],
    ]);
    expect(flat(plan(steps, { activations: false }).rows)).toEqual([[], [], [], []]);
  });

  it("sets a second bar beside the first when somebody at work is called again", () => {
    expect(
      flat(
        plan([call("a", "b"), call("b", "c"), call("c", "b"), answer("b", "c"), answer("b", "a")])
          .rows,
      ),
    ).toEqual([
      ["b0 start"],
      ["b0 whole", "c0 start"],
      ["b0 whole", "c0 end", "b1 start"],
      ["b0 whole", "b1 end"],
      ["b0 end"],
    ]);
  });

  it("lets one that never answers work for as long as it sends", () => {
    expect(flat(plan([call("a", "b"), call("b", "c"), call("a", "c")]).rows)).toEqual([
      ["b0 start"],
      ["b0 end", "c0 short"],
      ["c0 short"],
    ]);
  });

  it("keeps an actor at work past a condition that answers in one part only", () => {
    const either = (more: Partial<Extract<SequenceStep, { group: string }>>) =>
      plan([
        call("a", "b"),
        { group: "if", label: "wrong", steps: [answer("b", "a")], ...more },
        answer("b", "a"),
      ]).rows;
    expect(flat(either({})).map((bars) => bars.length)).toEqual([1, 1, 1, 1, 1]);
    // Answered in both, it is done.
    expect(flat(either({ else: [answer("b", "a")] })).at(-1)).toEqual([]);
  });

  it("frames a group from its first actor to its last, and a loop with the room beside it", () => {
    const reach = (steps: SequenceStep[]) => {
      const [row] = plan([{ group: "loop", label: "", steps }]).rows;
      return [row?.from, row?.to];
    };
    expect(reach([call("c", "b")])).toEqual([1, 2]);
    expect(reach([call("c", "c")])).toEqual([2, 3]);
    expect(reach([{ note: "", over: "b" }])).toEqual([1, 2]);
    expect(reach([{ group: "if", label: "", steps: [call("a", "c")] }])).toEqual([0, 2]);
    expect(reach([])).toEqual([0, 2]);
  });

  it("takes a note on nobody for one on all, and one without any actor as it comes", () => {
    const [note] = plan([{ note: "Hm", over: [] }]).rows;
    expect(note).toMatchObject({ from: 0, to: 2, names: ["Ann", "Ben", "Cem"] });
    expect(sequenceRows([], [{ note: "Hm", over: [] }]).rows[0]).toMatchObject({ from: 0, to: 0 });
  });

  it("makes room for the small line under a text too", () => {
    const { columns } = plan([
      { ...call("c", "c"), note: "A remark that is long enough for lines" },
    ]);
    expect(columns).toMatch(/minmax\([\d.]+rem,13fr\)$/);
  });

  it("gives a gap the width of the text in it, and no more than a line is long", () => {
    const wide = plan([call("a", "b", "x ".repeat(200)), call("a", "c", "y ".repeat(200))]);
    expect(wide.columns).toBe("4rem minmax(8rem,19fr) minmax(8rem,8fr) minmax(4rem,4fr)");
    expect(wide.most).toBe(4 + 19 + 8 + 4);
    expect(plan([call("a", "b", "x".repeat(20))], { code: true }).columns).toContain("14.8fr");
  });

  it("puts a text that crosses several gaps into the widest one, or beside its sender", () => {
    const gapOf = (steps: SequenceStep[]) => {
      const last = plan(steps).rows.at(-1);
      return last?.type === "message" ? last.gap : undefined;
    };
    expect(gapOf([call("a", "c")])).toBe(0);
    expect(gapOf([call("c", "a")])).toBe(1);
    expect(gapOf([call("b", "c", "a rather long question"), call("a", "c")])).toBe(1);
    expect(gapOf([call("c", "c")])).toBe(2);
  });

  it("never makes a gap narrower than a word of usual length, and tells how much that takes", () => {
    const loop = (id: string) => call(id, id, "Reconsiders");
    const { columns, least, head } = plan(["a", "b", "c"].map(loop));
    // Each gap holds the loop, its number and the word, and the heads give way for that.
    const gap = "minmax(9.4rem,9.67fr)";
    expect(columns).toBe(`2.75rem ${gap} ${gap} ${gap}`);
    expect(head).toBe(5);
    expect(least).toBeLessThan(32);
    const many = Array.from({ length: 6 }, (_, i) => ({ id: `${i}`, label: `${i}` }));
    expect(
      sequenceRows(
        many,
        many.map(({ id }) => loop(id)),
      ).least,
    ).toBeGreaterThan(32);
  });

  it("fits six into 32rem, and more into as much as they need", () => {
    const wide = (amount: number) =>
      sequenceRows(
        Array.from({ length: amount }, (_, i) => ({ id: `${i}`, label: `${i}` })),
        [],
      ).least;
    expect(wide(6)).toBeLessThan(32);
    expect(wide(4)).toBeLessThan(32);
    expect(wide(9)).toBe(63);
  });

  it("is content with nobody and nothing", () => {
    expect(sequenceRows([], [])).toMatchObject({ actors: [], rows: [], count: 0 });
  });
});
