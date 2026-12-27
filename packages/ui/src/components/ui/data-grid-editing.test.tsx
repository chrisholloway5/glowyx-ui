import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { useDataTable } from "../../hooks/use-data-table.js";
import { type GridHistory, useGridHistory } from "../../hooks/use-grid-history.js";
import { type GridRows, type UseGridRowsOptions, useGridRows } from "../../hooks/use-grid-rows.js";
import {
  applyGridChanges,
  type DataGridHandle,
  type GridChange,
  type GridEditorProps,
} from "../../lib/data-grid-store.js";
import type { DataColumn } from "../../lib/table-model.js";
import { DataGrid, type DataGridProps } from "./data-grid.js";
import { DataGridNextError, DataGridRowButtons, gridEditors } from "./data-grid-editing.js";
import { GridFieldEditor } from "./data-grid-editor.js";

/** How often a cell was drawn. Each one asks for its classes once. */
const draws = vi.hoisted(() => ({ cells: 0 }));
vi.mock("cn", async (original) => {
  const { cn } = await original<{ cn: (...names: unknown[]) => string }>();
  return {
    cn(...names: unknown[]) {
      if (String(names[0]).startsWith("group/cell")) draws.cells += 1;
      return cn(...names);
    },
  };
});

interface Task {
  id: string;
  name: string;
  state: string;
  done: boolean | string;
  due: string | null;
  note: string;
  tags: string[];
  site: string;
}
const task = (id: string, name: string, more: Partial<Task> = {}): Task => ({
  id,
  name,
  state: "",
  done: false,
  due: null,
  note: "",
  tags: [],
  site: "",
  ...more,
});
const tasks = [
  task("a", "Paint the door", {
    state: "open",
    due: "2026-12-24",
    note: "Two coats",
    tags: ["home", "outside"],
    site: "https://paint.example",
  }),
  task("b", "Call the plumber", { state: "late", done: true, site: "javascript:alert(1)" }),
  task("c", "Buy screws"),
];
const columns: DataColumn<Task>[] = [
  { id: "name", header: "Task", rowHeader: true, edit: "text", sortable: true },
  {
    id: "state",
    header: "State",
    edit: "select",
    filter: {
      kind: "choice",
      options: [
        { value: "open", label: "Open" },
        { value: "waiting", label: "Waiting" },
        { value: "ready", label: "Ready" },
      ],
    },
  },
  { id: "done", header: "Done", edit: "checkbox" },
  { id: "due", header: "Due", edit: "date" },
  { id: "note", header: "Note", edit: "long-text" },
  { id: "tags", header: "Tags", edit: "tags", value: (row) => row.tags as never },
  { id: "site", header: "Site", edit: "link" },
];
const at = Object.fromEntries(columns.map(({ id }, place) => [id, place])) as Record<
  keyof Task,
  number
>;
const getRowId = ({ id }: Task) => id;

type Asked = (changes: GridChange[]) => undefined | Promise<unknown>;
const asked = vi.fn<Asked>();
let rowsNow: readonly Task[] = [];
let put: (change: (rows: Task[]) => Task[]) => void = () => {};
let table: ReturnType<typeof useDataTable<Task>>;
let history: GridHistory<Task>;
let made: GridRows<Task>;
const grid = createRef<DataGridHandle<Task>>();

interface SheetProps extends Partial<Omit<DataGridProps<Task>, "table" | "children">> {
  start?: Task[];
  cols?: DataColumn<Task>[];
  limit?: number;
  rowOptions?: Partial<UseGridRowsOptions<Task>>;
  children?: () => ReactNode;
}

function Sheet({
  start = tasks,
  cols = columns,
  limit,
  rowOptions,
  children,
  ...props
}: SheetProps) {
  const [rows, setRows] = useState(start);
  put = setRows;
  rowsNow = rows;
  table = useDataTable({ rows, columns: cols, getRowId, defaultState: { pageSize: "all" } });
  history = useGridHistory({ limit, locale: "en-US" });
  made = useGridRows<Task>({ create: () => task("new", ""), locale: "en-US", ...rowOptions });
  return (
    <DataGrid
      table={table}
      label="Tasks"
      locale="en-US"
      editors={gridEditors}
      features={[history, made]}
      handleRef={grid}
      onCellsChange={(changes) => {
        const answer = asked(changes);
        const apply = () => setRows((last) => applyGridChanges(last, changes, getRowId));
        if (answer) return answer.then(apply);
        apply();
      }}
      {...props}
    >
      {children?.()}
    </DataGrid>
  );
}

