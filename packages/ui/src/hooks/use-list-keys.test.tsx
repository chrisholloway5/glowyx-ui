import { act, fireEvent, render, screen } from "@testing-library/react";
import { memo, type ReactNode, StrictMode, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type UseListKeysOptions, type UseListKeysRowProps, useListKeys } from "./use-list-keys.js";

const open = vi.fn();
const archive = vi.fn();
const draws = vi.fn();
let keys: ReturnType<typeof useListKeys>;
let setIds: (ids: string[]) => void;

beforeEach(() => {
  for (const mock of [open, archive, draws]) mock.mockReset();
});

const five = ["a", "b", "c", "d", "e"];
type Options = Partial<UseListKeysOptions> & {
  start?: string[];
  plain?: boolean;
  /** Not drawn at all. */
  hidden?: boolean;
  /** Only these rows are drawn. */
  drawn?: string[];
  /** The row that has the first cell only. */
  short?: string;
  /** A row that draws by itself. */
  extra?: ReactNode;
};

const Row = memo(function Row(
  props: UseListKeysRowProps & { plain?: boolean | undefined; short?: boolean | undefined },
) {
  const { plain, short, ...row } = props;
  const id = row["data-list-row"];
  draws(id);
  const column = row["data-current"];
  const cell = (name: string) => ({
    role: "gridcell",
    "data-list-cell": name,
    tabIndex: column === name ? 0 : -1,
  });
  if (plain) {
    return (
      <tr {...row}>
        <td {...keys.cellProps(id, "all")}>{id}</td>
      </tr>
    );
  }
  return (
    <tr {...row}>
      <td {...cell("pick")}>
        <input type="checkbox" aria-label={`Pick ${id}`} />
      </td>
      {!short && <td {...cell("subject")}>Mail {id}</td>}
      {!short && (
        <td {...cell("tools")}>
          <input aria-label={`Note ${id}`} />
          <button type="button">More {id}</button>
        </td>
      )}
    </tr>
  );
});

function Mail({ start = five, plain, hidden, drawn, short, extra, ...options }: Options) {
  const [ids, set] = useState(start);
  setIds = set;
  const heading = useRef<HTMLHeadingElement>(null);
  keys = useListKeys({
    ids: [...ids],
    columns: plain ? undefined : ["pick", "subject", "tools"],
    label: "Inbox",
    onOpen: open,
    actions: [
      { key: "e", label: "Archive", run: archive },
      { key: "j", label: "Again", run: archive, repeat: true },
    ],
    emptyFocus: heading,
    ...options,
  });
  return (
    <>
      <h2 ref={heading}>Inbox</h2>
      <button type="button">Outside</button>
      {ids.length > 0 && !hidden && (
        <table {...keys.listProps}>
          <tbody>
            {(drawn ?? ids).map((id) => (
              <Row key={id} plain={plain} short={id === short} {...keys.rowProps(id)} />
            ))}
            {extra}
          </tbody>
        </table>
      )}
    </>
  );
}

