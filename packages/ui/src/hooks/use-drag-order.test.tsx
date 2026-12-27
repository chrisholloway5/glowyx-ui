import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type DragOrderGroup,
  type DragOrderLabels,
  type DragOrderMove,
  type DragOrderOptions,
  moveItem,
  type UseDragOrderReturn,
  useDragOrder,
} from "./use-drag-order.js";

// Items are laid out below each other from 0, each as tall as `tall` says. Real layouts, scrolling, the
// top layer and menus are in e2e/items/use-drag-order.spec.ts.
const tall: Record<string, number> = { a: 40, b: 40, c: 80, d: 40, x: 40, y: 40 };
let order: UseDragOrderReturn;
let dir = "ltr";

type ListsProps = Partial<DragOrderOptions> & { stubborn?: boolean };

function Lists({ groups: given, onMove, stubborn = false, ...options }: ListsProps) {
  const [groups, setGroups] = useState<readonly DragOrderGroup[]>(
    given ?? [{ id: "one", label: "One", items: ["a", "b", "c", "d"] }],
  );
  order = useDragOrder({
    groups,
    itemLabel: (item) => item.toUpperCase(),
    onMove: (move) => {
      onMove?.(move);
      if (!stubborn) setGroups((now) => apply(now, move));
    },
    ...options,
  });
  return (
    <main dir={dir} style={{ direction: dir as "ltr" }}>
      {groups.map(({ id, items }, place) => (
        <ul key={id} data-testid={id} data-left={place * 200} {...order.groupProps(id)}>
          {items.map((item) => (
            <li key={item} data-testid={item} {...order.itemProps(item)}>
              <button type="button" {...order.handleProps(item)}>
                =
              </button>
              <input aria-label={`Name of ${item}`} />
            </li>
          ))}
        </ul>
      ))}
      <button type="button" onClick={() => setGroups([{ id: "one", items: ["a", "b"] }])}>
        Shorten
      </button>
      {order.region}
    </main>
  );
}

function apply(groups: readonly DragOrderGroup[], { item, to }: DragOrderMove): DragOrderGroup[] {
  return groups.map((group) => {
    const items = group.items.filter((id) => id !== item);
    if (group.id === to.group) items.splice(to.index, 0, item);
    return { ...group, items };
  });
}

function Nested({ onOuter, onInner }: Record<"onOuter" | "onInner", (item: string) => void>) {
  const outer = useDragOrder({
    groups: [{ id: "one", items: ["a", "b"] }],
    grab: "item",
    itemLabel: (item) => item,
    onMove: ({ item }) => onOuter(item),
  });
  const inner = useDragOrder({
    groups: [{ id: "two", items: ["x", "y"] }],
    grab: "item",
    itemLabel: (item) => item,
    onMove: ({ item }) => onInner(item),
  });
  return (
    <ul data-left="0" {...outer.groupProps("one")}>
      <li data-testid="a" {...outer.itemProps("a")}>
        <ul data-left="0" {...inner.groupProps("two")}>
          <li data-testid="x" {...inner.itemProps("x")} />
          <li data-testid="y" {...inner.itemProps("y")} />
        </ul>
      </li>
      <li data-testid="b" {...outer.itemProps("b")} />
    </ul>
  );
}

const names = (id: string) =>
  [...screen.getByTestId(id).querySelectorAll("li")].map((li) => li.dataset.testid).join("");
const handle = (item: string) => screen.getByRole("button", { name: `Move ${item.toUpperCase()}` });

function pointer(type: string, target: Element | Window, x: number, y: number, more = {}) {
  const event = new MouseEvent(type, {
    ...{ bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1, button: 0 },
    ...more,
  });
  Object.defineProperties(event, {
    pointerId: { value: 1 },
    isPrimary: { value: true },
    pointerType: { value: (more as { pointerType?: string }).pointerType ?? "mouse" },
  });
  act(() => void target.dispatchEvent(event));
  return event;
}
/** Takes hold of an item in its middle by its handle. */
const grab = (item: string, more = {}) => {
  const { left, top, height } = screen.getByTestId(item).getBoundingClientRect();
  pointer("pointerdown", handle(item), left + 10, top + height / 2, more);
};