const cell = (row: number, column: keyof Task) =>
  document.querySelector(`[data-grid-cell="${row}:${at[column]}"]`) as HTMLElement;
const text = (row: number, column: keyof Task) => cell(row, column).textContent;
const goTo = (row: number, column: keyof Task) => act(() => cell(row, column).focus());
const field = () => document.querySelector("[data-slot=data-grid-editor]") as HTMLInputElement;
const said = () =>
  [...document.querySelectorAll("[data-slot=announcer]")].map((each) => each.textContent).join("");
const names = () =>
  [...document.querySelectorAll("tbody [data-column=name] [data-slot=data-grid-text]")].map(
    ({ textContent }) => textContent,
  );
/** The new values of the last list that the app was asked for. */
const wanted = () =>
  asked.mock.lastCall?.[0].map(({ id, column, value }) => `${id} ${column} ${String(value)}`);

/** The example in the docs of an editor of one's own. */
function PercentEditor(props: GridEditorProps) {
  const { write, parse } = PercentEditor;
  return <GridFieldEditor {...props} inputMode="decimal" write={write} read={parse} />;
}
PercentEditor.write = (value: unknown) =>
  typeof value === "number" ? String(Number((value * 100).toFixed(2))) : String(value ?? "");
PercentEditor.parse = (text: string) => {
  const typed = text.replace("%", "").trim();
  if (!typed) return null;
  const number = Number(typed);
  return Number.isNaN(number) ? text : number / 100;
};
PercentEditor.draw = (value: unknown) =>
  typeof value === "number" ? `${PercentEditor.write(value)} %` : PercentEditor.write(value);
PercentEditor.misread = (value: unknown) => (typeof value === "string" ? "number" : undefined);

beforeEach(() => {
  asked.mockReset();
  draws.cells = 0;
});

