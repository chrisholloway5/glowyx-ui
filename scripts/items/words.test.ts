import { describe, expect, it } from "vitest";
import { loadItems } from "./load.ts";
import { entry, folderOf } from "./made-up.ts";
import { pieceWords } from "./words.ts";

const ui = "packages/ui/src/components/ui";
const library = folderOf({
  [`${ui}/base.ts`]: `export interface StepLabels {
  /** Default "Back". */
  back: string;
}
export interface BaseProps {
  /** Default "Close". */
  closeLabel?: string | undefined;
  /** Default "Loading". */
  loadingLabel?: string | undefined;
}`,
  [`${ui}/panel.tsx`]: `import type { BaseProps, StepLabels } from "./base.js";
export interface PanelLabels extends StepLabels {
  next: string;
  /** The rows. Default "3 rows". */
  rows: (count: number) => string;
  page: (page: string) => string;
  /** Its mark. */
  mark: string;
}
const english: PanelLabels = {
  back: "Back",
  next: "Next",
  rows: (count) => (count === 1 ? "1 row" : \`\${count} rows\`),
  page: (page) => \`Page \${page}\`,
  mark: "·",
};
interface PanelOwnProps extends Omit<BaseProps, "loadingLabel"> {
  title?: string | undefined;
  /** Default "start". */
  side?: "start" | "end" | undefined;
  /** Default "Europe/Vienna". */
  timeZone?: string | undefined;
  labels?: { [Name in keyof PanelLabels]?: PanelLabels[Name] | undefined } | undefined;
  names?: Partial<PanelLabels> | undefined;
  /** Default \`labels.next\`. */
  hint?: string | undefined;
  /** Default "none". */
  placeholder?: "none" | "Blur" | undefined;
  children?: string | undefined;
}
export type PanelProps = PanelOwnProps & object;
export function Panel({ title = "Details", side = "start" }: PanelProps) {
  return title + side + english.next;
}
export interface PanelFootProps {
  children?: string | undefined;
}
export const PanelFoot = ({ children = "Send" }: PanelFootProps) => children;`,
  [`${ui}/state-mark.tsx`]: `type State = "on" | "off";
export type StateLabels = Record<State, string>;
export const stateLabels: StateLabels = { on: "Running", off: "Stopped" };
export interface StateMarkProps {
  labels?: Partial<StateLabels> | undefined;
}`,
  [`${ui}/plain.tsx`]: `export interface PlainProps {
  /** Default "md". */
  size?: string | undefined;
}`,
});
const item = (kind: "component" | "lib", id: string) => {
  const [text = ""] = Object.values(entry(kind, id));
  return JSON.parse(text.slice("export default ".length, -2));
};
const made = pieceWords(
  [item("component", "panel"), item("lib", "state-mark"), item("component", "plain")],
  library,
);
const wordsOf = (id: string) => made.find((piece) => piece.id === id)?.words;

describe("The words of a piece", () => {
  it("come from its code, and from the types that its props are made of", () => {
    expect(wordsOf("panel")?.PanelProps).toMatchObject({ closeLabel: "Close", title: "Details" });
  });

  it("are listed in a set under the prop that takes it, functions by an example or their code", () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: it is the code of a function.
    const page = "(page) => `Page ${page}`";
    const labels = { back: "Back", next: "Next", rows: "3 rows", page };
    expect(wordsOf("panel")?.PanelProps?.labels).toEqual(labels);
  });

  it("have their names from the code where the type has none", () => {
    expect(wordsOf("state-mark")).toEqual({
      StateMarkProps: { labels: { on: "Running", off: "Stopped" } },
    });
  });

  it("are no values that code reads, and none that were left out of a type", () => {
    expect(Object.keys(wordsOf("panel")?.PanelProps ?? {})).toEqual(
      expect.not.arrayContaining(["side", "timeZone", "loadingLabel", "placeholder"]),
    );
    expect(wordsOf("plain")).toBeUndefined();
  });

  it("belong to the part that has them, and to a set only once", () => {
    expect(wordsOf("panel")?.PanelFootProps).toEqual({ children: "Send" });
    expect(Object.keys(wordsOf("panel")?.PanelProps ?? {}).sort()).toEqual([
      "closeLabel",
      "labels",
      "names",
      "title",
    ]);
  });
});

it("finds the words of our own pieces", async () => {
  const pieces = new Map(pieceWords(await loadItems()).map(({ id, words }) => [id, words]));
  expect(pieces.get("dialog")).toMatchObject({ DialogContentProps: { closeLabel: "Close" } });
  expect(pieces.get("pager")).toMatchObject({
    PagerProps: { labels: { previous: "Previous", next: "Next", pageSize: "Rows per page" } },
  });
  // Its set is one of the dates' and has two more.
  expect(pieces.get("date-picker")).toMatchObject({
    DatePickerSingleProps: { labels: { today: "Today", chooseDates: "Choose dates" } },
  });
}, 60_000);
