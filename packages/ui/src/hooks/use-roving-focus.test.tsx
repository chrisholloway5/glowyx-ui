import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { forwardRef, type ReactNode, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type RovingFocusDetails,
  type UseRovingFocusOptions,
  useRovingFocus,
} from "./use-roving-focus.js";

const letters = ["a", "b", "c", "d"];

function Group({
  keys = letters,
  selected,
  disabled = [],
  dir,
  names = {},
  onPress,
  children,
  ...options
}: UseRovingFocusOptions & {
  keys?: readonly string[];
  selected?: string | undefined;
  disabled?: readonly string[];
  dir?: string;
  names?: Readonly<Record<string, string>>;
  onPress?: (key: string) => void;
  children?: ReactNode;
}) {
  const { rootProps, itemProps, active } = useRovingFocus(options);
  return (
    <>
      <button type="button">before</button>
      <div role="toolbar" aria-label="Group" dir={dir} {...rootProps}>
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onPress?.(key)}
            {...itemProps(key, { selected: key === selected, disabled: disabled.includes(key) })}
          >
            {names[key] ?? key}
          </button>
        ))}
        {children}
      </div>
      <button type="button">after</button>
      <output>{active ?? "none"}</output>
    </>
  );
}

const item = (name: string) => screen.getByText(name, { selector: "[role=toolbar] *" });
const active = () => screen.getByRole("status").textContent;
const stops = () =>
  [...screen.getByRole("toolbar").querySelectorAll<HTMLElement>('[tabindex="0"]')].map(
    (element) => element.textContent,
  );
const focused = () => document.activeElement?.textContent;

/** Presses the keys one after the other and says where the focus was after each. */
async function walk(...keys: string[]): Promise<(string | null | undefined)[]> {
  const seen = [];
  for (const key of keys) {
    await userEvent.keyboard(key);
    seen.push(focused());
  }
  return seen;
}

afterEach(() => vi.restoreAllMocks());

describe("the one tab stop", () => {
  it("is the first item, and Tab leaves the group from any", async () => {
    render(<Group />, { wrapper: StrictMode });
    expect(stops()).toEqual(["a"]);
    expect(active()).toBe("a");
    expect(await walk("{Tab}", "{Tab}", "{ArrowRight}", "{Tab}")).toEqual([
      "before",
      "a",
      "b",
      "after",
    ]);
  });

  it("is the one last used while none is selected", async () => {
    render(<Group />);
    await userEvent.click(item("c"));
    await walk("{ArrowRight}", "{Tab}");
    expect(stops()).toEqual(["d"]);
    await userEvent.tab({ shift: true });
    expect(focused()).toBe("d");
  });

  it("goes back to the selected item once the focus has left", async () => {
    render(<Group selected="b" />);
    expect(stops()).toEqual(["b"]);
    item("b").focus();
    await walk("{ArrowRight}", "{ArrowRight}");
    expect(stops()).toEqual(["d"]);
    await userEvent.tab();
    expect(focused()).toBe("after");
    expect(stops()).toEqual(["b"]);
    expect(active()).toBe("b");
  });

  it("follows another selection, and new items at the start", () => {
    const { rerender } = render(<Group keys={["b", "c"]} />);
    expect(stops()).toEqual(["b"]);
    rerender(<Group keys={["a", "b", "c"]} />);
    expect(stops()).toEqual(["a"]);
    rerender(<Group keys={["a", "b", "c"]} selected="c" />);
    expect(stops()).toEqual(["c"]);
  });

  it("begins with defaultActive, also when that one comes later", () => {
    const { rerender } = render(<Group keys={["a"]} defaultActive="c" />);
    expect(stops()).toEqual(["a"]);
    rerender(<Group defaultActive="c" />);
    expect(stops()).toEqual(["c"]);
  });

  it("is moved by a press that doesn't focus, as in Safari", () => {
    render(<Group />);
    fireEvent.click(item("c"));
    expect(stops()).toEqual(["c"]);
  });

  it("leaves every item to Tab until the script runs", () => {
    const html = renderToString(<Group disabled={["b"]} defaultActive="c" />);
    expect(html.match(/tabindex="0"/gi)).toHaveLength(3);
    expect(html).toContain("<output>c</output>");
  });

  it("copes with no items at all", () => {
    const { rerender } = render(<Group keys={[]} />);
    expect(active()).toBe("none");
    rerender(<Group keys={["a"]} />);
    expect(stops()).toEqual(["a"]);
  });
});