describe("gridEditors", () => {
  it("tells in the field what stands at the cell", async () => {
    const user = userEvent.setup();
    const wrong = { state: "gone", due: "soon", site: "x y", done: "maybe", note: "", name: "" };
    render(
      <Sheet
        start={[task("a", "", wrong)]}
        cols={columns.map((column) => ({
          ...column,
          validate: (value) => (value === "" ? "Missing" : ""),
        }))}
      />,
    );
    for (const [column, words] of [
      ["name", "Missing"],
      ["state", "This is not one of the choices"],
      ["due", "This is not a date"],
      ["note", "Missing"],
      ["site", "This is not a link"],
    ] as const) {
      goTo(0, column);
      await user.keyboard("{F2}");
      expect(field(), column).toHaveAccessibleDescription(words);
      expect(field(), column).toBeInvalid();
      await user.keyboard("{Escape}");
    }
    expect(screen.getByRole("checkbox")).toHaveAccessibleDescription("This is neither yes nor no");
    expect(screen.getByRole("checkbox")).toBeInvalid();
  });

  it.each([null, undefined])(
    "shows and opens a cell without a value as empty: %s",
    async (nothing) => {
      const user = userEvent.setup();
      const { id, ...values } = tasks[0] as Task;
      const bare = Object.fromEntries(Object.keys(values).map((column) => [column, nothing]));
      render(<Sheet start={[{ id, ...bare } as unknown as Task]} />);
      expect(screen.getByRole("checkbox")).toBeValid();
      for (const column of ["name", "state", "due", "note", "tags", "site"] as const) {
        expect(text(0, column), column).toBe("");
        expect(cell(0, column), column).not.toHaveAttribute("aria-invalid");
        goTo(0, column);
        await user.keyboard("{F2}");
        expect(field(), column).toHaveValue("");
        expect(field(), column).toBeValid();
        await user.keyboard("{Enter}");
      }
      expect(asked).not.toHaveBeenCalled();
    },
  );

  it("keeps what was written or chosen when somebody clicks elsewhere", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(2, "note");
    await user.keyboard("Long ones");
    await user.click(cell(0, "due"));
    expect(wanted()).toEqual(["c note Long ones"]);
    goTo(2, "state");
    await user.keyboard("{F2}");
    await user.selectOptions(field(), "Waiting");
    await user.click(cell(0, "due"));
    expect(wanted()).toEqual(["c state waiting"]);
  });

  it("renders on a server, and has no axe violations", async () => {
    const buttons = () => (
      <>
        <DataGridRowButtons rows={made} />
        <DataGridNextError />
      </>
    );
    const options = { onInsert: () => {}, onDelete: () => {} };
    expect(renderToString(<Sheet rowOptions={options}>{buttons}</Sheet>)).toContain("Paint");
    render(<Sheet rowOptions={options}>{buttons}</Sheet>);
    await expectNoA11yViolations(document.body);
  });

  it("chooses by the first letter, and keeps a value that nobody can choose", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    expect(text(0, "state")).toBe("Open");
    expect(text(1, "state")).toContain("late");
    expect(cell(1, "state")).toHaveAttribute("aria-invalid", "true");
    expect(cell(1, "state")).toHaveAccessibleDescription("This is not one of the choices");
    goTo(0, "state");
    await user.keyboard("w");
    expect(field()).toHaveFocus();
    expect(field()).toHaveAccessibleName("State, Paint the door");
    expect(field()).toHaveDisplayValue("Waiting");
    await user.keyboard("{Enter}");
    expect(wanted()).toEqual(["a state waiting"]);
    expect(cell(1, "state")).toHaveFocus();
    asked.mockClear();
    await user.keyboard("{F2}");
    expect(field()).toHaveDisplayValue("late");
    await user.keyboard("{Enter}");
    expect(asked).not.toHaveBeenCalled();
  });

  it("chooses by the first letters, until the hands rest", async () => {
    const user = userEvent.setup();
    const cols = columns.map((column) =>
      column.id === "state"
        ? {
            ...column,
            filter: {
              kind: "choice" as const,
              options: ["Open", "Overdue", "Oval", "Void"].map((label) => ({
                value: label,
                label,
              })),
            },
          }
        : column,
    );
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    render(<Sheet cols={cols} />);
    goTo(0, "state");
    await user.keyboard("o");
    expect(field()).toHaveDisplayValue("Open");
    now.mockReturnValue(900);
    await user.keyboard("v");
    expect(field()).toHaveDisplayValue("Overdue");
    await user.keyboard("a");
    expect(field()).toHaveDisplayValue("Oval");
    await user.keyboard("{Escape}ov");
    // No choice begins with it: what is chosen stays.
    await user.keyboard("x");
    expect(field()).toHaveDisplayValue("Overdue");
    await user.keyboard("{Escape}o");
    now.mockReturnValue(2000);
    // The browser's own search takes it from here, which knows of no letter before.
    expect(fireEvent.keyDown(field(), { key: "v" })).toBe(true);
    expect(field()).toHaveDisplayValue("Open");
    now.mockRestore();
  });

  it.each([
    ["state", "late"],
    ["note", "Theirs"],
    ["due", "2027-01-01"],
    ["tags", ["theirs"]],
  ] as const)(
    "asks for nothing when somebody only looked at %s and it changed meanwhile",
    async (column, theirs) => {
      const user = userEvent.setup();
      render(<Sheet />);
      goTo(0, column);
      await user.keyboard("{F2}");
      act(() => put(([first, ...others]) => [{ ...(first as Task), [column]: theirs }, ...others]));
      await user.keyboard("{Enter}");
      expect(field()).toBeNull();
      expect(asked).not.toHaveBeenCalled();
    },
  );

  it("empties each kind of cell to what its editor calls nothing, and an empty one to nothing else", async () => {
    const user = userEvent.setup();
    render(<Sheet start={[{ ...(tasks[0] as Task), done: true }]} />);
    goTo(0, "name");
    await user.keyboard("{Shift>}{End}{/Shift}{Delete}");
    expect(asked.mock.lastCall?.[0].map(({ column, value }) => [column, value])).toEqual([
      ["name", ""],
      ["state", null],
      ["done", false],
      ["due", null],
      ["note", ""],
      ["tags", []],
      ["site", ""],
    ]);
    asked.mockClear();
    await user.keyboard("{Delete}");
    expect(asked).not.toHaveBeenCalled();
  });

  it("asks for nothing when somebody looks at a value that the row doesn't have", async () => {
    const user = userEvent.setup();
    render(<Sheet start={[{ id: "a" } as Task]} />);
    for (const { id } of columns.filter(({ edit }) => edit !== "checkbox")) {
      goTo(0, id as keyof Task);
      await user.keyboard("{F2}{Enter}{Delete}");
    }
    expect(field()).toBeNull();
    expect(asked).not.toHaveBeenCalled();
  });

  it("ticks with Space in one press, and draws that cell alone", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, "done");
    const box = screen.getByRole("checkbox", { name: "Done, Paint the door" });
    expect(box).toHaveFocus();
    draws.cells = 0;
    await user.keyboard(" ");
    expect(wanted()).toEqual(["a done true"]);
    expect(box).toBeChecked();
    expect(box).toHaveFocus();
    expect(draws.cells).toBe(1);
    await user.click(screen.getByRole("checkbox", { name: "Done, Call the plumber" }));
    expect(wanted()).toEqual(["b done false"]);
  });

  it("says what a tick should have been, and shows words where it can't be changed", () => {
    render(<Sheet start={[task("a", "One", { done: "perhaps" })]} />);
    expect(cell(0, "done")).toHaveAccessibleDescription("This is neither yes nor no");
    act(() => put(() => [task("a", "One", { done: true })]));
    expect(cell(0, "done")).not.toHaveAttribute("aria-invalid");
  });

  it("reads a day as people write it, and keeps and marks what is none", async () => {
    const user = userEvent.setup();
    render(<Sheet locale="de-DE" />);
    expect(text(0, "due")).toBe("24.12.2026");
    goTo(0, "due");
    await user.keyboard("{F2}");
    expect(field()).toHaveValue("24.12.2026");
    await user.keyboard("{Enter}");
    expect(asked).not.toHaveBeenCalled();
    await user.keyboard("3.2.2027{Enter}");
    expect(wanted()).toEqual(["b due 2027-02-03"]);
    await user.keyboard("31.4.2027{Enter}");
    expect(wanted()).toEqual(["c due 31.4.2027"]);
    expect(text(2, "due")).toContain("31.4.2027");
    expect(cell(2, "due")).toHaveAccessibleDescription("This is not a date");
    await user.keyboard("{F2}{Control>}a{/Control}{Backspace}{Enter}");
    expect(wanted()).toEqual(["c due null"]);
  });

  it("writes several lines, and draws no cell for a letter", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, "note");
    await user.keyboard("{Enter}");
    draws.cells = 0;
    await user.keyboard("{Shift>}{Enter}{/Shift}one{Alt>}{Enter}{/Alt}two");
    expect(field()).toHaveValue("Two coats\none\ntwo");
    expect(draws.cells).toBe(0);
    expect(asked).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(wanted()).toEqual(["a note Two coats\none\ntwo"]);
    expect(cell(1, "note")).toHaveFocus();
    await user.keyboard("x{Escape}");
    expect(asked).toHaveBeenCalledTimes(1);
    expect(cell(1, "note")).toHaveFocus();
    await user.keyboard("x{Alt>}{Enter}{/Alt}{Enter}");
    expect(wanted()).toEqual(["b note x\n"]);
  });

  it("makes a list of words, each once, and asks for nothing when none has changed", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    expect(cell(0, "tags").querySelectorAll("bdi")).toHaveLength(2);
    act(() => put((rows) => rows.map((row) => ({ ...row, tags: ["Bath, tiles"] }))));
    expect(cell(0, "tags").querySelectorAll("bdi")).toHaveLength(1);
    act(() => put(() => tasks));
    goTo(0, "tags");
    await user.keyboard("{F2}");
    expect(field()).toHaveValue("home, outside");
    await user.keyboard(" ,home{Enter}");
    expect(asked).not.toHaveBeenCalled();
    goTo(0, "tags");
    await user.keyboard("{F2}, big{Enter}");
    expect(asked.mock.lastCall?.[0][0]?.value).toEqual(["home", "outside", "big"]);
  });

  it("links to an address, but never to a script, and F2 changes it", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    const link = screen.getByRole("link", { name: "https://paint.example" });
    expect(link).toHaveAttribute("rel", "noreferrer");
    expect(cell(1, "site").querySelector("a")).toBeNull();
    expect(cell(1, "site")).toHaveAccessibleDescription("This is not a link");
    goTo(0, "site");
    expect(link).toHaveFocus();
    await user.keyboard("{F2}");
    expect(field()).toHaveValue("https://paint.example");
    await user.keyboard("/red{Enter}");
    expect(wanted()).toEqual(["a site https://paint.example/red"]);
  });

  it("writes and reads each kind as a text for other programs", () => {
    render(<Sheet />);
    const { write, parse } = grid.current as DataGridHandle<Task>;
    const [first] = rowsNow as [Task];
    const texts = columns.map((column) => write(first, column));
    expect(texts).toEqual([
      "Paint the door",
      "Open",
      "FALSE",
      "12/24/2026",
      "Two coats",
      "home, outside",
      "https://paint.example",
    ]);
    expect(columns.map((column, place) => parse(texts[place] ?? "", column))).toEqual(
      columns.map(({ id }) => first[id as keyof Task]),
    );
    const done = columns[at.done] as DataColumn<Task>;
    const read = (words: string[]) => words.map((word) => parse(word, done));
    expect(read([" TRUE", "Yes", "1", "x"])).toEqual([true, true, true, true]);
    expect(read(["False", "NO", "0", ""])).toEqual([false, false, false, false]);
    expect(read(["maybe"])).toEqual(["maybe"]);
    const state = columns[at.state] as DataColumn<Task>;
    expect(["READY", "waiting", "gone", ""].map((word) => parse(word, state))).toEqual([
      "ready",
      "waiting",
      "gone",
      null,
    ]);
    expect(write({ ...first, done: "maybe" }, done)).toBe("maybe");
  });

  it("takes an editor of the app's own, which says what a cell shows, holds and reads", async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const discount: DataColumn<Task> = {
      id: "note",
      header: "Discount",
      edit: PercentEditor,
    };
    const start = [0.07, null, "a lot"].map((note, place) => ({ ...tasks[place], note }));
    render(<Sheet cols={[discount]} start={start as unknown as Task[]} />);
    const first = (row: number) => document.querySelector(`[data-grid-cell="${row}:0"]`);
    expect([0, 1].map((row) => first(row)?.textContent)).toEqual(["7 %", ""]);
    expect(first(2)).toHaveTextContent(/^a lot/);
    expect(first(2)).toHaveAccessibleDescription("This is not a number");
    act(() => (first(0) as HTMLElement).focus());
    await user.keyboard("{F2}");
    expect(field()).toHaveValue("7");
    await user.keyboard(".5{Enter}");
    expect(asked.mock.lastCall?.[0][0]?.value).toBe(0.075);
    expect(first(0)).toHaveTextContent("7.5 %");
    const { parse } = grid.current as DataGridHandle<Task>;
    expect(["12 %", "", "some"].map((word) => parse(word, discount))).toEqual([0.12, null, "some"]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("shows the value of a column of choices that names none", () => {
    render(<Sheet cols={[{ id: "state", header: "State", edit: "select" }]} />);
    expect(document.querySelector("tbody [data-column=state]")).toHaveTextContent("open");
  });
});

