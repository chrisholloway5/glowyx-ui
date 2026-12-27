import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { ArchiveIcon } from "lucide-react";
import { type ReactNode, StrictMode, useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
  type SelectionBarProps,
} from "./selection-bar.js";

const files = ["Budget.xlsx", "Contract.pdf", "Logo.svg", "Notes.md"];

interface FilesProps extends Partial<SelectionBarProps> {
  first?: string[];
  onDelete?: (clear: () => void) => unknown;
  actions?: ReactNode;
}

/** A list with boxes to tick, as people have it. */
function Files({ first = [], onDelete, actions, ...props }: FilesProps) {
  const [selected, setSelected] = useState(first);
  const clear = () => setSelected([]);
  return (
    <div>
      <ul>
        {files.map((name) => (
          <li key={name}>
            <label>
              <input
                type="checkbox"
                checked={selected.includes(name)}
                onChange={({ target }) =>
                  setSelected((now) =>
                    target.checked ? [...now, name] : now.filter((other) => other !== name),
                  )
                }
              />
              {name}
            </label>
          </li>
        ))}
      </ul>
      <SelectionBar locale="en-US" count={selected.length} onClear={clear} {...props}>
        <SelectionBarCount />
        <SelectionBarActions>
          {actions ?? [
            <SelectionBarAction key="1" icon={<ArchiveIcon />}>
              Archive
            </SelectionBarAction>,
            <SelectionBarAction key="2" variant="destructive" onClick={() => onDelete?.(clear)}>
              Delete
            </SelectionBarAction>,
          ]}
        </SelectionBarActions>
        <SelectionBarClear />
      </SelectionBar>
    </div>
  );
}

const box = (name: string) => screen.getByRole("checkbox", { name });
const bar = () => screen.queryByRole("toolbar", { name: "Actions for the selection" });
const button = (name: string) => screen.getByRole("button", { name });
const count = () => document.querySelector("[data-slot=selection-bar-count]");

function List() {
  const [names, setNames] = useState(files.slice(0, 1));
  const list = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={list} data-testid="list">
        {names.map((name) => (
          <button type="button" key={name}>
            {name}
          </button>
        ))}
      </div>
      <SelectionBar count={names.length} target={list} onClear={() => setNames([])}>
        <SelectionBarClear />
      </SelectionBar>
    </>
  );
}

function Mail() {
  const [count, setCount] = useState(0);
  const all = (
    <button type="button" onClick={() => setCount(9)}>
      All
    </button>
  );
  return (
    <SelectionBar variant="replace" count={count} head={all} onClear={() => setCount(0)}>
      <SelectionBarClear />
    </SelectionBar>
  );
}

function SelectAll({ onClear }: { onClear: () => void }) {
  const [count, setCount] = useState(2);
  return (
    <SelectionBar count={count} total={9} onSelectAll={() => setCount(9)} onClear={onClear}>
      <SelectionBarCount />
      <SelectionBarClear />
    </SelectionBar>
  );
}