describe("the arrows", () => {
  it("move sideways and around, and leave the other two alone", async () => {
    render(<Group />);
    item("a").focus();
    expect(
      await walk("{ArrowLeft}", "{ArrowRight}", "{ArrowRight}", "{End}", "{Home}", "{ArrowDown}"),
    ).toEqual(["d", "a", "b", "d", "a", "a"]);
    expect(fireEvent.keyDown(item("a"), { key: "ArrowDown" })).toBe(true);
    expect(fireEvent.keyDown(item("a"), { key: "ArrowRight" })).toBe(false);
  });

  it("stop at the ends without loop", async () => {
    render(<Group loop={false} />);
    item("a").focus();
    expect(await walk("{ArrowLeft}", "{End}", "{ArrowRight}")).toEqual(["a", "d", "d"]);
  });

  it("turn around in right-to-left text, but not up and down", async () => {
    render(<Group dir="rtl" orientation="both" />);
    item("b").focus();
    expect(await walk("{ArrowLeft}", "{ArrowRight}", "{ArrowDown}", "{ArrowUp}")).toEqual([
      "c",
      "b",
      "c",
      "b",
    ]);
  });

  it("go up and down in a vertical group", async () => {
    render(<Group orientation="vertical" />);
    item("a").focus();
    expect(await walk("{ArrowRight}", "{ArrowDown}", "{ArrowUp}")).toEqual(["a", "b", "a"]);
  });

  it("are left to the browser with Ctrl, Alt, Command or Shift", () => {
    render(<Group typeahead />);
    item("a").focus();
    for (const modifier of ["ctrlKey", "altKey", "metaKey", "shiftKey"]) {
      expect(fireEvent.keyDown(item("a"), { key: "ArrowRight", [modifier]: true })).toBe(true);
    }
    expect(fireEvent.keyDown(item("a"), { key: "b", ctrlKey: true })).toBe(true);
    expect(focused()).toBe("a");
  });

  it("follow the page when the items change places", async () => {
    const { rerender } = render(<Group />);
    rerender(<Group keys={["d", "a", "c", "b"]} />);
    item("d").focus();
    expect(await walk("{ArrowRight}", "{ArrowRight}", "{ArrowRight}")).toEqual(["a", "c", "b"]);
  });

  it("pass over an item that is hidden", async () => {
    render(<Group />);
    item("b").style.display = "none";
    item("a").focus();
    expect(await walk("{ArrowRight}")).toEqual(["c"]);
  });

  it("leave alone what somebody inside has used already", async () => {
    render(
      <div onKeyDownCapture={(event) => event.preventDefault()}>
        <Group />
      </div>,
    );
    item("a").focus();
    expect(await walk("{ArrowRight}")).toEqual(["a"]);
  });
});

describe("a grid", () => {
  const seven = ["1", "2", "3", "4", "5", "6", "7"];

  it("keeps the column, and stays in the row", async () => {
    render(<Group keys={seven} columns={3} />);
    item("2").focus();
    expect(
      await walk("{ArrowDown}", "{ArrowDown}", "{ArrowUp}", "{ArrowRight}", "{ArrowRight}"),
      // The last row has no second column, so down from 5 leads round to 2.
    ).toEqual(["5", "2", "5", "6", "4"]);
    expect(await walk("{ArrowDown}", "{ArrowDown}", "{ArrowUp}")).toEqual(["7", "1", "7"]);
  });

  it("goes to the ends of the row, and with Ctrl of the grid", async () => {
    render(<Group keys={seven} columns={3} loop={false} />);
    item("5").focus();
    expect(await walk("{Home}", "{ArrowLeft}", "{End}", "{ArrowRight}", "{ArrowDown}")).toEqual([
      "4",
      "4",
      "6",
      "6",
      "6",
    ]);
    expect(await walk("{Control>}{End}{/Control}", "{Control>}{Home}{/Control}")).toEqual([
      "7",
      "1",
    ]);
  });

  it("reads the rows from the page with auto, however many fit", async () => {
    let perRow = 3;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      const at = seven.indexOf(this.textContent ?? "");
      return new DOMRect((at % perRow) * 50, Math.floor(at / perRow) * 50, 40, 40);
    });
    render(<Group keys={seven} columns="auto" />);
    item("2").focus();
    expect(await walk("{ArrowDown}", "{End}", "{Home}")).toEqual(["5", "6", "4"]);
    perRow = 2;
    item("2").focus();
    expect(await walk("{ArrowDown}", "{End}", "{Home}")).toEqual(["4", "4", "3"]);
  });
});

