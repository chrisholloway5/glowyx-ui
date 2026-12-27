import { act, render, screen } from "@testing-library/react";
import { forwardRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { SidewaysScroll, SidewaysScrollItem, type SidewaysScrollProps } from "./sideways-scroll.js";

const boats = ["Petrel", "Heron", "Osprey", "Tern"];
const Row = forwardRef<HTMLElement, Partial<SidewaysScrollProps>>(function Row(
  { label = "Boats", children, ...props },
  ref,
) {
  return (
    <SidewaysScroll ref={ref} label={label} {...props}>
      {children ?? boats.map((boat) => <SidewaysScrollItem key={boat}>{boat}</SidewaysScrollItem>)}
    </SidewaysScroll>
  );
});
const Panel = (props: Partial<SidewaysScrollProps>) => (
  <div data-testid="panel" style={{ overflowY: "scroll" }}>
    <Row {...props} />
  </div>
);

testEffectContract({ slug: "sideways-scroll", render: (props) => <Row {...props} /> });

const root = () => document.querySelector("[data-glowyx-sideways-scroll]") as HTMLElement;
const frame = () => document.querySelector("[data-sideways-scroll-frame]") as HTMLElement;
const track = () => root().firstElementChild as HTMLElement;
const list = () => screen.getByRole("list");
const panel = () => screen.getByTestId("panel");
const tick = () => act(() => void vi.advanceTimersByTime(16));
function scrollTo(top: number) {
  panel().scrollTop = top;
  panel().dispatchEvent(new Event("scroll"));
  tick();
}

describe("Sideways Scroll", () => {
  it("comes from a server as a row that people swipe", () => {
    const html = renderToString(<Row header={<h2>Our boats</h2>} />);
    expect(html).not.toContain("data-moved");
    expect(html).toContain("overflow-x-auto");
    expect(html).not.toMatch(/style="[^"]*height/);
    expect(html).toContain("<h2>Our boats</h2>");
  });

  it("is a named region with a list", () => {
    render(<Row />);
    expect(screen.getByRole("region", { name: "Boats" }).tagName).toBe("SECTION");
    expect(list()).toHaveAttribute("role", "list");
    expect(screen.getAllByRole("listitem")).toHaveLength(4);
  });

  it("leaves the line out", () => {
    const { rerender } = render(<Row />);
    expect(root().querySelector("[aria-hidden=true]")).not.toBeNull();
    rerender(<Row progress={false} />);
    expect(root().querySelector("[aria-hidden=true]")).toBeNull();
  });

  it("takes a gap, and the default for one that is no number", () => {
    const { rerender } = render(<Row gap={8} />);
    expect(list()).toHaveStyle({ gap: "8px" });
    rerender(<Row gap={Number.NaN} />);
    expect(list()).toHaveStyle({ gap: "24px" });
  });

  it("stands empty without items", () => {
    render(<Row>{[]}</Row>);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});

describe("Sideways Scroll with sizes", () => {
  // Four items of 400 with 24 between them, 1,672, in a room of 800. The panel is 600 high and the row 300.
  let fine = true;
  let room = 800;
  beforeEach(() => {
    fine = true;
    room = 800;
    vi.useFakeTimers();
    const before = window.matchMedia;
    vi.spyOn(window, "matchMedia").mockImplementation((query) => {
      const found = before(query);
      if (!query.includes("pointer: fine")) return found;
      return new Proxy(found, {
        get: (target, key) => {
          const value = key === "matches" ? fine : Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    });
    const is = (element: Element, name: string) =>
      element.hasAttribute(`data-sideways-scroll-${name}`);
    const number = (get: (element: HTMLElement) => number) =>
      function (this: Element) {
        return get(this as HTMLElement);
      };
    const spy = (kind: object, key: string, get: (element: HTMLElement) => number) =>
      vi.spyOn(kind as Element, key as "clientHeight", "get").mockImplementation(number(get));
    spy(HTMLElement.prototype, "offsetWidth", (el) =>
      el.tagName === "UL" ? 1672 : is(el, "item") ? 400 : room,
    );
    spy(HTMLElement.prototype, "offsetHeight", (el) => (is(el, "stage") ? 300 : 0));
    spy(HTMLElement.prototype, "offsetLeft", (el) =>
      is(el, "item") ? 424 * [...(el.parentElement?.children ?? [])].indexOf(el) : 0,
    );
    spy(Element.prototype, "clientWidth", () => room);
    spy(Element.prototype, "clientHeight", () => 600);
    spy(Element.prototype, "scrollHeight", () => 5000);
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
      new DOMRect(),
    ] as unknown as DOMRectList);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      if ((this as HTMLElement).dataset.testid === "panel") return new DOMRect(0, 0, 800, 600);
      const top = 1000 - (this.closest("[data-testid=panel]")?.scrollTop ?? 0);
      return new DOMRect(0, top, 800, Number.parseFloat((this as HTMLElement).style.height) || 300);
    });
    Element.prototype.scrollTo = function (this: Element, to: ScrollToOptions) {
      this.scrollTop = to.top ?? 0;
      this.dispatchEvent(new Event("scroll"));
    } as typeof Element.prototype.scrollTo;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, "scrollTo");
  });

  it("makes the page as much longer as the row is too wide", () => {
    render(<Panel />);
    expect(root()).toHaveAttribute("data-moved");
    expect(track()).toHaveStyle({ height: "1172px" });
    // In the middle of 600.
    expect(track().firstElementChild).toHaveStyle({ top: "150px" });
    expect(frame()).not.toHaveAttribute("tabindex");
  });

  it("moves the row with the page, and tells each item once", () => {
    const onIndexChange = vi.fn();
    render(<Panel onIndexChange={onIndexChange} />);
    expect(onIndexChange).not.toHaveBeenCalled();
    scrollTo(850);
    expect(list().style.transform).toMatch(/^translateX\(-?0px\)$/);
    scrollTo(850 + 436);
    expect(list()).toHaveStyle({ transform: "translateX(-436px)" });
    scrollTo(850 + 500);
    scrollTo(850 + 872);
    expect(list()).toHaveStyle({ transform: "translateX(-872px)" });
    scrollTo(4000);
    expect(list()).toHaveStyle({ transform: "translateX(-872px)" });
    expect(onIndexChange.mock.calls).toEqual([[1], [2], [3]]);
  });

  it("goes at another pace, and at its own for one that is no number", () => {
    const { rerender } = render(<Panel pace={2} />);
    expect(track()).toHaveStyle({ height: "736px" });
    rerender(<Panel pace={Number.NaN} />);
    expect(track()).toHaveStyle({ height: "1172px" });
  });

  it("is a row to swipe for a finger, and a stop of the Tab key", () => {
    fine = false;
    render(<Panel />);
    expect(root()).not.toHaveAttribute("data-moved");
    const row = screen.getByRole("group", { name: "Boats" });
    expect(row).toBe(frame());
    expect(row).toHaveAttribute("tabindex", "0");
  });

  it("is one in a narrow place", () => {
    const { rerender } = render(<Panel minWidth={801} />);
    expect(root()).not.toHaveAttribute("data-moved");
    rerender(<Panel minWidth={800} />);
    expect(root()).toHaveAttribute("data-moved");
  });

  it("stands still when everything fits", () => {
    room = 1700;
    render(<Panel />);
    expect(root()).not.toHaveAttribute("data-moved");
    expect(frame()).not.toHaveAttribute("tabindex");
    expect(root().querySelector("[data-sideways-scroll-light]")).toBeNull();
  });

  it("isn't changed under the eyes of somebody who reads what a server sent", async () => {
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(<Panel />);
    (box.firstElementChild as HTMLElement).scrollTop = 900;
    const page = await act(async () => hydrateRoot(box, <Panel />));
    expect(root()).not.toHaveAttribute("data-moved");
    scrollTo(800);
    expect(root()).not.toHaveAttribute("data-moved");
    // Now what follows it is below the edge.
    scrollTo(690);
    expect(root()).toHaveAttribute("data-moved");
    act(() => page.unmount());
    box.remove();
  });
});
