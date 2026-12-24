import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { useVirtualRows, type VirtualRows, type VirtualRowsOptions } from "./use-virtual-rows.js";

// Where rows really end up is measured in three browsers, in e2e/items/use-virtual-rows.spec.ts.

interface ListProps extends Partial<Omit<VirtualRowsOptions, "scroller" | "getKey">> {
  ids?: number[];
  /** The height each row turns out to have. */
  tall?: number;
  /** In something that opens later, without a render of the list's component. */
  later?: boolean;
}

const upTo = (length: number) => Array.from({ length }, (_, index) => index);

let list: VirtualRows;
let renders = 0;
let show: (open: boolean) => void;

function Later({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  show = setOpen;
  return open ? children : null;
}

function List({ ids = upTo(1000), tall = 40, later, ...options }: ListProps) {
  const scroller = useRef<HTMLDivElement>(null);
  renders += 1;
  list = useVirtualRows({
    count: ids.length,
    getKey: (index) => ids[index] ?? "none",
    estimate: 40,
    scroller,
    ...options,
  });
  const box = (
    <div ref={scroller} data-testid="box">
      <ul style={{ paddingTop: list.before, paddingBottom: list.after }}>
        {list.items.map(({ index, key, gap, measure }) => (
          <li key={key} ref={measure} data-gap={gap} data-tall={tall}>
            {ids[index]}
          </li>
        ))}
      </ul>
    </div>
  );
  return later ? <Later>{box}</Later> : box;
}

const drawn = () => screen.queryAllByRole("listitem").map((row) => Number(row.textContent));

describe("useVirtualRows where nothing has a size, as on a server", () => {
  it("draws initialCount rows, with room for the others", () => {
    const html = renderToString(<List initialCount={5} />);
    expect(html.match(/<li/g)).toHaveLength(5);
    expect(html).toContain("padding-top:0");
    expect(html).toContain("padding-bottom:39800px");
  });

  it("draws the last ones when the list starts at its end", () => {
    render(<List initialCount={5} anchor="end" />);
    expect(drawn()).toEqual([995, 996, 997, 998, 999]);
    expect(list).toMatchObject({ before: 39_800, after: 0, atEnd: true });
  });

  it("wakes up from the server's HTML without a difference", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(<List />);
    const root = await act(async () => hydrateRoot(box, <List />));
    expect(drawn()).toEqual(upTo(20));
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
    error.mockRestore();
  });

  it("does without ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    try {
      render(<List />);
      act(() => list.scrollToIndex(500));
      expect(drawn()).toEqual(upTo(20));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("leaves the space between a kept row and the others beside that row", () => {
    render(<List initialCount={3} keep={[10, 500, 10, 1, -1, 1000, 0.5]} />);
    expect(drawn()).toEqual([0, 1, 2, 10, 500]);
    expect(list.items.map(({ start }) => start)).toEqual([0, 40, 80, 400, 20_000]);
    expect(list.items.map(({ gap }) => gap)).toEqual([0, 0, 0, 280, 19_560]);
    expect(list.after).toBe(499 * 40);
  });

  it("asks a function for the height of each row", () => {
    render(<List ids={upTo(4)} initialCount={1} estimate={(index) => 10 * (index + 1)} />);
    expect(list.after).toBe(90);
  });

  it("draws nothing for no rows, also after there were some", () => {
    const { rerender } = render(<List ids={[]} />);
    expect(drawn()).toEqual([]);
    expect(list).toMatchObject({ before: 0, after: 0 });
    act(() => list.scrollToIndex(3));
    rerender(<List ids={upTo(30)} />);
    expect(drawn()).toEqual(upTo(20));
    rerender(<List ids={[]} />);
    expect(drawn()).toEqual([]);
    expect(list).toMatchObject({ before: 0, after: 0 });
  });
});

describe("useVirtualRows in a box of 400px", () => {
  let scroll = 0;
  /** The height of what stands above the list in the box. */
  let above = 0;

  beforeEach(() => {
    scroll = 0;
    above = 0;
    renders = 0;
    const isBox = (element: Element) => (element as HTMLElement).dataset.testid === "box";
    vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
      return isBox(this) ? 400 : 0;
    });
    vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
      const { paddingTop = "0", paddingBottom = "0" } = this.querySelector("ul")?.style ?? {};
      const rows = [...this.querySelectorAll<HTMLElement>("li")];
      const tall = rows.reduce((sum, { dataset }) => sum + Number(dataset.tall), 0);
      return above + Number.parseFloat(paddingTop) + tall + Number.parseFloat(paddingBottom);
    });
    vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(() => scroll);
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return isBox(this) ? 400 : Number(this.dataset.tall ?? 0);
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if (isBox(this)) return new DOMRect(0, 0, 300, 400);
      const row = this as HTMLElement;
      let top = Number.parseFloat(row.parentElement?.style.paddingTop ?? "0") + above - scroll;
      for (let each = row.previousElementSibling; each; each = each.previousElementSibling) {
        top += Number((each as HTMLElement).dataset.tall);
      }
      return new DOMRect(0, top, 300, Number(row.dataset.tall));
    });
    Element.prototype.scrollTo = ((options: ScrollToOptions) => {
      scroll = Math.max(0, options.top ?? 0);
    }) as typeof Element.prototype.scrollTo;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, "scrollTo");
  });

  const scrollTo = (top: number) => {
    scroll = top;
    fireEvent.scroll(screen.getByTestId("box"));
  };

  it("draws the rows in view and six on either side", () => {
    render(<List />);
    expect(drawn()).toEqual(upTo(17));
    scrollTo(4010);
    expect([drawn()[0], drawn().at(-1)]).toEqual([94, 116]);
  });

  it("renders only when other rows come near", () => {
    render(<List overscan={2} />);
    scrollTo(4010);
    const before = renders;
    scrollTo(4030);
    expect(renders).toBe(before);
    scrollTo(4050);
    expect(renders).toBe(before + 1);
  });

  it("moves the box by what a new row above the view is taller than thought", () => {
    render(<List estimate={30} />);
    scrollTo(6000);
    // Row 200 of 30px is at the top. The six above it are drawn, each 10px taller.
    expect(scroll).toBe(6060);
  });

  it("doesn't move at the start for what stands above it, in StrictMode either", () => {
    above = 90;
    render(<List estimate={30} />, { wrapper: StrictMode });
    expect(scroll).toBe(0);
  });

  it("takes a list that comes and goes without a render, as in a dialog", async () => {
    const open = async (value: boolean) => {
      scroll = 0;
      await act(async () => show(value));
    };
    render(<List later />);
    await open(true);
    scrollTo(4010);
    expect([drawn()[0], drawn().at(-1)]).toEqual([94, 116]);
    await open(false);
    await open(true);
    expect(scroll).toBe(0);
    expect(drawn()).toEqual(upTo(17));
    scrollTo(4010);
    expect([drawn()[0], drawn().at(-1)]).toEqual([94, 116]);
  });

  it("moves with rows that are put in front", () => {
    const { rerender } = render(<List />, { wrapper: StrictMode });
    scrollTo(4000);
    rerender(<List ids={[-3, -2, -1, ...upTo(1000)]} />);
    expect(scroll).toBe(4120);
    rerender(<List ids={upTo(1000).slice(50)} />);
    expect(scroll).toBe(2000);
  });

  it("goes by the next row when the first one in view is gone", () => {
    const { rerender } = render(<List />);
    scrollTo(4000);
    rerender(<List ids={upTo(1000).filter((id) => id !== 100)} />);
    expect(scroll).toBe(3960);
  });

  it("follows its end with anchor end", () => {
    const { rerender } = render(<List anchor="end" />);
    expect(drawn().at(-1)).toBe(999);
    rerender(<List anchor="end" ids={upTo(1001)} />);
    expect(drawn().at(-1)).toBe(1000);
    const end = scroll;
    scrollTo(end - 1000);
    expect(list.atEnd).toBe(false);
    rerender(<List anchor="end" ids={upTo(1005)} />);
    expect(scroll).toBe(end - 1000);
  });

  it("hears of a row that changes its height, and stops listening to one that is gone", () => {
    const { unmount } = render(<List />);
    scrollTo(4000);
    const [first] = screen.getAllByRole("listitem") as [HTMLElement];
    first.dataset.tall = "100";
    act(() => triggerResize(first));
    expect(scroll).toBe(4060);
    scrollTo(20_000);
    const watched = [...MockResizeObserver.instances].flatMap(({ elements }) => [...elements]);
    expect(watched).toEqual(
      expect.arrayContaining([screen.getByTestId("box"), ...screen.getAllByRole("listitem")]),
    );
    expect(watched).toHaveLength(1 + drawn().length);
    unmount();
    expect(MockResizeObserver.instances.size).toBe(0);
  });

  it("leaves the scrolling that the app does in the same event alone", () => {
    const { rerender } = render(<List />);
    scrollTo(4000);
    scroll = 0; // The browser's event for it comes later.
    rerender(<List overscan={7} />);
    expect(scroll).toBe(0);
  });

  it("doesn't draw itself to death over rows without a height", () => {
    vi.useFakeTimers();
    try {
      expect(() => render(<List tall={0} estimate={400} />)).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });
});
