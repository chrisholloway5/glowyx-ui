import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SortableTree, type SortableTreeNode, type SortableTreeProps } from "./sortable-tree.js";

// Every row that shows is 40px high and stands below the one before it. Real layouts, touch, scrolling,
// writing from right to left and the look are in e2e/items/sortable-tree.spec.ts.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const item = this.closest("li");
    if (!item) return new DOMRect(0, 0, 300, 400);
    const shown = [...document.querySelectorAll("li")].filter((each) => !each.closest("[hidden]"));
    return new DOMRect(0, shown.indexOf(item) * 40, 300, 40);
  });
});
afterEach(() => {
  // The click after a drop is eaten, and here the next one comes at once.
  window.dispatchEvent(new Event("pointerdown"));
  vi.useRealTimers();
  vi.restoreAllMocks();
});

interface Page extends SortableTreeNode {
  label: string;
  children?: readonly Page[];
}

const pages: Page[] = [
  {
    id: "a",
    label: "A",
    children: [
      { id: "a1", label: "A1" },
      { id: "a2", label: "A2" },
    ],
  },
  { id: "b", label: "B" },
  { id: "c", label: "C", children: [{ id: "c1", label: "C1" }] },
];

function Tree(props: Partial<SortableTreeProps<Page>>) {
  return (
    <SortableTree<Page> label="Pages" defaultValue={pages} {...props}>
      {(page) => (
        <>
          <span data-testid="name">{page.label}</span>
          <input aria-label={`Note on ${page.label}`} />
        </>
      )}
    </SortableTree>
  );
}

/** The tree as text: "a(a1 a2) b". */
const write = (nodes: readonly SortableTreeNode[]): string =>
  nodes.map(({ id, children }) => (children?.length ? `${id}(${write(children)})` : id)).join(" ");
const read = (list: Element = screen.getByRole("list", { name: "Pages" })): string =>
  [...list.children]
    .map((item) => {
      const name = within(item as HTMLElement).getAllByTestId("name")[0]?.textContent;
      const below = item.querySelector("ul");
      return `${name?.toLowerCase()}${below ? `(${read(below)})` : ""}`;
    })
    .join(" ");
const handle = (name: string) => screen.getByRole("button", { name: `Move ${name}` });
const alt = (name: string, key: string) =>
  fireEvent.keyDown(handle(name), { key: `Arrow${key}`, altKey: true });

function pointer(type: string, target: Element | Window, x: number, y: number) {
  const event = new MouseEvent(type, {
    ...{ bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1, button: 0 },
  });
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    isPrimary: { value: true },
    pointerType: { value: "mouse" },
  });
  act(() => void target.dispatchEvent(event));
}
/** Takes a node by its handle, at x = 10 and in the middle of its row, to these places. */
const drag = (name: string, ...ways: [x: number, y: number][]) => {
  const { top } = handle(name).getBoundingClientRect();
  pointer("pointerdown", handle(name), 10, top + 20);
  for (const [x, y] of ways) pointer("pointermove", window, x, y);
};
const drop = () => pointer("pointerup", window, 0, 0);
const slot = (name: string) => document.querySelector(`[data-slot=sortable-tree-${name}]`);

