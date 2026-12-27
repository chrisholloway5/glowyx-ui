import { act, fireEvent, render, screen } from "@testing-library/react";
import { memo, type ReactNode, StrictMode, useRef, useState } from "react";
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
type Options = Partial<UseListKeysOptions> & { start?: string[]; plain?: boolean };

const Row = memo(function Row(props: UseListKeysRowProps & { plain?: boolean | undefined }) {
  const { plain, ...row } = props;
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
      <td {...cell("subject")}>Mail {id}</td>
      <td {...cell("tools")}>
        <input aria-label={`Note ${id}`} />
        <button type="button">More {id}</button>
      </td>
    </tr>
  );
});

function Mail({ start = five, plain, ...options }: Options) {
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
      {ids.length > 0 && (
        <table {...keys.listProps}>
          <tbody>
            {ids.map((id) => (
              <Row key={id} plain={plain} {...keys.rowProps(id)} />
            ))}
          </tbody>
        </table>
      )}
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
    press("Escape");
    expect(place()).toBe("a tools");
    expect(at().tagName).toBe("TD");
  });

  it("moves whole rows without columns", () => {
    draw(<Mail plain />);
    act(() => document.querySelector<HTMLElement>('[data-list-row="b"]')?.focus());
    press("ArrowDown");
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
    press("Enter");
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

  it("brings a row in before the focus goes to it", () => {
    const reveal = vi.fn();
    draw(<Mail onReveal={reveal} />);
    go("b");
    press("ArrowDown");
    expect(reveal).toHaveBeenLastCalledWith("c");
  });

  it("draws two of a thousand rows for one step", () => {
    const many = Array.from({ length: 1000 }, (_, i) => `m${i}`);
    render(<Mail start={many} />);
    go("m10");
    draws.mockClear();
    press("ArrowDown");
    expect(draws.mock.calls.map(([id]) => id).sort()).toEqual(["m10", "m11"]);
  });

  it("lists its keys for the help", () => {
    draw();
    expect(keys.help).toContainEqual({ keys: "e", label: "Archive" });
    expect(keys.help).toContainEqual({ keys: "enter", label: "Open" });
  });

  it("draws on a server with one stop", () => {
    const html = renderToString(<Mail />);
    expect(html).toContain('role="grid"');
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
  });
});