describe("SelectionBar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const tick = (name: string) => {
    box(name).focus();
    fireEvent.click(box(name));
  };

  it("comes a moment after the first thing is selected, and moves no focus", async () => {
    render(<Files />, { wrapper: StrictMode });
    expect(bar()).toBeNull();
    tick("Logo.svg");
    expect(bar()).toBeNull();
    await wait(100);
    expect(bar()).toBeInTheDocument();
    expect(box("Logo.svg")).toHaveFocus();
    tick("Notes.md");
    expect(count()).toHaveTextContent("2 selected");
    expect(box("Notes.md")).toHaveFocus();
  });

  it("doesn't come for a tick that is taken back at once", async () => {
    render(<Files />);
    tick("Logo.svg");
    await wait(80);
    tick("Logo.svg");
    await wait(500);
    expect(bar()).toBeNull();
  });

  it("goes when nothing is selected, and never shows 0", async () => {
    let finish = () => {};
    const animation = { finished: new Promise<void>((done) => (finish = done)) };
    render(<Files first={["Logo.svg", "Notes.md"]} />);
    (bar() as HTMLElement).getAnimations = () => [animation as unknown as Animation];
    fireEvent.click(button("Clear selection"));
    await wait(50);
    expect(bar()).toHaveAttribute("data-ending-style");
    expect(count()).toHaveTextContent("2 selected");
    finish();
    await wait(0);
    expect(bar()).toBeNull();
  });

  it("says ten quick ticks once", async () => {
    render(<Files />);
    const region = screen.getByRole("status");
    const said: (string | null)[] = [];
    new MutationObserver(() => {
      if (region.textContent) said.push(region.textContent);
    }).observe(region, { childList: true });
    for (let i = 0; i < 9; i += 1) {
      tick(files[i % 4] as string);
      await wait(200);
    }
    await wait(1000);
    expect(said).toEqual(["1 selected"]);
    await wait(10_000);
    tick(files[0] as string);
    await wait(1100);
    expect(said).toEqual(["1 selected", "Nothing selected"]);
  });

  it("says nothing of a selection that is there from the start", async () => {
    render(<Files first={["Logo.svg"]} />);
    expect(bar()).toBeInTheDocument();
    await wait(3000);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("offers to select the rest while there is one", () => {
    const onSelectAll = vi.fn();
    const { rerender } = render(
      <SelectionBar count={3} total={1240} onSelectAll={onSelectAll} locale="en-US">
        <SelectionBarCount />
      </SelectionBar>,
    );
    fireEvent.click(button("Select all 1,240"));
    expect(onSelectAll).toHaveBeenCalledTimes(1);
    rerender(
      <SelectionBar count={1240} total={1240} onSelectAll={onSelectAll} locale="en-US">
        <SelectionBarCount>{(n) => `All ${n}`}</SelectionBarCount>
      </SelectionBar>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(count()).toHaveTextContent("All 1240");
  });

  it("leaves the focus on the button that selects the rest until it is left", () => {
    const onClear = vi.fn();
    render(<SelectAll onClear={onClear} />);
    act(() => button("Select all 9").focus());
    fireEvent.click(button("Select all 9"));
    expect(count()).toHaveTextContent("9 selected");
    expect(button("Select all 9")).toHaveFocus();
    expect(button("Select all 9")).toHaveAttribute("aria-disabled", "true");
    // Base UI swallows the keys of a button that is out of use.
    fireEvent.keyDown(button("Select all 9"), { key: "Escape" });
    expect(onClear).toHaveBeenCalledTimes(1);
    act(() => button("Clear selection").focus());
    expect(screen.queryByRole("button", { name: "Select all 9" })).toBeNull();
  });

  it("keeps that button until a press on another is over, or that would miss", () => {
    const onClear = vi.fn();
    render(<SelectAll onClear={onClear} />);
    act(() => button("Select all 9").focus());
    fireEvent.click(button("Select all 9"));
    const clear = button("Clear selection");
    fireEvent.pointerDown(clear);
    act(() => clear.focus());
    expect(button("Select all 9")).toBeInTheDocument();
    fireEvent.pointerUp(clear);
    fireEvent.click(clear);
    expect(onClear).toHaveBeenCalledTimes(1);
    act(() => {
      vi.runAllTimers();
    });
    expect(screen.queryByRole("button", { name: "Select all 9" })).toBeNull();
  });

  it("knows a running action also when others come and go beside it", async () => {
    let finish = () => {};
    const actions = (first: boolean) => [
      first && <SelectionBarAction key="1">Restore</SelectionBarAction>,
      <SelectionBarAction key="2" onClick={() => new Promise<void>((done) => (finish = done))}>
        Copy
      </SelectionBarAction>,
      <SelectionBarAction key="3">Delete</SelectionBarAction>,
    ];
    const { rerender } = render(<Files first={["Logo.svg"]} actions={actions(true)} />);
    fireEvent.click(button("Copy"));
    rerender(<Files first={["Logo.svg"]} actions={actions(false)} />);
    expect(button("Copy")).toHaveAttribute("aria-busy", "true");
    expect(button("Delete")).not.toHaveAttribute("aria-busy");
    finish();
    await wait(0);
    expect(button("Delete")).toHaveAttribute("aria-disabled", "false");
  });

  it("shows that an action runs, and lets the others wait", async () => {
    let finish = () => {};
    render(
      <Files first={["Logo.svg"]} onDelete={() => new Promise<void>((done) => (finish = done))} />,
    );
    fireEvent.click(button("Delete"));
    expect(button("Delete")).toHaveAttribute("aria-busy", "true");
    expect(button("Archive")).toHaveAttribute("aria-disabled", "true");
    expect(button("Archive")).not.toHaveAttribute("aria-busy");
    finish();
    await wait(0);
    expect(button("Delete")).not.toHaveAttribute("aria-busy");
    expect(button("Archive")).toHaveAttribute("aria-disabled", "false");
  });

  it("does the same for loading", () => {
    const actions = (loading: boolean) => [
      <SelectionBarAction key="1" loading={loading}>
        Move
      </SelectionBarAction>,
      <SelectionBarAction key="2">Copy</SelectionBarAction>,
    ];
    const { rerender } = render(<Files first={["Logo.svg"]} actions={actions(true)} />, {
      wrapper: StrictMode,
    });
    expect(button("Move")).toHaveAttribute("aria-busy", "true");
    expect(button("Copy")).toHaveAttribute("aria-disabled", "true");
    rerender(<Files first={["Logo.svg"]} actions={actions(false)} />);
    expect(button("Copy")).toHaveAttribute("aria-disabled", "false");
  });

  describe("Escape", () => {
    const pressEscape = (element: Element) => fireEvent.keyDown(element, { key: "Escape" });

    it("clears from the list and from the bar, and from nowhere else", async () => {
      render(
        <>
          <Files first={["Logo.svg"]} />
          <button type="button">Elsewhere</button>
        </>,
      );
      pressEscape(button("Elsewhere"));
      expect(box("Logo.svg")).toBeChecked();
      pressEscape(box("Notes.md"));
      expect(box("Logo.svg")).not.toBeChecked();
      await wait(10);
      tick("Notes.md");
      await wait(100);
      button("Archive").focus();
      pressEscape(button("Archive"));
      expect(box("Notes.md")).not.toBeChecked();
      expect(box("Notes.md")).toHaveFocus();
    });

    it("is left to what is open, to a text field and to a handler in the list", () => {
      const onClear = vi.fn();
      const setup = (inside: ReactNode) =>
        render(
          <div>
            {inside}
            <SelectionBar count={1} onClear={onClear} />
          </div>,
        );
      setup(
        <>
          <input aria-label="Rename" />
          <button type="button" aria-expanded="true">
            Sort
          </button>
          <div role="menu">
            <div role="menuitem" tabIndex={-1}>
              By name
            </div>
          </div>
          <button type="button" onKeyDown={(event) => event.preventDefault()}>
            Drag
          </button>
        </>,
      );
      pressEscape(screen.getByRole("textbox"));
      pressEscape(button("Sort"));
      pressEscape(screen.getByRole("menuitem"));
      pressEscape(button("Drag"));
      expect(onClear).not.toHaveBeenCalled();
    });

    it("clears from a listbox and from an open branch of a tree, which are the list itself", () => {
      const onClear = vi.fn();
      render(
        <div>
          <div role="listbox" aria-label="Files">
            <div role="option" aria-selected="true" tabIndex={0}>
              Logo.svg
            </div>
          </div>
          <div role="tree" aria-label="Folders">
            <div role="treeitem" aria-selected="false" aria-expanded="true" tabIndex={0}>
              Pictures
            </div>
          </div>
          <SelectionBar count={1} onClear={onClear} />
        </div>,
      );
      pressEscape(screen.getByRole("option"));
      expect(onClear).toHaveBeenCalledTimes(1);
      pressEscape(screen.getByRole("treeitem"));
      expect(onClear).toHaveBeenCalledTimes(2);
    });

    it("doesn't close the dialog around the list", () => {
      const onEscape = vi.fn();
      render(
        <div role="dialog" aria-label="Files" onKeyDown={onEscape}>
          <Files first={["Logo.svg"]} />
        </div>,
      );
      pressEscape(box("Logo.svg"));
      expect(box("Logo.svg")).not.toBeChecked();
      expect(onEscape).not.toHaveBeenCalled();
      pressEscape(box("Logo.svg"));
      expect(onEscape).toHaveBeenCalledTimes(1);
    });
  });

  it("gives the focus back to the list when an action empties the selection", async () => {
    render(<Files first={["Logo.svg"]} onDelete={(clear) => clear()} />);
    act(() => box("Contract.pdf").focus());
    act(() => button("Delete").focus());
    fireEvent.click(button("Delete"));
    await wait(100);
    expect(bar()).toBeNull();
    expect(box("Contract.pdf")).toHaveFocus();
  });

  it("finds another place in the list when that one is gone, or the list itself", async () => {
    render(<List />);
    act(() => button("Budget.xlsx").focus());
    act(() => button("Clear selection").focus());
    fireEvent.click(button("Clear selection"));
    await wait(100);
    expect(screen.getByTestId("list")).toHaveFocus();
    // A press on a text in it would focus it otherwise.
    act(() => screen.getByTestId("list").blur());
    expect(screen.getByTestId("list")).not.toHaveAttribute("tabindex");
  });

  it("stands in place of a head, which keeps its room", async () => {
    render(<Files variant="replace" head={<button type="button">Name</button>} />);
    const head = document.querySelector("[data-slot=selection-bar-head]");
    expect(head).not.toHaveClass("invisible");
    tick("Logo.svg");
    await wait(100);
    expect(head).toHaveClass("invisible");
    expect(bar()).toHaveAttribute("data-variant", "replace");
    tick("Logo.svg");
    await wait(0);
    expect(bar()).toBeNull();
    expect(head).not.toHaveClass("invisible");
  });

  it("moves the focus from the head into the bar when the head goes", async () => {
    render(<Mail />);
    act(() => button("All").focus());
    fireEvent.click(button("All"));
    await wait(100);
    expect(button("Clear selection")).toHaveFocus();
    // And back, when the head is there again.
    fireEvent.click(button("Clear selection"));
    expect(button("All")).toHaveFocus();
  });

  it("speaks another language", () => {
    render(
      <Files
        first={["Logo.svg"]}
        label="Aktionen"
        total={4000}
        onSelectAll={() => {}}
        locale="de"
        labels={{
          count: (n) => `${n} ausgewählt`,
          selectAll: (n, format) => `Alle ${format(n)} auswählen`,
          clear: "Auswahl aufheben",
        }}
      />,
    );
    expect(screen.getByRole("toolbar", { name: "Aktionen" })).toHaveTextContent("1 ausgewählt");
    expect(button("Alle 4.000 auswählen")).toBeInTheDocument();
    expect(button("Auswahl aufheben")).toBeInTheDocument();
  });

  it("has nothing but the live region on a server while nothing is selected", () => {
    expect(renderToString(<SelectionBar count={0} />)).not.toContain("toolbar");
    expect(renderToString(<SelectionBar count={2} />)).toContain("toolbar");
  });

  it("says so when a part stands outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<SelectionBarCount />)).toThrow("must be inside a SelectionBar");
    expect(() =>
      render(
        <SelectionBar count={1}>
          <SelectionBarAction>Copy</SelectionBarAction>
        </SelectionBar>,
      ),
    ).toThrow("must be in SelectionBarActions");
  });
});

describe("SelectionBar with a keyboard", () => {
  it("is one Tab stop with arrows inside, and has no violations", async () => {
    const user = userEvent.setup();
    const { container } = render(<Files first={["Logo.svg"]} showLabels={false} />);
    act(() => box("Notes.md").focus());
    await user.tab();
    expect(button("Archive")).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(button("Clear selection")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(button("Archive")).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
    await expectNoA11yViolations(container);
  });
});