describe("SortableTree", () => {
  it("is a list in a list, each named, with a handle for every node", () => {
    render(<Tree className="mine" id="pages" />);
    const list = screen.getByRole("list", { name: "Pages" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(6);
    expect(
      within(screen.getByRole("list", { name: "Inside A" })).getAllByRole("listitem"),
    ).toHaveLength(2);
    expect(handle("A1")).toHaveAttribute("aria-haspopup", "menu");
    expect(list.parentElement).toHaveClass("mine");
    expect(list.parentElement).toHaveAttribute("id", "pages");
  });

  it("lets the level follow the pointer sideways", () => {
    render(<Tree />);
    // Without b the rows are a a1 a2 c c1, and this is between a2 and c.
    drag("B", [10, 130], [10, 125]);
    expect(slot("line")).toHaveAttribute("data-level", "1");
    pointer("pointermove", window, 34, 125);
    expect(slot("line")).toHaveAttribute("data-level", "2");
    pointer("pointermove", window, 58, 125);
    expect(slot("line")).toHaveAttribute("data-level", "3");
    drop();
    expect(read()).toBe("a(a1 a2(b)) c(c1)");
  });

  it("changes once for each drop, and says what moved", () => {
    const calls: string[] = [];
    const onMove = vi.fn();
    render(
      <StrictMode>
        <Tree onValueChange={(next) => calls.push(write(next))} onMove={onMove} />
      </StrictMode>,
    );
    drag("B", [10, 100], [10, 30], [10, 10]);
    expect(calls).toEqual([]);
    drop();
    expect(calls).toEqual(["b a(a1 a2) c(c1)"]);
    expect(onMove.mock.calls).toEqual([
      [{ id: "b", parent: null, index: 0, from: { parent: null, index: 1 } }],
    ]);
    expect(slot("line")).toBeNull();
    expect(read()).toBe("b a(a1 a2) c(c1)");
  });

  it("changes nothing where it was, and nothing on Escape", () => {
    const onValueChange = vi.fn();
    render(<Tree onValueChange={onValueChange} />);
    drag("B", [10, 10], [10, 140]);
    drop();
    drag("B", [10, 10]);
    fireEvent.keyDown(document.body, { key: "Escape" });
    drop();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(document.querySelector("[data-dragging]")).toBeNull();
  });

  it("folds a branch that is dragged, so that it can't go into itself", () => {
    render(<Tree />);
    drag("A", [10, 30]);
    expect(slot("count")).toHaveTextContent("2");
    expect(screen.queryByRole("button", { name: "Move A1" })).toBeNull();
    // As far to the side as it goes: only what is above it takes it.
    pointer("pointermove", window, 200, 70);
    drop();
    expect(read()).toBe("b(a(a1 a2)) c(c1)");
  });

  it("counts the height of the branch itself for maxDepth", () => {
    render(<Tree maxDepth={2} />);
    drag("A", [10, 30], [60, 70]);
    drop();
    expect(read()).toBe("b a(a1 a2) c(c1)");
    alt("A", "Right");
    expect(read()).toBe("b a(a1 a2) c(c1)");
    alt("C", "Up");
    alt("B", "Down");
    alt("B", "Right");
    expect(read()).toBe("c(c1 b) a(a1 a2)");
  });

  it("offers no place that canMove refuses", async () => {
    const onValueChange = vi.fn();
    const canMove = vi.fn((_: Page, parent: Page | null) => parent?.id === "c");
    render(<Tree canMove={canMove} onValueChange={onValueChange} />);
    drag("A1", [10, 5], [10, -20]);
    expect(slot("line")).toBeNull();
    expect(document.querySelector("[data-refused]")).toHaveTextContent("A1");
    drop();
    expect(onValueChange).not.toHaveBeenCalled();
    drag("A1", [34, 220]);
    drop();
    expect(read()).toBe("a(a2) b c(c1 a1)");
    // No step leads there, so the menu names it.
    window.dispatchEvent(new Event("pointerdown"));
    const user = userEvent.setup();
    await user.click(handle("B"));
    expect(await screen.findAllByRole("menuitem")).toHaveLength(1);
    await user.click(screen.getByRole("menuitem", { name: "Move inside C" }));
    expect(read()).toBe("a(a2) c(c1 a1 b)");
  });

  it("keeps the focus on the handle of one that can't go anywhere", () => {
    render(<Tree value={[{ id: "a", label: "A" }]} />);
    expect(handle("A")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(handle("A"));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("nests with Alt and Right, moves out with Left, and keeps the focus", () => {
    render(<Tree />);
    act(() => handle("B").focus());
    alt("B", "Right");
    expect(read()).toBe("a(a1 a2 b) c(c1)");
    expect(handle("B")).toHaveFocus();
    alt("B", "Up");
    expect(read()).toBe("a(a1 b a2) c(c1)");
    alt("B", "Left");
    expect(read()).toBe("a(a1 a2) b c(c1)");
    expect(handle("B")).toHaveFocus();
  });

  it("does the same from the menu, which has only what is possible", async () => {
    const user = userEvent.setup();
    render(<Tree />);
    await user.click(handle("A2"));
    expect((await screen.findAllByRole("menuitem")).map((item) => item.textContent)).toEqual([
      "Move up",
      "Move inside A1",
      "Move out of A",
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Move out of A" }));
    expect(read()).toBe("a(a1) a2 b c(c1)");
    await vi.waitFor(() => expect(handle("A2")).toHaveFocus());
  });

  it("makes no move that has become impossible while the menu was open", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Tree value={pages} onValueChange={onValueChange} />);
    await user.click(handle("B"));
    const up = await screen.findByRole("menuitem", { name: "Move up" });
    rerender(<Tree value={pages} onValueChange={onValueChange} canMove={() => false} />);
    await user.click(up);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("says where the node is now", () => {
    vi.useFakeTimers();
    render(<Tree />);
    alt("B", "Right");
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("B, now inside A, 3 of 3");
    alt("B", "Left");
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("B, now at the top level, 2 of 3");
  });

  it("leaves the tree to its owner, and the one it was given alone", () => {
    vi.useFakeTimers();
    const before = JSON.stringify(pages);
    const onValueChange = vi.fn();
    render(<Tree value={pages} onValueChange={onValueChange} />);
    alt("B", "Right");
    expect(write(onValueChange.mock.calls[0]?.[0])).toBe("a(a1 a2 b) c(c1)");
    // What didn't change is the same object.
    expect(onValueChange.mock.calls[0]?.[0][1]).toBe(pages[2]);
    expect(read()).toBe("a(a1 a2) b c(c1)");
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(JSON.stringify(pages)).toBe(before);
  });

  it("leaves fields to themselves when a row is dragged by all of it", () => {
    const onValueChange = vi.fn();
    render(<Tree handle="item" onValueChange={onValueChange} />);
    pointer("pointerdown", screen.getByRole("textbox", { name: "Note on B" }), 10, 140);
    pointer("pointermove", window, 10, 10);
    drop();
    expect(onValueChange).not.toHaveBeenCalled();
    pointer("pointerdown", screen.getByText("B"), 10, 140);
    pointer("pointermove", window, 10, 10);
    drop();
    expect(read()).toBe("b a(a1 a2) c(c1)");
  });

  it("folds branches away, and one that is emptied has no arrow any more", () => {
    const onExpandedChange = vi.fn();
    render(<Tree collapsible onExpandedChange={onExpandedChange} />);
    const arrow = screen.getByRole("button", { name: "Inside C" });
    expect(arrow).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(arrow);
    expect(arrow).toHaveAttribute("aria-expanded", "false");
    expect(onExpandedChange).toHaveBeenLastCalledWith(["a"]);
    expect(read()).toBe("a(a1 a2) b c");
    fireEvent.click(arrow);
    alt("C1", "Left");
    expect(read()).toBe("a(a1 a2) b c c1");
    expect(screen.queryByRole("button", { name: "Inside C" })).toBeNull();
  });

  it("opens the branch that something went into", () => {
    render(<Tree collapsible defaultExpanded={[]} />);
    expect(read()).toBe("a b c");
    alt("B", "Right");
    expect(read()).toBe("a(a1 a2 b) c");
  });

  it("opens a closed branch once the pointer has rested on it", () => {
    vi.useFakeTimers();
    render(<Tree collapsible defaultExpanded={[]} />);
    // Without b the rows are a and c.
    drag("B", [10, 15]);
    act(() => void vi.advanceTimersByTime(500));
    expect(screen.queryByText("A1")).toBeNull();
    act(() => void vi.advanceTimersByTime(200));
    expect(screen.getByText("A1")).toBeInTheDocument();
    // The rows are a a1 a2 now.
    pointer("pointermove", window, 34, 65);
    drop();
    expect(read()).toBe("a(a1 b a2) c");
  });

  it("ends a drag when the node is gone", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Tree value={pages} onValueChange={onValueChange} />);
    drag("B", [10, 10]);
    rerender(<Tree value={pages.filter(({ id }) => id !== "b")} onValueChange={onValueChange} />);
    expect(slot("line")).toBeNull();
    drop();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("draws only the rows in which something changes", () => {
    const drawn: string[] = [];
    const draw = (page: Page) => {
      drawn.push(page.label);
      return <span data-testid="name">{page.label}</span>;
    };
    const since = () => new Set(drawn.splice(0)).size;
    render(
      <SortableTree<Page> label="Pages" collapsible defaultValue={pages}>
        {draw}
      </SortableTree>,
    );
    expect(since()).toBe(6);
    drag("C1", [10, 10]);
    drawn.length = 0;
    // The line goes to another place, and nothing else.
    pointer("pointermove", window, 10, 100);
    pointer("pointermove", window, 40, 150);
    expect(slot("line")).not.toBeNull();
    expect(since()).toBe(0);
    pointer("pointercancel", window, 0, 0);
    since();
    // The two that change places.
    alt("A2", "Up");
    expect(read()).toBe("a(a2 a1) b c(c1)");
    expect(drawn).not.toContain("B");
    expect(drawn).not.toContain("C1");
    since();
    window.dispatchEvent(new Event("pointerdown"));
    fireEvent.click(screen.getByRole("button", { name: "Inside C" }));
    expect(read()).toBe("a(a2 a1) b c");
    expect(since()).toBe(1);
  });

  it("moves nothing while it is disabled", () => {
    render(<Tree disabled />);
    expect(handle("B")).toBeDisabled();
    alt("B", "Up");
    expect(read()).toBe("a(a1 a2) b c(c1)");
    expect(screen.getByRole("textbox", { name: "Note on B" })).toBeEnabled();
  });

  it("shows what stands for nothing, and takes other words", () => {
    const { rerender } = render(<Tree value={[]} empty="No pages yet" />);
    expect(screen.getByText("No pages yet")).toBeInTheDocument();
    rerender(<Tree value={pages} labels={{ handle: (item) => `${item} verschieben` }} />);
    expect(screen.getByRole("button", { name: "A verschieben" })).toBeInTheDocument();
  });

  it("draws the name of a node by itself, also on a server", () => {
    expect(renderToString(<SortableTree label="Pages" defaultValue={pages} />)).toContain(">A2<");
  });
});