describe("useGridHistory", () => {
  it("takes a deed back and forward again, whatever the order is by then, and goes there", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    expect([history.canUndo, history.canRedo]).toEqual([false, false]);
    goTo(0, "name");
    await user.keyboard("Zinc roof{Enter}");
    expect([history.canUndo, history.canRedo]).toEqual([true, false]);
    act(() => table.setSort([{ column: "name", direction: "ascending" }]));
    expect(names()).toEqual(["Buy screws", "Call the plumber", "Zinc roof"]);
    goTo(0, "due");
    await user.keyboard("{Control>}z{/Control}");
    expect(names()).toEqual(["Buy screws", "Call the plumber", "Paint the door"]);
    expect(cell(2, "name")).toHaveFocus();
    await waitFor(() => expect(said()).toMatch(/Undone, 1 cell$/));
    expect([history.canUndo, history.canRedo]).toEqual([false, true]);
    await user.keyboard("{Control>}y{/Control}");
    expect(text(2, "name")).toBe("Zinc roof");
    await waitFor(() => expect(said()).toMatch(/Redone, 1 cell$/));
    expect([history.canUndo, history.canRedo]).toEqual([true, false]);
    await user.keyboard("{Meta>}z{/Meta}");
    expect(text(2, "name")).toBe("Paint the door");
    await user.keyboard("{Meta>}{Shift>}z{/Shift}{/Meta}");
    expect(text(2, "name")).toBe("Zinc roof");
    await user.keyboard("{Control>}y{/Control}");
    await waitFor(() => expect(said()).toMatch(/Nothing to redo$/));
    // On a keyboard with other letters the place of the key counts.
    const press = { key: "я", code: "KeyZ", ctrlKey: true };
    expect(fireEvent.keyDown(cell(2, "name"), { ...press, altKey: true })).toBe(true);
    expect(text(2, "name")).toBe("Zinc roof");
    expect(fireEvent.keyDown(cell(2, "name"), press)).toBe(false);
    expect(text(2, "name")).toBe("Paint the door");
    act(() => history.redo());
    expect(text(2, "name")).toBe("Zinc roof");
    await user.keyboard("{Control>}zz{/Control}");
    await waitFor(() => expect(said()).toMatch(/Nothing to undo$/));
  });

  it("takes many cells back in one go, but leaves what somebody else has changed since", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    act(() =>
      grid.current?.select({ from: { id: "a", column: "name" }, to: { id: "c", column: "name" } }),
    );
    goTo(2, "name");
    act(() =>
      grid.current?.select({ from: { id: "a", column: "name" }, to: { id: "c", column: "name" } }),
    );
    await user.keyboard("{Delete}");
    expect(names()).toEqual(["", "", ""]);
    act(() =>
      put((rows) => rows.map((row) => (row.id === "b" ? { ...row, name: "Theirs" } : row))),
    );
    asked.mockClear();
    await user.keyboard("{Control>}z{/Control}");
    expect(asked).toHaveBeenCalledTimes(1);
    expect(names()).toEqual(["Paint the door", "Theirs", "Buy screws"]);
    await waitFor(() => expect(said()).toBe("Undone, 2 cells. 1 changed since"));
    await user.keyboard("{Control>}y{/Control}");
    expect(names()).toEqual(["", "Theirs", ""]);
  });

  it("passes over a step that would do nothing, and forgets the way forward after a new deed", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, "name");
    await user.keyboard("One{Enter}Two{Enter}");
    act(() => put((rows) => rows.filter(({ id }) => id !== "b")));
    await user.keyboard("{Control>}z{/Control}");
    expect(names()).toEqual(["Paint the door", "Buy screws"]);
    expect(history.canRedo).toBe(true);
    goTo(1, "name");
    await user.keyboard("Three{Enter}");
    expect([history.canUndo, history.canRedo]).toEqual([true, false]);
    act(() => history.clear());
    expect(history.canUndo).toBe(false);
  });

  it("keeps no more steps than it may", async () => {
    const user = userEvent.setup();
    render(<Sheet limit={2} />);
    goTo(0, "name");
    await user.keyboard("One{Enter}Two{Enter}Three{Enter}");
    await user.keyboard("{Control>}zzz{/Control}");
    expect(names()).toEqual(["One", "Call the plumber", "Buy screws"]);
  });

  it("takes back what a server has made of a value, but not what it hasn't got to yet", async () => {
    const user = userEvent.setup();
    const set = (id: string, name: string) =>
      put((rows) => rows.map((row) => (row.id === id ? { ...row, name } : row)));
    const { rerender } = render(<Sheet onCellsChange={async () => set("a", "Trimmed")} />);
    goTo(0, "name");
    await user.keyboard("trimmed {Enter}");
    await waitFor(() => expect(names()[0]).toBe("Trimmed"));
    await user.keyboard("{Control>}z{/Control}");
    // Not the step before it, and no word of somebody else.
    await waitFor(() => expect(said()).toMatch(/Undone, 1 cell$/));
    expect(history.canRedo).toBe(true);

    // The app answers later, without a promise.
    rerender(<Sheet onCellsChange={() => {}} />);
    goTo(1, "name");
    await user.keyboard("Late{Enter}");
    await act(() => new Promise((done) => setTimeout(done, 5)));
    act(() => set("b", "Late"));
    rerender(<Sheet />);
    await user.keyboard("{Control>}z{/Control}");
    expect(names()[1]).toBe("Call the plumber");
  });

  it("goes back and forward also where the app has made something else of the old value", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Sheet start={[task("a", "Old ")]} />);
    /** Takes off the ends, as many a server does. */
    const trim = (changes: GridChange[]) => {
      const clean = changes.map((each) => ({ ...each, value: String(each.value).trim() }));
      put((rows) => applyGridChanges(rows, clean, getRowId));
    };
    const rest = () => act(() => new Promise((done) => setTimeout(done, 5)));
    rerender(<Sheet onCellsChange={trim} />);
    goTo(0, "name");
    await user.keyboard("New {Enter}");
    for (const [key, name] of [
      ["z", "Old"],
      ["y", "New"],
      ["z", "Old"],
      ["y", "New"],
    ]) {
      await rest();
      await user.keyboard(`{Control>}${key}{/Control}`);
      expect(names()).toEqual([name]);
    }
  });

  it("leaves a value of a later step to that one", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    const answers: (() => void)[] = [];
    asked.mockImplementation(() => new Promise((done) => answers.push(() => done(null))));
    goTo(0, "name");
    await user.keyboard("One{Enter}{ArrowUp}Two{Enter}");
    for (const answer of answers.splice(0)) await act(async () => answer());
    await waitFor(() => expect(names()[0]).toBe("Two"));
    asked.mockReset();
    await user.keyboard("{Control>}z{/Control}");
    expect(names()[0]).toBe("One");
    expect([history.canUndo, history.canRedo]).toEqual([true, true]);
    await user.keyboard("{Control>}z{/Control}");
    expect(names()[0]).toBe("Paint the door");
  });

  it("forgets a deed that was refused, and can try a refused step again", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    const refuse = () => Promise.reject(new Error("No."));
    goTo(0, "name");
    asked.mockImplementationOnce(refuse);
    await user.keyboard("One{Enter}");
    await waitFor(() => expect(history.canUndo).toBe(false));
    await user.keyboard("Two{Enter}");
    asked.mockImplementationOnce(refuse);
    await user.keyboard("{Control>}z{/Control}");
    await waitFor(() => expect([history.canUndo, history.canRedo]).toEqual([true, false]));
    expect(names()[1]).toBe("Two");
    await user.keyboard("{Control>}z{/Control}");
    expect(names()[1]).toBe("Call the plumber");
  });

  it("leaves the keys to a field, and the focus to a button", async () => {
    const user = userEvent.setup();
    render(
      <Sheet>
        {() => (
          <button type="button" onClick={history.undo}>
            Undo
          </button>
        )}
      </Sheet>,
    );
    goTo(0, "name");
    await user.keyboard("One{Enter}x{Control>}z{/Control}");
    expect(field()).toHaveFocus();
    expect(names()[0]).toBe("One");
    await user.keyboard("{Escape}");
    const button = screen.getByRole("button", { name: "Undo" });
    await user.click(button);
    expect(names()[0]).toBe("Paint the door");
    expect(button).toHaveFocus();
  });
});