beforeEach(() => {
  dir = "ltr";
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const { dataset } = this as HTMLElement;
    if (this.localName === "ul") {
      const all = [...this.children].reduce((sum, li) => sum + heightOf(li), 0);
      return new DOMRect(Number(dataset.left), 0, 180, Math.max(all, 40));
    }
    if (this.localName !== "li") return new DOMRect(0, 0, 0, 0);
    let top = 0;
    for (let at = this.previousElementSibling; at; at = at.previousElementSibling) {
      top += heightOf(at);
    }
    const left = Number((this.parentElement as HTMLElement).dataset.left);
    return new DOMRect(left, top, 180, heightOf(this));
  });
});
const heightOf = (li: Element) => tall[(li as HTMLElement).dataset.testid ?? ""] ?? 0;
// The last drag waits 50 ms for its click, and by then the window has to be there still.
afterAll(() => new Promise((done) => setTimeout(done, 80)));

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("moveItem", () => {
  it("takes an item out and puts it in, in a copy", () => {
    const list = ["a", "b", "c"];
    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveItem(list, 2, 0)).toEqual(["c", "a", "b"]);
    expect(moveItem(list, 5, 0)).toEqual(list);
    expect(list).toEqual(["a", "b", "c"]);
  });
});

describe("useDragOrder with a pointer", () => {
  it("moves the item itself, lets the others slide, and tells of one move at the end", () => {
    const onMove = vi.fn();
    render(<Lists onMove={onMove} />);
    grab("a");
    pointer("pointermove", window, 10, 85);
    expect(screen.getByTestId("a").style.transform).toBe("translate(0px, 65px)");
    // The lower edge is at 105: past the middle of b at 60, and not of c at 120.
    expect(order.dragging).toEqual({ item: "a", over: { group: "one", index: 1 } });
    expect(screen.getByTestId("a").hasAttribute("data-dragging")).toBe(true);
    expect(screen.getByTestId("one").hasAttribute("data-over")).toBe(true);
    expect(screen.getByTestId("b").style.transform).toBe("translate(0px, -40px)");
    expect(screen.getByTestId("c").style.transform).toBe("");
    expect(onMove).not.toHaveBeenCalled();
    pointer("pointerup", window, 10, 85);
    expect(onMove).toHaveBeenCalledExactlyOnceWith({
      item: "a",
      from: { group: "one", index: 0 },
      to: { group: "one", index: 1 },
    });
    expect(names("one")).toBe("bacd");
    expect(order.dragging).toBeNull();
    for (const item of ["a", "b", "c", "d"]) {
      expect(screen.getByTestId(item).getAttribute("style") || "").not.toMatch(/transform|z-index/);
    }
  });

  it("goes past a tall item by its middle, and back again", () => {
    render(<Lists />);
    grab("d");
    // The middle of c is at 120, and the upper edge of d 20 above the pointer.
    pointer("pointermove", window, 10, 141);
    expect(order.dragging?.over.index).toBe(3);
    pointer("pointermove", window, 10, 139);
    expect(order.dragging?.over.index).toBe(2);
    expect(screen.getByTestId("c").style.transform).toBe("translate(0px, 40px)");
    pointer("pointermove", window, 10, 145);
    expect(order.dragging?.over.index).toBe(3);
  });

  it("is a click while it hasn't moved, and none after a drag", () => {
    const onClick = vi.fn();
    render(<Lists />);
    handle("a").addEventListener("click", onClick);
    grab("a");
    pointer("pointermove", window, 12, 22);
    pointer("pointerup", window, 12, 22);
    fireEvent.click(handle("a"));
    expect(onClick).toHaveBeenCalledTimes(1);
    grab("a");
    pointer("pointermove", window, 10, 85);
    pointer("pointerup", window, 10, 85);
    fireEvent.click(handle("a"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("calls nothing when it is dropped where it was", () => {
    const onMove = vi.fn();
    render(<Lists onMove={onMove} />);
    grab("a");
    pointer("pointermove", window, 10, 85);
    pointer("pointermove", window, 10, 26);
    pointer("pointerup", window, 10, 26);
    expect(onMove).not.toHaveBeenCalled();
    expect(order.dragging).toBeNull();
  });

  it("is broken off by Escape, a lost pointer, and a list that changes", () => {
    const onMove = vi.fn();
    render(<Lists onMove={onMove} />);
    const drag = () => {
      grab("a");
      pointer("pointermove", window, 10, 85);
      expect(order.dragging).not.toBeNull();
    };
    drag();
    fireEvent.keyDown(handle("a"), { key: "Escape" });
    expect(order.dragging).toBeNull();
    expect(screen.getByTestId("b").style.transform).toBe("");
    pointer("pointerup", window, 10, 85);
    drag();
    pointer("pointercancel", window, 10, 85);
    expect(order.dragging).toBeNull();
    drag();
    fireEvent.click(screen.getByRole("button", { name: "Shorten" }));
    expect(order.dragging).toBeNull();
    pointer("pointerup", window, 10, 85);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("removes every listener when it goes away in mid-drag", () => {
    const counts = new Map<string, number>();
    const count = (by: number) => (type: string) =>
      void counts.set(type, (counts.get(type) ?? 0) + by);
    const add = window.addEventListener.bind(window);
    const remove = window.removeEventListener.bind(window);
    vi.spyOn(window, "addEventListener").mockImplementation((...all) => {
      count(1)(all[0]);
      add(...(all as Parameters<typeof add>));
    });
    vi.spyOn(window, "removeEventListener").mockImplementation((...all) => {
      count(-1)(all[0]);
      remove(...(all as Parameters<typeof remove>));
    });
    const { unmount } = render(<Lists />);
    grab("a");
    pointer("pointermove", window, 10, 85);
    unmount();
    for (const type of ["pointermove", "pointercancel", "keydown", "scroll", "selectstart"]) {
      expect(counts.get(type), type).toBe(0);
    }
  });

  it("takes the whole item with grab item, but not a field in it", () => {
    render(<Lists grab="item" />);
    pointer("pointerdown", screen.getByLabelText("Name of a"), 10, 20);
    pointer("pointermove", window, 10, 85);
    expect(order.dragging).toBeNull();
    pointer("pointerdown", screen.getByTestId("a"), 10, 20);
    pointer("pointermove", window, 10, 85);
    expect(order.dragging?.item).toBe("a");
    pointer("pointerup", window, 10, 85);
  });

  it("leaves an item to a finger that scrolls, until it has rested for 250 ms", () => {
    vi.useFakeTimers();
    render(<Lists grab="item" />);
    const touch = { pointerType: "touch" };
    pointer("pointerdown", screen.getByTestId("a"), 10, 20, touch);
    pointer("pointermove", window, 10, 45, touch);
    act(() => void vi.advanceTimersByTime(400));
    expect(order.dragging).toBeNull();
    pointer("pointerdown", screen.getByTestId("a"), 10, 20, touch);
    act(() => void vi.advanceTimersByTime(260));
    expect(order.dragging?.item).toBe("a");
    // From now on the page must not scroll under the finger.
    const move = new Event("touchmove", { bubbles: true, cancelable: true });
    screen.getByTestId("a").dispatchEvent(move);
    expect(move.defaultPrevented).toBe(true);
    pointer("pointerup", window, 10, 20, touch);
  });

  it("doesn't take the time for a rest in which the page was too busy to hear of the finger", () => {
    vi.useFakeTimers();
    const clock = vi.spyOn(performance, "now").mockReturnValue(0);
    render(<Lists grab="item" />);
    const touch = { pointerType: "touch" };
    const press = () => {
      clock.mockReturnValue(0);
      pointer("pointerdown", screen.getByTestId("a"), 10, 20, touch);
      clock.mockReturnValue(600);
      act(() => void vi.advanceTimersByTime(260));
      expect(order.dragging).toBeNull();
    };
    press();
    pointer("pointermove", window, 10, 45, touch);
    act(() => void vi.advanceTimersByTime(400));
    expect(order.dragging).toBeNull();
    press();
    act(() => void vi.advanceTimersByTime(60));
    expect(order.dragging?.item).toBe("a");
    pointer("pointerup", window, 10, 20, touch);
    clock.mockRestore();
  });

  it("goes to another group, also an empty one, but never to one that refuses", () => {
    const groups: DragOrderGroup[] = [
      { id: "one", items: ["a", "b"] },
      { id: "two", items: ["x", "y"], accepts: (item) => item !== "b" },
      { id: "three", items: [] },
    ];
    render(<Lists groups={groups} />);
    grab("b");
    pointer("pointermove", window, 210, 25);
    expect(order.dragging?.over).toEqual({ group: "one", index: 1 });
    pointer("pointermove", window, 410, 25);
    expect(order.dragging?.over).toEqual({ group: "three", index: 0 });
    pointer("pointerup", window, 410, 25);
    expect(names("three")).toBe("b");
    grab("a");
    pointer("pointermove", window, 210, 50);
    expect(order.dragging?.over).toEqual({ group: "two", index: 1 });
    expect(screen.getByTestId("y").style.transform).toBe("translate(0px, 40px)");
    pointer("pointerup", window, 210, 50);
    expect(names("two")).toBe("xay");
  });

  it("closes the gap in a group that the item only passes on its way to a third", () => {
    const groups: DragOrderGroup[] = [
      { id: "one", items: ["a", "b"] },
      { id: "two", items: ["x", "y"] },
      { id: "three", items: ["d"] },
    ];
    render(<Lists groups={groups} />);
    const at = (item: string) => screen.getByTestId(item).style.transform;
    grab("a");
    pointer("pointermove", window, 210, 5);
    expect([at("x"), at("y")]).toEqual(["translate(0px, 40px)", "translate(0px, 40px)"]);
    pointer("pointermove", window, 410, 5);
    expect([at("x"), at("y"), at("d")]).toEqual(["", "", "translate(0px, 40px)"]);
    pointer("pointermove", window, 210, 50);
    expect([at("x"), at("y"), at("d")]).toEqual(["", "translate(0px, 40px)", ""]);
    pointer("pointerup", window, 210, 50);
    expect(names("two")).toBe("xay");
    expect([at("x"), at("y"), at("d")]).toEqual(["", "", ""]);
  });

  it("does nothing while it is disabled", () => {
    render(<Lists disabled grab="item" />);
    expect((handle("a") as HTMLButtonElement).disabled).toBe(true);
    pointer("pointerdown", screen.getByTestId("a"), 10, 20);
    pointer("pointermove", window, 10, 85);
    expect(order.dragging).toBeNull();
    expect(order.moves("a")).toEqual([]);
  });
});

describe("useDragOrder in an item of another one", () => {
  it("moves only the inner item that was taken, and the outer one by itself", () => {
    const onOuter = vi.fn();
    const onInner = vi.fn();
    render(<Nested onOuter={onOuter} onInner={onInner} />);
    const drag = (item: string) => {
      pointer("pointerdown", screen.getByTestId(item), 10, 20);
      pointer("pointermove", window, 10, 85);
      pointer("pointerup", window, 10, 85);
    };
    drag("x");
    expect(onInner).toHaveBeenCalledExactlyOnceWith("x");
    expect(onOuter).not.toHaveBeenCalled();
    drag("a");
    expect(onOuter).toHaveBeenCalledExactlyOnceWith("a");
    expect(onInner).toHaveBeenCalledTimes(1);
  });
});

describe("useDragOrder with keys and a menu", () => {
  const press = (item: string, key: string) =>
    fireEvent.keyDown(handle(item), { key, altKey: true });

  it("moves one place with Alt and an arrow, and keeps the focus", () => {
    render(<Lists />);
    handle("b").focus();
    press("b", "ArrowDown");
    expect(names("one")).toBe("acbd");
    expect(document.activeElement).toBe(handle("b"));
    press("b", "ArrowUp");
    press("b", "ArrowUp");
    press("b", "ArrowUp");
    expect(names("one")).toBe("bacd");
  });

  it("holds Alt and Left back from the browser, which would leave the page", () => {
    render(<Lists />);
    // fireEvent says false when the default was prevented.
    expect(press("a", "ArrowLeft")).toBe(false);
    expect(fireEvent.keyDown(handle("a"), { key: "ArrowLeft" })).toBe(true);
  });

  it("goes to the next group that takes it with the arrows across", () => {
    const groups: DragOrderGroup[] = [
      { id: "one", items: ["a", "b"] },
      { id: "two", items: ["x"], accepts: () => false },
      { id: "three", items: ["y"] },
    ];
    render(<Lists groups={groups} />);
    handle("b").focus();
    press("b", "ArrowRight");
    expect(names("three")).toBe("yb");
    expect(document.activeElement).toBe(handle("b"));
  });

  it("mirrors left and right from right to left", () => {
    dir = "rtl";
    render(<Lists orientation="horizontal" />);
    press("a", "ArrowLeft");
    expect(names("one")).toBe("bacd");
    press("a", "ArrowRight");
    expect(names("one")).toBe("abcd");
  });

  it("offers the moves that are possible, in other words where asked", () => {
    const groups: DragOrderGroup[] = [
      { id: "one", label: "Today", items: ["a", "b", "c"] },
      { id: "two", label: "Later", items: [] },
      { id: "no", label: "Never", items: [], accepts: () => false },
    ];
    // Without TypeScript's strictest setting, a word may come as undefined.
    const words = { up: "Nach oben", down: undefined } as unknown as Partial<DragOrderLabels>;
    render(<Lists groups={groups} labels={words} />);
    const offered = (item: string) => order.moves(item).map(({ label }) => label);
    expect(offered("a")).toEqual(["Move down", "Move to the end", "Move to Later"]);
    expect(offered("b")).toEqual(["Nach oben", "Move down", "Move to Later"]);
    expect(offered("c")).toEqual(["Nach oben", "Move to the start", "Move to Later"]);
    act(() =>
      order
        .moves("c")
        .find(({ key }) => key === "start")
        ?.run(),
    );
    expect(names("one")).toBe("cab");
    act(() =>
      order
        .moves("a")
        .find(({ key }) => key === "group:two")
        ?.run(),
    );
    expect(names("two")).toBe("a");
  });

  it("tells screen readers of a move that was made, and not of one that was refused", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Lists />);
    press("a", "ArrowDown");
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("status").textContent).toBe("A, moved to position 2 of 4");
    unmount();
    render(<Lists stubborn />);
    press("a", "ArrowDown");
    act(() => void vi.advanceTimersByTime(600));
    expect(screen.getByRole("status").textContent).toBe("");
  });
});
