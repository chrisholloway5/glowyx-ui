import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "../components/ui/dialog.js";
import { Popover, PopoverContent, PopoverTitle } from "../components/ui/popover.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select.js";
import { type UseHotkeyOptions, useHotkey } from "./use-hotkey.js";

type Handler = (event: KeyboardEvent) => void;
interface HotkeyProps extends Omit<UseHotkeyOptions, "target"> {
  keys: string | readonly string[] | null;
  run: Handler;
}

function Hotkey({ keys, run, ...options }: HotkeyProps) {
  useHotkey(keys, run, options);
  return null;
}

/** Has the hotkey itself, and a page inside it. */
function App({ run, children }: { run: Handler; children?: ReactNode }) {
  useHotkey("mod+s", run);
  return children;
}

function Scoped({
  run,
  children,
  role,
}: Pick<HotkeyProps, "run"> & { children?: ReactNode; role?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useHotkey(["e", "enter"], run, { target: ref });
  return (
    <div ref={ref} role={role} tabIndex={-1} data-testid="scope">
      {children}
    </div>
  );
}

/** A key on what has the focus. `false` when somebody prevented what the browser does with it. */
const press = (key: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key,
    code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : "",
    ...init,
  });
const ctrl = { ctrlKey: true };

const run = vi.fn<Handler>();
beforeEach(() => {
  run.mockClear();
  vi.stubGlobal("navigator", { platform: "Win32", userAgent: "" });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useHotkey", () => {
  it("runs the newest handler, and keeps the browser from its own", () => {
    const { rerender } = render(<Hotkey keys="mod+k" run={() => run("old" as never)} />);
    rerender(<Hotkey keys="mod+k" run={run} />);
    expect(press("k", ctrl)).toBe(false);
    expect(run).toHaveBeenCalledTimes(1);
    expect(run.mock.calls[0]?.[0]).toBeInstanceOf(KeyboardEvent);
    expect(press("k")).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("leaves the browser its own with preventDefault false", () => {
    render(<Hotkey keys="mod+k" run={run} preventDefault={false} />);
    expect(press("k", ctrl)).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("takes several shortcuts, also as a new array in each render", () => {
    const { rerender } = render(<Hotkey keys={["mod+k", "/"]} run={run} />);
    rerender(<Hotkey keys={["mod+k", "/"]} run={run} />);
    press("/");
    press("k", ctrl);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["null", { keys: null }],
    ["no keys", { keys: [] }],
    ["enabled false", { keys: "k", enabled: false }],
  ])("does nothing with %s", (_, props) => {
    const add = vi.spyOn(document, "addEventListener");
    render(<Hotkey run={run} {...props} />);
    press("k");
    expect(run).not.toHaveBeenCalled();
    expect(add.mock.calls.filter(([type]) => type === "keydown")).toEqual([]);
  });

  it("leaves alone what somebody already prevented", () => {
    render(
      <>
        <Hotkey keys="k" run={run} />
        <button type="button" onKeyDown={(event) => event.preventDefault()}>
          Own keys
        </button>
      </>,
    );
    act(() => screen.getByRole("button").focus());
    press("k");
    expect(run).not.toHaveBeenCalled();
  });

  it("has one listener for all, and leaves none", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const { unmount } = render(
      ["a", "b", "c", "d"].map((keys) => <Hotkey key={keys} keys={keys} run={run} />),
      { wrapper: StrictMode },
    );
    press("c");
    expect(run).toHaveBeenCalledTimes(1);
    unmount();
    press("c");
    expect(run).toHaveBeenCalledTimes(1);
    const count = (spy: typeof add | typeof remove) =>
      spy.mock.calls.filter(([type]) => type === "keydown").length;
    expect(count(add)).toBe(count(remove));
    // One, and one more for the second mount of StrictMode.
    expect(count(add)).toBe(2);
  });

  it("runs once for held keys, and still keeps the browser away", () => {
    const { rerender } = render(<Hotkey keys="mod+s" run={run} />);
    press("s", ctrl);
    expect(press("s", { ...ctrl, repeat: true })).toBe(false);
    expect(run).toHaveBeenCalledTimes(1);
    rerender(<Hotkey keys="mod+s" run={run} repeat />);
    press("s", { ...ctrl, repeat: true });
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("doesn't hear the press that made it appear", () => {
    const { rerender } = render(<Hotkey keys={null} run={run} />);
    const open = () => rerender(<Hotkey keys="?" run={run} />);
    document.body.addEventListener("keydown", open, { once: true });
    press("?", { shiftKey: true });
    expect(run).not.toHaveBeenCalled();
    press("?", { shiftKey: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("renders on a server", () => {
    expect(renderToString(<Hotkey keys="g then h" run={run} />)).toBe("");
  });
});

describe("useHotkey with the same keys twice", () => {
  const inner = vi.fn<Handler>();
  beforeEach(() => inner.mockClear());

  it("lets the one inside answer, also when both come at once, and gives back", () => {
    const { rerender } = render(
      <App run={run}>
        <Hotkey keys="mod+s" run={inner} />
      </App>,
    );
    press("s", ctrl);
    expect([run.mock.calls.length, inner.mock.calls.length]).toEqual([0, 1]);
    rerender(<App run={run} />);
    press("s", ctrl);
    expect([run.mock.calls.length, inner.mock.calls.length]).toEqual([1, 1]);
  });

  it("passes over one that may not answer here", () => {
    render(
      <>
        <Hotkey keys="mod+b" run={run} inFields />
        <Hotkey keys="mod+b" run={inner} />
        <textarea />
      </>,
    );
    act(() => screen.getByRole("textbox").focus());
    press("b", ctrl);
    expect([run.mock.calls.length, inner.mock.calls.length]).toEqual([1, 0]);
  });
});

describe("useHotkey with a sequence", () => {
  beforeEach(() => vi.useFakeTimers());

  it("runs when the steps follow each other in time", () => {
    render(<Hotkey keys="g then h" run={run} />);
    press("g");
    vi.advanceTimersByTime(900);
    press("h");
    expect(run).toHaveBeenCalledTimes(1);
    // The next one begins from the start.
    press("h");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("is forgotten after a second, and by another key", () => {
    render(<Hotkey keys="g then h" run={run} />);
    press("g");
    vi.advanceTimersByTime(1100);
    press("h");
    press("g");
    press("x");
    press("h");
    expect(run).not.toHaveBeenCalled();
    press("g");
    press("g");
    press("h");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("isn't broken by the Shift that its next step needs", () => {
    render(<Hotkey keys="g then ?" run={run} />);
    press("g");
    press("Shift", { shiftKey: true });
    press("?", { shiftKey: true });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("goes before somebody's plain last letter", () => {
    const plain = vi.fn();
    render(
      <>
        <Hotkey keys="g then h" run={run} />
        <Hotkey keys="h" run={plain} />
      </>,
    );
    press("g");
    press("h");
    expect([run.mock.calls.length, plain.mock.calls.length]).toEqual([1, 0]);
    press("h");
    expect(plain).toHaveBeenCalledTimes(1);
  });

  it("keeps the browser from a first step with Ctrl, but not from a letter", () => {
    render(<Hotkey keys={["mod+k then s", "g then s"]} run={run} />);
    expect(press("k", ctrl)).toBe(false);
    expect(press("g")).toBe(true);
  });
});

describe("useHotkey where people type", () => {
  function focusField() {
    act(() => screen.getByRole("textbox").focus());
  }

  it("lets shortcuts through that type and edit nothing", () => {
    render(
      <>
        <Hotkey
          keys={[
            "k",
            "?",
            "mod+k",
            "mod+enter",
            "mod+b",
            "mod+z",
            "mod+shift+z",
            "mod+left",
            "escape",
            "f2",
          ]}
          run={run}
        />
        <textarea />
      </>,
    );
    focusField();
    press("k");
    press("?", { shiftKey: true });
    press("b", ctrl);
    press("z", ctrl);
    press("Z", { ...ctrl, shiftKey: true });
    press("ArrowLeft", ctrl);
    expect(run).not.toHaveBeenCalled();
    press("k", ctrl);
    press("Enter", ctrl);
    press("Escape");
    press("F2");
    expect(run).toHaveBeenCalledTimes(4);
  });

  it("knows undo by its place on a Russian keyboard", () => {
    render(
      <>
        <Hotkey keys="mod+z" run={run} />
        <textarea />
      </>,
    );
    press("я", { ...ctrl, code: "KeyZ" });
    expect(run).toHaveBeenCalledTimes(1);
    focusField();
    press("я", { ...ctrl, code: "KeyZ" });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("answers always with inFields, and never with it off", () => {
    const { rerender } = render(
      <>
        <Hotkey keys={["k", "mod+k"]} run={run} inFields />
        <textarea />
      </>,
    );
    focusField();
    press("k");
    expect(run).toHaveBeenCalledTimes(1);
    rerender(
      <>
        <Hotkey keys={["k", "mod+k"]} run={run} inFields={false} />
        <textarea />
      </>,
    );
    press("k");
    press("k", ctrl);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("is silent while a word is composed", () => {
    render(<Hotkey keys="k" run={run} inFields />);
    press("k", { isComposing: true });
    expect(run).not.toHaveBeenCalled();
  });

  it("leaves Space to a button, and to a menu its letters as well", () => {
    render(
      <>
        <Hotkey keys={["space", "k"]} run={run} />
        <button type="button">Play</button>
        <div role="menu">
          <div role="menuitem" tabIndex={-1}>
            Kopenhagen
          </div>
        </div>
      </>,
    );
    act(() => screen.getByRole("button").focus());
    expect(press(" ")).toBe(true);
    expect(run).not.toHaveBeenCalled();
    press("k");
    expect(run).toHaveBeenCalledTimes(1);
    act(() => screen.getByRole("menuitem").focus());
    press("k");
    expect(press(" ")).toBe(true);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("leaves an open Select its keys, also before anything in it is chosen", async () => {
    render(
      <>
        <Hotkey keys={["space", "enter", "x"]} run={run} />
        <Select items={{ one: "One" }} defaultOpen>
          <SelectTrigger aria-label="Number">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="one">One</SelectItem>
          </SelectContent>
        </Select>
      </>,
    );
    const list = await screen.findByRole("listbox");
    // Without a value the focus is on what stands around the list.
    const popup = list.closest<HTMLElement>('[role="presentation"][tabindex]');
    act(() => popup?.focus());
    expect(popup).toHaveFocus();
    for (const key of [" ", "Enter", "x"]) press(key);
    expect(run).not.toHaveBeenCalled();
  });
});

describe("useHotkey with a target", () => {
  it("answers only while the focus is inside", () => {
    render(
      <>
        <Scoped run={run}>
          <button type="button">In</button>
        </Scoped>
        <button type="button">Out</button>
      </>,
    );
    press("e");
    act(() => screen.getByText("Out").focus());
    press("e");
    expect(run).not.toHaveBeenCalled();
    act(() => screen.getByText("In").focus());
    press("e");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("answers in a list that is itself the target", () => {
    render(<Scoped run={run} role="listbox" />);
    act(() => screen.getByTestId("scope").focus());
    press("e");
    press("Enter");
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe("useHotkey and dialogs", () => {
  const inDialog = vi.fn<Handler>();
  beforeEach(() => inDialog.mockClear());

  it("is silent behind a modal dialog, but for a target in it and inDialogs", async () => {
    const page = (open: boolean) => (
      <>
        <Hotkey keys="k" run={run} />
        <Hotkey keys="j" run={run} inDialogs />
        <button type="button">On the page</button>
        <Dialog open={open}>
          <DialogContent>
            <DialogTitle>Rename</DialogTitle>
            <Scoped run={inDialog}>
              <button type="button">In the dialog</button>
            </Scoped>
          </DialogContent>
        </Dialog>
      </>
    );
    const { rerender } = render(page(false));
    press("k");
    expect(run).toHaveBeenCalledTimes(1);
    rerender(page(true));
    const inside = await screen.findByText("In the dialog");
    act(() => inside.focus());
    press("k");
    expect(run).toHaveBeenCalledTimes(1);
    press("e");
    expect(inDialog).toHaveBeenCalledTimes(1);
    press("j");
    expect(run).toHaveBeenCalledTimes(2);
    await act(async () => rerender(page(false)));
    press("k");
    expect(run).toHaveBeenCalledTimes(3);
  });

  it("knows dialogs that say they are modal", () => {
    const page = (modal: boolean) => (
      <>
        <Hotkey keys="k" run={run} />
        <div role="dialog" aria-label="Filters" aria-modal={modal} />
        <button type="button">On the page</button>
      </>
    );
    const { rerender } = render(page(true));
    press("k");
    expect(run).not.toHaveBeenCalled();
    rerender(page(false));
    press("k");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("goes on beside a popover", async () => {
    render(
      <>
        <Hotkey keys="k" run={run} />
        <button type="button">On the page</button>
        <Popover open>
          <PopoverContent anchor={document.body}>
            <PopoverTitle>Filters</PopoverTitle>
          </PopoverContent>
        </Popover>
      </>,
    );
    await screen.findByText("Filters");
    press("k");
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe("useHotkey in development", () => {
  it("throws for a key that there isn't", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Hotkey keys="g then hh" run={run} />)).toThrow('the shortcut "hh"');
  });

  it("says once that the browser keeps some for itself", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Hotkey keys="mod+t" run={run} />);
    rerender(<Hotkey keys="mod+t" run={run} />);
    render(<Hotkey keys="mod+j" run={run} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"mod+t"');
  });
});