describe("useGridRows", () => {
  const insertAt = (rows: Task[], after: string | null) =>
    put((last) => {
      const place = last.findIndex(({ id }) => id === after) + 1;
      return [...last.slice(0, place), ...rows, ...last.slice(place)];
    });

  it("adds a row below the marked one, and goes to its first cell that can be changed", async () => {
    const user = userEvent.setup();
    const onInsert = vi.fn(insertAt);
    render(
      <Sheet
        rowOptions={{ onInsert }}
        editable={(row, { id }) => row.id !== "new" || id !== "name"}
      >
        {() => <DataGridRowButtons rows={made} />}
      </Sheet>,
    );
    goTo(0, "name");
    await user.click(screen.getByRole("button", { name: "New row" }));
    expect(onInsert.mock.lastCall?.[1]).toBe("a");
    expect(names()).toEqual(["Paint the door", "", "Call the plumber", "Buy screws"]);
    expect(cell(1, "state")).toHaveFocus();
    await waitFor(() => expect(said()).toBe("1 row added"));
    expect(screen.queryByRole("button", { name: /Copy|Delete/ })).toBeNull();
    act(() => put((rows) => rows.filter(({ id }) => id !== "new")));
    goTo(2, "due");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onInsert.mock.lastCall?.[1]).toBe("c");
    expect(cell(3, "state")).toHaveFocus();
  });

  it("makes one row of two presses while the first is on its way", async () => {
    const user = userEvent.setup();
    let end = () => {};
    const onInsert = vi.fn(
      (rows: Task[], after: string | null) =>
        new Promise<void>((done) => {
          end = () => {
            insertAt(rows, after);
            done();
          };
        }),
    );
    render(<Sheet rowOptions={{ onInsert }}>{() => <DataGridRowButtons rows={made} />}</Sheet>);
    goTo(0, "name");
    const button = screen.getByRole("button", { name: "New row" });
    await user.dblClick(button);
    // Nor by a key or a button of the app's own.
    act(() => made.insert());
    expect(onInsert).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("aria-busy", "true");
    await act(async () => end());
    expect(names()).toHaveLength(4);
    expect(cell(1, "name")).toHaveFocus();
    expect(button).not.toHaveAttribute("aria-busy");
  });

  it("doesn't call somebody back who has gone on meanwhile", async () => {
    const user = userEvent.setup();
    let end = () => {};
    const onInsert = (rows: Task[], after: string | null) =>
      new Promise<void>((done) => {
        end = () => {
          insertAt(rows, after);
          done();
        };
      });
    render(<Sheet rowOptions={{ onInsert }} />);
    goTo(0, "name");
    await user.keyboard("{Control>}{Enter}{/Control}{ArrowRight}{F2}");
    await act(async () => end());
    expect(names()).toHaveLength(4);
    expect(field()).toHaveFocus();
  });

  it("copies and deletes the marked rows, says how many, and keeps the focus in the grid", async () => {
    const user = userEvent.setup();
    const onDuplicate = vi.fn();
    const onDelete = (ids: string[]) => put((rows) => rows.filter(({ id }) => !ids.includes(id)));
    render(
      <Sheet rowOptions={{ onDuplicate, onDelete }}>
        {() => <DataGridRowButtons rows={made} locale="en-US" />}
      </Sheet>,
    );
    goTo(0, "name");
    expect(screen.getByRole("button", { name: "Delete row" })).toBeVisible();
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    await user.click(screen.getByRole("button", { name: "Copy 2 rows" }));
    expect(onDuplicate).toHaveBeenCalledWith(["a", "b"]);
    goTo(1, "name");
    act(() => made.remove());
    expect(names()).toEqual(["Buy screws"]);
    await waitFor(() => expect(said()).toBe("2 rows deleted"));
    expect(cell(0, "name")).toHaveFocus();
    const button = screen.getByRole("button", { name: "Delete row" });
    await user.click(button);
    expect(names()).toEqual([]);
    // Nothing is left to delete, and the focus doesn't fall to the page.
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveFocus();
  });

  it("says why it didn't work, until the next time", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn((): undefined | Promise<unknown> => undefined);
    onDelete.mockImplementationOnce(() => Promise.reject(new Error("The list is closed.")));
    render(<Sheet rowOptions={{ onDelete }}>{() => <DataGridRowButtons rows={made} />}</Sheet>);
    await user.click(screen.getByRole("button", { name: "Delete row" }));
    expect(
      await screen.findByText("That didn't work. The list is closed.", {
        selector: "[data-slot=data-grid-row-error]",
      }),
    ).toBeVisible();
    await waitFor(() => expect(said()).toBe("That didn't work. The list is closed."));
    await user.click(screen.getByRole("button", { name: "Delete row" }));
    expect(document.querySelector("[data-slot=data-grid-row-error]")).toBeNull();
  });
});