describe("typing", () => {
  const names = { a: "Austria", b: "Österreich", c: "Costa Rica", d: "Croatia" };

  it("jumps to a name, and one letter again to the next", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000);
    render(<Group typeahead names={names} />);
    item("Austria").focus();
    expect(await walk("c", "c", "c")).toEqual(["Costa Rica", "Croatia", "Costa Rica"]);
    vi.mocked(Date.now).mockReturnValue(5_000);
    expect(await walk("c", "r")).toEqual(["Croatia", "Croatia"]);
    vi.mocked(Date.now).mockReturnValue(9_000);
    expect(await walk("O")).toEqual(["Österreich"]);
    vi.mocked(Date.now).mockReturnValue(12_000);
    expect(await walk("x")).toEqual(["Österreich"]);
  });

  it("takes Space as part of a word only", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000);
    const onPress = vi.fn();
    render(<Group typeahead names={{ ...names, a: "Costa" }} onPress={onPress} />);
    item("Croatia").focus();
    await walk(..."costa ");
    expect(focused()).toBe("Costa Rica");
    expect(onPress).not.toHaveBeenCalled();
    vi.mocked(Date.now).mockReturnValue(5_000);
    await walk(" ");
    expect(onPress).toHaveBeenCalledWith("c");
  });

  it("does nothing unless asked", async () => {
    render(<Group />);
    item("a").focus();
    expect(await walk("c")).toEqual(["a"]);
  });
});

describe("disabled items", () => {
  it("are skipped, and can't be the tab stop", async () => {
    render(<Group disabled={["a", "c"]} />);
    expect(stops()).toEqual(["b"]);
    expect(item("a")).toBeDisabled();
    item("b").focus();
    expect(await walk("{ArrowRight}", "{ArrowRight}", "{Home}")).toEqual(["d", "b", "b"]);
  });

  it("take the focus but no press with skipDisabled off", async () => {
    const onPress = vi.fn();
    render(<Group disabled={["b"]} skipDisabled={false} onPress={onPress} />);
    item("a").focus();
    expect(await walk("{ArrowRight}")).toEqual(["b"]);
    expect(item("b")).toHaveAttribute("aria-disabled", "true");
    expect(item("b")).not.toHaveAttribute("disabled");
    await walk("{Enter}", " ");
    await userEvent.click(item("b"));
    expect(onPress).not.toHaveBeenCalled();
    await userEvent.click(item("c"));
    expect(onPress).toHaveBeenCalledWith("c");
  });

  it("hand the focus on when they become so while they have it", () => {
    const { rerender } = render(<Group />);
    act(() => item("b").focus());
    rerender(<Group disabled={["b"]} />);
    expect(focused()).toBe("c");
    expect(stops()).toEqual(["c"]);
  });
});

describe("a removed item", () => {
  it("hands the focus to the next one, and the last to the one before", () => {
    const onActiveChange = vi.fn();
    const { rerender } = render(<Group onActiveChange={onActiveChange} />, {
      wrapper: StrictMode,
    });
    act(() => item("c").focus());
    rerender(<Group keys={["a", "b", "d"]} onActiveChange={onActiveChange} />);
    expect(focused()).toBe("d");
    rerender(<Group keys={["a", "b"]} onActiveChange={onActiveChange} />);
    expect(focused()).toBe("b");
    expect(stops()).toEqual(["b"]);
    expect(onActiveChange.mock.calls.map(([key]) => key)).toEqual(["c", "d", "b"]);
  });

  it("hands on the tab stop alone when the focus is elsewhere", async () => {
    const { rerender } = render(<Group />);
    await userEvent.click(item("b"));
    await userEvent.click(screen.getByText("after"));
    rerender(<Group keys={["a", "c", "d"]} />);
    expect(focused()).toBe("after");
    expect(stops()).toEqual(["c"]);
    rerender(<Group keys={["a", "c", "d"]} />);
    expect(stops()).toEqual(["c"]);
  });

  it("hands on the focus also while the window is in the background", () => {
    const { rerender } = render(<Group selected="a" />);
    act(() => item("b").focus());
    // The browser says blur then, but the item stays the one that has the focus.
    fireEvent.blur(item("b"));
    expect(active()).toBe("b");
    rerender(<Group selected="a" keys={["a", "c", "d"]} />);
    expect(focused()).toBe("c");
  });

  it("doesn't take the focus back from where somebody has put it", () => {
    const { rerender } = render(<Group />);
    act(() => item("b").focus());
    rerender(
      <Group keys={["a", "c"]}>
        <input ref={focusAtOnce} aria-label="Name" />
      </Group>,
    );
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(stops()).toEqual(["c"]);
  });

  it("is noticed when only a part of the group renders", () => {
    render(<Parts />);
    expect(stops()).toEqual(["one"]);
    act(() => screen.getByText("one").focus());
    fireEvent.click(screen.getByText("remove"));
    expect(focused()).toBe("two");
    expect(stops()).toEqual(["two"]);
  });
});