/** A link alone in one cell, and a field alone in the other. */
function Small(options: Partial<UseListKeysOptions>) {
  const ids = ["a", "b"];
  keys = useListKeys({ ids, columns: ["link", "field"], label: "Small", onOpen: open, ...options });
  return (
    <table {...keys.listProps}>
      <tbody>
        {ids.map((id) => (
          <tr key={id} {...keys.rowProps(id)}>
            <td {...keys.cellProps(id, "link")}>
              <a href="#mail">Read {id}</a>
            </td>
            <td {...keys.cellProps(id, "field")}>
              <input aria-label={`Field ${id}`} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

let choose: (ids: string[]) => void;
/** Its owner holds the choice. */
function Chosen() {
  const [selected, set] = useState<string[]>([]);
  choose = set;
  return <Mail selected={selected} onSelectedChange={set} />;
}

let show: (on: boolean) => void;
/** A row that comes and goes by itself. */
function Alone({ id, begin }: { id: string; begin: boolean }) {
  const [on, set] = useState(begin);
  show = set;
  return on ? <Row {...keys.rowProps(id)} /> : null;
}

/** Each row has something that it has opened elsewhere on the page. */
function Opened() {
  const [ids, set] = useState(["a", "b", "c"]);
  setIds = set;
  keys = useListKeys({ ids, label: "Small" });
  return (
    <div {...keys.listProps}>
      {ids.map((id) => (
        <div key={id} {...keys.rowProps(id)}>
          {createPortal(<button type="button">Remove {id}</button>, document.body)}
        </div>
      ))}
    </div>
  );
}

/** A button that sorts stands in the list, above the rows. */
function Sorted({ heading }: { heading?: boolean }) {
  const [ids, set] = useState(["a", "b"]);
  setIds = set;
  const title = useRef<HTMLHeadingElement>(null);
  keys = useListKeys({ ids, label: "Small", emptyFocus: heading ? title : undefined });
  return (
    <>
      <h2 ref={title}>Small</h2>
      <div {...keys.listProps}>
        <button type="button">Sort</button>
        {ids.map((id) => (
          <div key={id} {...keys.rowProps(id)} />
        ))}
      </div>
    </>
  );
}

const draw = (ui: ReactNode = <Mail />) => render(ui, { wrapper: StrictMode });
const at = () => document.activeElement as HTMLElement;
/** Where the focus is, as "row column". */
const place = () => {
  const row = at().closest("[data-list-row]")?.getAttribute("data-list-row");
  const cell = at().closest("[data-list-cell]")?.getAttribute("data-list-cell");
  return `${row} ${cell}`;
};
const go = (id: string, name = "subject") =>
  act(() => {
    const cell = document.querySelector<HTMLElement>(
      `[data-list-row="${id}"] [data-list-cell="${name}"]`,
    ) as HTMLElement;
    (cell.querySelector<HTMLElement>("input[type=checkbox]") ?? cell).focus();
  });
const press = (key: string, init: object = {}) => {
  let free = true;
  act(() => {
    free = fireEvent.keyDown(at(), { key, ...init });
  });
  return free;
};
const chosen = () => keys.selected.join("");
/** How many elements Tab stops at within the list. */
const stops = () =>
  [...document.querySelectorAll<HTMLElement>("table [tabindex], table input, table button")].filter(
    (each) => each.getAttribute("tabindex") !== "-1",
  ).length;

describe("useListKeys", () => {
  it.each([
    ["ArrowDown", {}, "d subject"],
    ["ArrowUp", {}, "b subject"],
    ["ArrowLeft", {}, "c pick"],
    ["ArrowRight", {}, "c tools"],
    ["Home", {}, "c pick"],
    ["End", {}, "c tools"],
    ["Home", { ctrlKey: true }, "a subject"],
    ["End", { metaKey: true }, "e subject"],
    ["PageUp", {}, "a subject"],
    ["PageDown", {}, "e subject"],
  ])("moves by %s %o", (key, init, expected) => {
    draw();
    go("c");
    expect(press(key, init)).toBe(false);
    expect(place()).toBe(expected);
    expect(stops()).toBe(1);
  });

  it("goes by ten with the Page keys", () => {
    draw(<Mail start={Array.from({ length: 25 }, (_, i) => `m${i}`)} />);
    go("m2");
    press("PageDown");
    expect(place()).toBe("m12 subject");
  });

  it("turns Left and Right from right to left", () => {
    draw();
    go("c");
    at().closest("tr")?.style.setProperty("direction", "rtl");
    press("ArrowLeft");
    expect(place()).toBe("c tools");
  });

  it("is one Tab stop, and puts the focus into the only control of a cell", () => {
    draw();
    expect(stops()).toBe(1);
    go("b");
    press("ArrowLeft");
    expect(at()).toBe(screen.getByRole("checkbox", { name: "Pick b" }));
    press("ArrowDown");
    expect(at()).toBe(screen.getByRole("checkbox", { name: "Pick c" }));
    expect(stops()).toBe(1);
  });

  it("goes into a cell with several controls by F2 and back by Escape", () => {
    draw();
    go("a", "tools");
    press("F2");
    const note = screen.getByRole("textbox", { name: "Note a" });
    expect(at()).toBe(note);
    // In a field the keys and the letters are the field's.
    expect(press("ArrowDown")).toBe(true);
    press("e");
    expect(at()).toBe(note);
    expect(archive).not.toHaveBeenCalled();
    // Taken, or a dialog round the list would close.
    expect(press("Escape")).toBe(false);
    expect(place()).toBe("a tools");
    expect(at().tagName).toBe("TD");
  });

  it("moves whole rows without columns", () => {
    draw(<Mail plain />);
    act(() => document.querySelector<HTMLElement>('[data-list-row="b"]')?.focus());
    press("ArrowDown");
    expect(at().tagName).toBe("TR");
    expect(at().getAttribute("data-list-row")).toBe("c");
    press("End");
    expect(at().getAttribute("data-list-row")).toBe("e");
    press("Home");
    expect(at().getAttribute("data-list-row")).toBe("a");
    expect(at().tabIndex).toBe(0);
  });

  it("opens with Enter", () => {
    draw();
    go("b");
    expect(press("Enter")).toBe(false);
    press("Enter", { repeat: true });
    expect(open.mock.calls).toEqual([["b"]]);
  });

  it("chooses with Shift+Space and extends from that row", () => {
    draw();
    go("b");
    press(" ", { shiftKey: true });
    expect(chosen()).toBe("b");
    press("ArrowDown", { shiftKey: true });
    press("ArrowDown", { shiftKey: true });
    expect(chosen()).toBe("bcd");
    press("ArrowUp", { shiftKey: true });
    expect(chosen()).toBe("bc");
    // A plain move leaves the choice and the row it began at.
    press("ArrowDown");
    press("ArrowDown");
    press("ArrowDown", { shiftKey: true });
    expect(chosen()).toBe("bcde");
    press(" ", { shiftKey: true });
    expect(chosen()).toBe("bcd");
  });

  it("extends over the order that the rows have after a sort", () => {
    draw();
    go("b");
    press(" ", { shiftKey: true });
    act(() => setIds(["e", "b", "d", "a", "c"]));
    expect(place()).toBe("b subject");
    press("ArrowDown", { shiftKey: true });
    press("ArrowDown", { shiftKey: true });
    expect(chosen()).toBe("bda");
  });

  it("chooses all with Ctrl+A and clears with Escape, which else goes on", () => {
    const change = vi.fn();
    draw(<Mail onSelectedChange={change} />);
    go("b");
    expect(press("Escape")).toBe(true);
    press("a", { ctrlKey: true });
    expect(chosen()).toBe("abcde");
    expect(press("Escape")).toBe(false);
    expect(chosen()).toBe("");
    expect(change.mock.calls).toEqual([[five], [[]]]);
  });

  it("gives an action the chosen rows, or the current one", () => {
    draw();
    go("b");
    press("e");
    expect(archive).toHaveBeenLastCalledWith(["b"]);
    press("a", { ctrlKey: true });
    press("e");
    expect(archive).toHaveBeenLastCalledWith(five);
    press("Escape");
    press(" ", { shiftKey: true });
    press("ArrowDown");
    press("e");
    expect(archive).toHaveBeenLastCalledWith(["c"]);
  });

  it("leaves letters alone with modifiers, on repeats, when composing and under a dialog", () => {
    draw();
    go("b");
    press("e", { ctrlKey: true });
    press("e", { altKey: true });
    press("e", { repeat: true });
    press("e", { isComposing: true, keyCode: 229 });
    expect(archive).not.toHaveBeenCalled();
    press("j", { repeat: true });
    expect(archive).toHaveBeenCalledTimes(1);
    const dialog = document.body.appendChild(document.createElement("div"));
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    press("e");
    expect(archive).toHaveBeenCalledTimes(1);
    dialog.remove();
  });

  it("hears letters on the whole page only when asked, and never with false", () => {
    const view = draw();
    go("b");
    act(() => screen.getByRole("button", { name: "Outside" }).focus());
    press("e");
    expect(archive).not.toHaveBeenCalled();
    view.rerender(<Mail letters="page" />);
    press("e");
    expect(archive).toHaveBeenLastCalledWith(["b"]);
    view.rerender(<Mail letters={false} />);
    go("b");
    press("e");
    expect(archive).toHaveBeenCalledTimes(1);
    expect(keys.help.some((line) => line.keys === "e")).toBe(false);
  });

  it.each([
    ["the first", "a", "b subject"],
    ["one in the middle", "c", "d subject"],
    ["the last", "e", "d subject"],
  ])("goes on when %s row is taken away", (_, gone, expected) => {
    draw();
    go(gone);
    act(() => setIds(five.filter((id) => id !== gone)));
    expect(place()).toBe(expected);
    expect(stops()).toBe(1);
  });

  it("hands the focus to the heading when all rows go", () => {
    draw();
    go("b");
    act(() => setIds([]));
    expect(at()).toBe(screen.getByRole("heading"));
    // From there it is the reader's: rows that come back don't take it.
    act(() => at().blur());
    act(() => setIds(five));
    expect(at()).toBe(document.body);
  });

  it("tells its owner of each other row that becomes current, once", () => {
    const change = vi.fn();
    draw(<Mail onCurrentChange={change} />);
    go("b");
    press("ArrowDown");
    press("ArrowRight");
    act(() => setIds(["a", "b", "e"]));
    act(() => setIds([]));
    expect(change.mock.calls).toEqual([["b"], ["c"], ["e"]]);
  });

  it("begins with the first row when the one it was given isn't there, and says nothing of it", () => {
    const change = vi.fn();
    draw(<Mail defaultCurrent="z" onCurrentChange={change} />);
    act(() => setIds(["b", "c"]));
    expect(keys.current).toBe("b");
    expect(change).not.toHaveBeenCalled();
  });

  it("goes to the first column when the current one is no more", () => {
    const view = draw(<Mail />);
    go("b");
    view.rerender(<Mail columns={["pick", "tools"]} />);
    expect(keys.rowProps("b")["data-current"]).toBe("pick");
  });

  it("leaves the letters of the page alone while there are no rows", () => {
    draw(<Mail letters="page" />);
    const type = () => fireEvent.keyDown(document.body, { key: "e" });
    expect(type()).toBe(false);
    act(() => setIds([]));
    expect(type()).toBe(true);
  });

  it("watches its rows no more when it goes", () => {
    const watch = vi.spyOn(MutationObserver.prototype, "observe");
    const stop = vi.spyOn(MutationObserver.prototype, "disconnect");
    draw().unmount();
    const stopped = new Set<unknown>(stop.mock.contexts);
    expect(watch.mock.contexts.length).toBeGreaterThan(0);
    expect(watch.mock.contexts.filter((watcher) => !stopped.has(watcher))).toHaveLength(0);
    watch.mockRestore();
    stop.mockRestore();
  });

  it("leaves a focus outside where it is, and moves the current row all the same", () => {
    draw();
    go("b");
    const outside = screen.getByRole("button", { name: "Outside" });
    act(() => outside.focus());
    act(() => setIds(["a", "d", "e"]));
    expect(at()).toBe(outside);
    expect(keys.current).toBe("d");
  });

  it("lets rows join without a jump", () => {
    draw();
    go("e");
    act(() => setIds([...five, "f", "g"]));
    expect(place()).toBe("e subject");
  });

  it("runs a promise once per row, and stays put when the rows come back", async () => {
    let refuse: (reason: Error) => void = () => {};
    const error = vi.fn();
    const run = vi.fn((ids: string[]) => {
      setIds(five.filter((id) => !ids.includes(id)));
      return new Promise((_, reject) => {
        refuse = reject;
      });
    });
    draw(<Mail actions={[{ key: "e", label: "Archive", run }]} onActionError={error} />);
    go("b");
    press("e");
    expect(place()).toBe("c subject");
    press("ArrowDown");
    act(() => setIds(five));
    expect(keys.rowProps("b")["aria-busy"]).toBe(true);
    press("ArrowUp");
    press("ArrowUp");
    press("e");
    expect(run).toHaveBeenCalledTimes(1);
    act(() => setIds(five));
    go("d");
    await act(async () => refuse(new Error("no")));
    expect(error).toHaveBeenCalledWith(expect.any(Error), "e", ["b"]);
    expect(place()).toBe("d subject");
    expect(keys.rowProps("b")["aria-busy"]).toBeUndefined();
  });

  it("runs a promise on the same row again when it is done", async () => {
    const run = vi.fn(() => Promise.resolve());
    draw(<Mail actions={[{ key: "e", label: "Star", run }]} />);
    go("b");
    await act(async () => void press("e"));
    await act(async () => void press("e"));
    expect(run.mock.calls).toEqual([[["b"]], [["b"]]]);
  });

  it("finds the row before one that joined later and goes again", () => {
    draw();
    act(() => setIds([...five, "f"]));
    go("f");
    act(() => setIds(five));
    expect(place()).toBe("e subject");
  });

  it("brings a row in before the focus goes to it", () => {
    const reveal = vi.fn();
    draw(<Mail onReveal={reveal} />);
    go("b");
    press("ArrowDown");
    expect(reveal).toHaveBeenLastCalledWith("c");
  });

  it("draws two of three hundred rows for one step", () => {
    const many = Array.from({ length: 300 }, (_, i) => `m${i}`);
    render(<Mail start={many} />);
    go("m10");
    draws.mockClear();
    press("ArrowDown");
    expect(draws.mock.calls.map(([id]) => id).sort()).toEqual(["m10", "m11"]);
  });

  it("chooses from the row that a checkbox chose last, and keeps what checkboxes chose", () => {
    draw(<Chosen />);
    go("a");
    press(" ", { shiftKey: true });
    // By the checkbox of the row, which only the app hears of.
    act(() => choose(["a", "d"]));
    go("b");
    press("ArrowDown", { shiftKey: true });
    expect(chosen()).toBe("acd");
    // One is taken back: it stays so.
    act(() => choose(["c", "d"]));
    press("ArrowDown", { shiftKey: true });
    expect(chosen()).toBe("d");
  });

  it("keeps all chosen when Shift goes on after Ctrl+A", () => {
    draw();
    go("b");
    press(" ", { shiftKey: true });
    press("a", { ctrlKey: true });
    press("ArrowDown", { shiftKey: true });
    expect(chosen()).toBe("abcde");
  });

  it("finds the current row again when all rows go and come back", () => {
    draw();
    go("c");
    act(() => setIds([]));
    expect(keys.current).toBeNull();
    act(() => setIds(five));
    expect(keys.current).toBe("c");
  });

  it("follows the current row when its owner changes it, but leaves a field in use alone", () => {
    const view = draw(<Mail current="b" />);
    go("b");
    view.rerender(<Mail current="d" />);
    expect(place()).toBe("d subject");
    expect(stops()).toBe(1);
    const note = screen.getByRole("textbox", { name: "Note d" });
    act(() => note.focus());
    view.rerender(<Mail current="a" />);
    expect(at()).toBe(note);
  });

  it("follows its owner from checkbox to checkbox", () => {
    const view = draw(<Mail current="b" />);
    go("b", "pick");
    view.rerender(<Mail current="d" />);
    expect(at()).toBe(screen.getByRole("checkbox", { name: "Pick d" }));
    expect(stops()).toBe(1);
  });

  it("does the same in a shadow root", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    const inside = () => ({ container: root.appendChild(document.createElement("div")) });
    const view = render(<Mail current="b" />, inside());
    const row = () => root.activeElement?.closest("[data-list-row]")?.getAttribute("data-list-row");
    act(() => keys.focus());
    expect(row()).toBe("b");
    view.rerender(<Mail current="d" />);
    expect(row()).toBe("d");
    view.unmount();
    render(<Mail defaultCurrent="b" />, inside());
    act(() => keys.focus());
    act(() => setIds(["a", "c"]));
    expect(row()).toBe("c");
    host.remove();
  });

  it("can be told to go to a row, also before the list is drawn", () => {
    const view = draw(<Mail hidden />);
    act(() => keys.focus("d"));
    expect(keys.current).toBe("d");
    view.rerender(<Mail />);
    expect(place()).toBe("d pick");
    act(() => screen.getByRole("button", { name: "Outside" }).focus());
    act(() => keys.focus());
    expect(place()).toBe("d pick");
  });

  it("goes on through a row that lacks the column", () => {
    draw(<Mail short="c" />);
    go("b");
    press("ArrowDown");
    expect(place()).toBe("c pick");
    expect(stops()).toBe(1);
    press("ArrowDown");
    expect(at().closest("tr")?.getAttribute("data-list-row")).toBe("d");
  });

  it("is still a Tab stop while the current row isn't drawn", () => {
    draw(<Mail defaultCurrent="d" drawn={["a", "b"]} />);
    expect(stops()).toBe(1);
    const first = screen.getByRole("checkbox", { name: "Pick a" });
    expect(first.getAttribute("tabindex")).not.toBe("-1");
  });

  it("goes to a row that is drawn later, and by itself", async () => {
    draw(<Mail drawn={["a", "b"]} extra={<Alone id="c" begin={false} />} />);
    go("b");
    press("ArrowDown");
    await act(async () => show(true));
    expect(place()).toBe("c subject");
  });

  it("doesn't lose the focus with a row that takes itself away", async () => {
    draw(<Mail drawn={["b", "c"]} extra={<Alone id="a" begin />} start={["b", "c", "a"]} />);
    act(() => screen.getByRole("textbox", { name: "Note a" }).focus());
    // Gone from the list, and still on the page for its last movement.
    act(() => setIds(["b", "c"]));
    expect(at()).toBe(screen.getByRole("textbox", { name: "Note a" }));
    await act(async () => show(false));
    expect(place()).toBe("c tools");
  });

  it("doesn't lose the focus with a button that is switched off", async () => {
    draw();
    go("b", "tools");
    press("F2");
    const button = screen.getByRole("button", { name: "More b" });
    act(() => button.focus());
    await act(async () => button.setAttribute("disabled", ""));
    expect(place()).toBe("b tools");
    expect(at()).not.toBe(button);
  });

  it("is one Tab stop again after somebody has been inside a cell", () => {
    draw();
    go("a", "tools");
    press("F2");
    act(() => screen.getByRole("button", { name: "Outside" }).focus());
    expect(stops()).toBe(1);
  });

  it("hands the focus to the only control when the cell round it is pressed", () => {
    draw();
    const box = screen.getByRole("checkbox", { name: "Pick c" });
    act(() => box.closest("td")?.focus());
    expect(at()).toBe(box);
  });

  it("tells the handler of now when an action is refused", async () => {
    let refuse: (reason: Error) => void = () => {};
    const run = () =>
      new Promise((_, reject) => {
        refuse = reject;
      });
    const [then, now] = [vi.fn(), vi.fn()];
    const actions = [{ key: "e", label: "Archive", run }];
    const view = draw(<Mail actions={actions} onActionError={then} />);
    go("b");
    press("e");
    view.rerender(<Mail actions={actions} onActionError={now} />);
    await act(async () => refuse(new Error("no")));
    expect(then).not.toHaveBeenCalled();
    expect(now).toHaveBeenCalledTimes(1);
  });

  it("writes a refusal to the console when nobody asks for it", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const reason = new Error("no");
    draw(<Mail actions={[{ key: "e", label: "Archive", run: () => Promise.reject(reason) }]} />);
    go("b");
    await act(async () => void press("e"));
    expect(error).toHaveBeenCalledWith(reason, "e", ["b"]);
    error.mockRestore();
  });

  it("chooses nothing with selectionMode none, and says nothing of it", () => {
    const change = vi.fn();
    draw(<Mail selectionMode="none" selected={["a"]} onSelectedChange={change} />);
    go("b");
    expect(press(" ", { shiftKey: true })).toBe(true);
    expect(fireEvent.keyUp(at(), { key: " ", shiftKey: true })).toBe(true);
    expect(press("a", { ctrlKey: true })).toBe(true);
    expect(press("Escape")).toBe(true);
    press("ArrowDown", { shiftKey: true });
    expect(place()).toBe("c subject");
    expect(change).not.toHaveBeenCalled();
    expect(keys.selected).toEqual([]);
    expect(screen.getByRole("grid").getAttribute("aria-multiselectable")).toBeNull();
    expect(document.querySelector("[aria-selected]")).toBeNull();
    expect(
      keys.help.map(({ label }) => label).filter((label) => /choose|choice/i.test(label)),
    ).toEqual([]);
  });

  it("acts on one row after the other", () => {
    const run = vi.fn((gone: string[]) =>
      setIds(five.filter((id) => id < (gone[0] as string) || id === "e")),
    );
    draw(<Mail actions={[{ key: "x", label: "Remove", run }]} />);
    go("c");
    press("x");
    press("x");
    expect(run.mock.calls).toEqual([[["c"]], [["e"]]]);
  });

  it("takes no focus when it begins without rows, or loses them unused", () => {
    const view = draw(<Mail start={[]} />);
    expect(at()).toBe(document.body);
    view.unmount();
    draw();
    act(() => setIds([]));
    expect(at()).toBe(document.body);
  });

  it("leaves the focus on what stands above the rows when they go", () => {
    draw(<Sorted heading />);
    const sort = screen.getByRole("button", { name: "Sort" });
    act(() => sort.focus());
    act(() => setIds([]));
    expect(at()).toBe(sort);
  });

  it("lets the focus go with the last row when it has nowhere to go", () => {
    draw(<Sorted />);
    act(() => keys.focus());
    act(() => setIds([]));
    expect(at()).toBe(document.body);
  });

  it("leaves a focus outside alone when all rows go", () => {
    draw();
    go("b");
    const outside = screen.getByRole("button", { name: "Outside" });
    act(() => outside.focus());
    act(() => setIds([]));
    expect(at()).toBe(outside);
  });

  it("doesn't take back a focus that somebody has let go", () => {
    draw();
    go("b");
    act(() => at().blur());
    act(() => setIds(["a", "c"]));
    expect(at()).toBe(document.body);
  });

  it("chooses once while Shift+Space is held", () => {
    draw();
    go("b");
    press(" ", { shiftKey: true });
    press(" ", { shiftKey: true, repeat: true });
    expect(chosen()).toBe("b");
    // Firefox presses a button when Space comes up, whatever was said when it went down.
    expect(fireEvent.keyUp(at(), { key: " ", shiftKey: true })).toBe(false);
    expect(chosen()).toBe("b");
  });

  it("takes Space with Shift alone, and nothing of a word that is put together", () => {
    draw();
    go("b");
    const shiftKey = true;
    for (const more of [
      { shiftKey: false },
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
    ]) {
      expect(press(" ", { shiftKey, ...more })).toBe(true);
    }
    expect(press(" ", { shiftKey, isComposing: true })).toBe(true);
    expect(chosen()).toBe("");
    expect(press(" ", { shiftKey })).toBe(false);
    expect(chosen()).toBe("b");
  });

  it("leaves Escape to a cell that is written in, and to a button beside the cells", () => {
    draw(<Mail selectionMode="none" />);
    go("b");
    at().setAttribute("contenteditable", "true");
    expect(press("Escape")).toBe(true);
    expect(press("ArrowDown")).toBe(true);
    expect(place()).toBe("b subject");
    const handle = document.createElement("button");
    document.querySelector('[data-list-row="b"]')?.append(handle);
    act(() => handle.focus());
    expect(press("Escape")).toBe(true);
    expect(at()).toBe(handle);
    handle.remove();
  });

  it("keeps its keys from what is round it, and lets the others through", () => {
    const heard = vi.fn();
    // biome-ignore lint/a11y/noStaticElementInteractions: it only listens
    draw(<div onKeyDown={(event) => heard(event.key)}>{<Mail />}</div>);
    go("b");
    press("ArrowDown");
    press("x");
    expect(heard.mock.calls).toEqual([["x"]]);
    // Beside the rows, such as on a heading of the table, and while a word is put together.
    expect(fireEvent.keyDown(screen.getByRole("grid"), { key: "ArrowDown" })).toBe(true);
    expect(press("ArrowDown", { isComposing: true })).toBe(true);
    expect(place()).toBe("c subject");
  });

  it("tells screen readers what is chosen and what can be", () => {
    draw(<Mail defaultSelected={["b"]} />);
    expect(screen.getByRole("grid").getAttribute("aria-multiselectable")).toBe("true");
    const said = screen.getAllByRole("row").map((row) => row.getAttribute("aria-selected"));
    expect(said).toEqual(["false", "true", "false", "false", "false"]);
  });

  it("stays in its column when the row itself gets the focus", () => {
    draw();
    go("a");
    const row = document.querySelector<HTMLElement>('[data-list-row="b"]') as HTMLElement;
    row.tabIndex = -1;
    act(() => row.focus());
    expect(keys.rowProps("b")["data-current"]).toBe("subject");
  });

  it("goes nowhere without rows", () => {
    const reveal = vi.fn();
    draw(<Mail start={[]} onReveal={reveal} />);
    act(() => keys.focus());
    expect(reveal).not.toHaveBeenCalled();
  });

  it("gives the stop to one cell", () => {
    draw(<Small defaultCurrent="b" />);
    const stop = (id: string, name: string) => keys.cellProps(id, name).tabIndex;
    expect([stop("a", "link"), stop("b", "link"), stop("b", "field")]).toEqual([-1, 0, -1]);
  });

  it("leaves Enter and what else a control takes to it, and a field alone until F2", () => {
    draw(<Small />);
    act(() => screen.getByRole("link", { name: "Read a" }).focus());
    expect(press("Enter")).toBe(true);
    expect(open).not.toHaveBeenCalled();
    at().addEventListener("keydown", (event) => event.preventDefault(), { once: true });
    press("ArrowDown");
    expect(at()).toBe(screen.getByRole("link", { name: "Read a" }));
    press("ArrowRight");
    expect(at().tagName).toBe("TD");
    press(" ", { shiftKey: true });
    expect(chosen()).toBe("a");
    press("Enter");
    expect(open).toHaveBeenLastCalledWith("a");
    press("F2");
    expect(at()).toBe(screen.getByRole("textbox", { name: "Field a" }));
    // A capital letter needs Shift, and so may a space that follows it.
    expect(press(" ", { shiftKey: true })).toBe(true);
    expect(press("ArrowLeft")).toBe(true);
    expect(chosen()).toBe("a");
  });

  it("leaves the arrows to a button among several, such as those of a toolbar", () => {
    draw();
    go("a", "tools");
    press("F2");
    const more = screen.getByRole("button", { name: "More a" });
    act(() => more.focus());
    expect(press("ArrowDown")).toBe(true);
    expect(press("Enter")).toBe(true);
    expect(at()).toBe(more);
  });

  it("does nothing by Enter on a checkbox where nothing is opened", () => {
    draw(<Mail onOpen={undefined} />);
    go("b", "pick");
    expect(press("Enter")).toBe(true);
    expect(at()).toBe(screen.getByRole("checkbox", { name: "Pick b" }));
  });

  it("goes into the cell by Enter where nothing is opened", () => {
    draw(<Small onOpen={undefined} />);
    act(() => screen.getByRole("link", { name: "Read a" }).focus());
    // The link is followed all the same.
    expect(press("Enter")).toBe(true);
    press("ArrowRight");
    expect(press("Enter")).toBe(false);
    expect(at()).toBe(screen.getByRole("textbox", { name: "Field a" }));
  });

  it("does nothing with what is still typed when a row goes with its field", () => {
    draw();
    act(() => screen.getByRole("textbox", { name: "Note b" }).focus());
    act(() => setIds(["a", "c", "d"]));
    expect(place()).toBe("c tools");
    press("e");
    press("Enter");
    expect(archive).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    press("ArrowDown");
    press("e");
    expect(archive).toHaveBeenLastCalledWith(["d"]);
  });

  it("hears the keys again when somebody goes to another row by hand", () => {
    draw();
    act(() => screen.getByRole("textbox", { name: "Note b" }).focus());
    act(() => setIds(["a", "c", "d"]));
    go("d");
    press("e");
    expect(archive).toHaveBeenLastCalledWith(["d"]);
  });

  it("waits no more for a row when somebody goes elsewhere", async () => {
    const extra = <Alone id="e" begin={false} />;
    draw(<Mail drawn={["a", "b"]} extra={extra} />);
    act(() => keys.focus("e"));
    go("a");
    await act(async () => show(true));
    expect(place()).toBe("a subject");
    await act(async () => show(false));
    act(() => keys.focus("e"));
    act(() => screen.getByRole("button", { name: "Outside" }).focus());
    await act(async () => show(true));
    expect(at()).toBe(screen.getByRole("button", { name: "Outside" }));
  });

  it("keeps its place while the window is left", () => {
    draw();
    go("b");
    // The browser says that the focus goes, and leaves it where it is.
    act(() => void fireEvent.blur(at()));
    act(() => setIds(["a", "c"]));
    expect(place()).toBe("c subject");
  });

  it("gets the focus back from a menu that goes with its row", () => {
    draw(<Opened />);
    act(() => document.querySelector<HTMLElement>('[data-list-row="b"]')?.focus());
    act(() => screen.getByRole("button", { name: "Remove b" }).focus());
    act(() => setIds(["a", "c"]));
    expect(at().getAttribute("data-list-row")).toBe("c");
  });

  it("changes the page in two of three hundred rows for one step", () => {
    render(<Mail start={Array.from({ length: 300 }, (_, i) => `m${i}`)} />);
    go("m10");
    const observer = new MutationObserver(() => {});
    observer.observe(screen.getByRole("grid"), { attributes: true, subtree: true });
    act(() => {
      fireEvent.keyDown(at(), { key: "ArrowDown" });
    });
    const rows = observer
      .takeRecords()
      .map(({ target }) => (target as Element).closest("tr")?.getAttribute("data-list-row"));
    observer.disconnect();
    expect([...new Set(rows)].sort()).toEqual(["m10", "m11"]);
  });

  it("lists its keys for the help", () => {
    draw();
    expect(keys.help).toContainEqual({ keys: "e", label: "Archive" });
    expect(keys.help).toContainEqual({ keys: "enter", label: "Open" });
    expect(keys.help).toContainEqual({ keys: "f2", label: "Into the cell" });
  });

  it("draws on a server with one stop", () => {
    const html = renderToString(<Mail />);
    expect(html).toContain('role="grid"');
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
  });
});