describe("DataGridNextError", () => {
  it("goes from mistake to mistake and round again, and says when there is none", async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLElement>();
    render(<Sheet>{() => <DataGridNextError ref={ref} className="opacity-50" />}</Sheet>);
    const button = screen.getByRole("button", { name: "Go to next error" });
    expect(ref.current).toBe(button);
    expect(button).toHaveClass("opacity-50");
    goTo(0, "name");
    await user.click(button);
    expect(cell(1, "state")).toHaveFocus();
    await user.click(button);
    expect(cell(1, "site")).toHaveFocus();
    await user.click(button);
    expect(cell(1, "state")).toHaveFocus();
    act(() => put((rows) => rows.filter(({ id }) => id !== "b")));
    await user.click(button);
    expect(button).toHaveTextContent("No errors");
    await waitFor(() => expect(said()).toBe("No errors"));
    act(() => put((rows) => [...rows, task("d", "Late", { state: "late" })]));
    expect(button).toHaveTextContent("Go to next error");
    await user.click(button);
    expect(cell(2, "state")).toHaveFocus();
  });

  it("goes to a cell that wasn't saved, too", async () => {
    const user = userEvent.setup();
    render(<Sheet start={tasks.slice(2)}>{() => <DataGridNextError />}</Sheet>);
    asked.mockImplementationOnce(() => Promise.reject(new Error("No.")));
    goTo(0, "note");
    await user.keyboard("x{Enter}");
    await waitFor(() => expect(cell(0, "note")).toHaveAttribute("aria-invalid", "true"));
    goTo(0, "name");
    await user.click(screen.getByRole("button", { name: "Go to next error" }));
    expect(cell(0, "note")).toHaveFocus();
  });
});

describe("a feature that is made anew by each draw", () => {
  it("draws no cell when only the way back changes", async () => {
    const user = userEvent.setup();
    render(<Sheet />);
    goTo(0, "name");
    await user.keyboard("One{Enter}");
    draws.cells = 0;
    act(() => history.clear());
    expect(history.canUndo).toBe(false);
    expect(draws.cells).toBe(0);
    fireEvent.keyDown(cell(1, "name"), { key: "z", ctrlKey: true });
    expect(names()[0]).toBe("One");
  });
});