/** Its refs are new with every render, so React takes them off and puts them on again each time. */
function InlineRefs({ keys }: { keys: readonly string[] }) {
  const { rootProps, itemProps } = useRovingFocus();
  return (
    <div role="toolbar" {...rootProps}>
      {keys.map((key) => {
        const { ref, ...props } = itemProps(key);
        return (
          <button key={key} type="button" ref={(element) => ref(element)} {...props}>
            {key}
          </button>
        );
      })}
    </div>
  );
}

describe("a ref written in place", () => {
  it("doesn't render for ever, and still hands on the focus", () => {
    const { rerender } = render(<InlineRefs keys={letters} />, { wrapper: StrictMode });
    expect(stops()).toEqual(["a"]);
    act(() => item("b").focus());
    rerender(<InlineRefs keys={["a", "c", "d"]} />);
    expect(focused()).toBe("c");
    expect(stops()).toEqual(["c"]);
  });
});

const focusAtOnce = (element: HTMLElement | null) => element?.focus();

function Parts() {
  const { rootProps, itemProps } = useRovingFocus();
  return (
    <div role="toolbar" {...rootProps}>
      <Removable {...itemProps("one")} />
      <button type="button" {...itemProps("two")}>
        two
      </button>
    </div>
  );
}

type RemovableProps = Omit<ReturnType<ReturnType<typeof useRovingFocus>["itemProps"]>, "ref">;
const Removable = forwardRef<HTMLButtonElement, RemovableProps>((props, ref) => {
  const [gone, setGone] = useState(false);
  return (
    <>
      {!gone && (
        <button type="button" ref={ref} {...props}>
          one
        </button>
      )}
      <button type="button" tabIndex={-1} onClick={() => setGone(true)}>
        remove
      </button>
    </>
  );
});

function Fields() {
  const { rootProps, itemProps } = useRovingFocus({ typeahead: true, orientation: "both" });
  return (
    <div role="toolbar" {...rootProps}>
      <button type="button" {...itemProps("first")}>
        first
      </button>
      <input aria-label="Size" defaultValue="12" {...itemProps("size")} />
      <select aria-label="Font" {...itemProps("font")}>
        <option>Serif</option>
      </select>
      <input type="number" aria-label="Zoom" {...itemProps("zoom")} />
      <button type="button" {...itemProps("last")}>
        last
      </button>
    </div>
  );
}

describe("fields inside", () => {
  it("keep their keys, but for the edge of a line of text", () => {
    render(<Fields />);
    const size = screen.getByLabelText<HTMLInputElement>("Size");
    act(() => size.focus());
    size.setSelectionRange(1, 1);
    for (const key of ["ArrowLeft", "ArrowRight", "Home", "End", "f"]) {
      expect(fireEvent.keyDown(size, { key })).toBe(true);
    }
    size.setSelectionRange(0, 2);
    expect(fireEvent.keyDown(size, { key: "ArrowRight" })).toBe(true);
    size.setSelectionRange(2, 2);
    fireEvent.keyDown(size, { key: "ArrowRight" });
    const font = screen.getByLabelText("Font");
    expect(font).toHaveFocus();
    expect(fireEvent.keyDown(font, { key: "ArrowRight" })).toBe(true);
    const zoom = screen.getByLabelText("Zoom");
    act(() => zoom.focus());
    expect(fireEvent.keyDown(zoom, { key: "ArrowLeft" })).toBe(true);
    expect(fireEvent.keyDown(zoom, { key: "ArrowUp" })).toBe(true);
    act(() => size.focus());
    size.setSelectionRange(0, 0);
    fireEvent.keyDown(size, { key: "ArrowLeft" });
    expect(focused()).toBe("first");
  });
});

describe("active", () => {
  it("is told with the reason, once for each move", async () => {
    const calls: [string, RovingFocusDetails["reason"]][] = [];
    render(<Group onActiveChange={(key, { reason }) => calls.push([key, reason])} />);
    await userEvent.click(item("b"));
    await walk("{ArrowRight}", "{Tab}");
    expect(calls).toEqual([
      ["b", "focus"],
      ["c", "keyboard"],
    ]);
  });

  it("is where the owner says, without moving the focus", () => {
    const { rerender } = render(<Group active="b" />);
    expect(stops()).toEqual(["b"]);
    rerender(<Group active="d" />);
    expect(stops()).toEqual(["d"]);
    expect(document.body).toHaveFocus();
    rerender(<Group active={null} />);
    expect(stops()).toEqual(["a"]);
  });
});
