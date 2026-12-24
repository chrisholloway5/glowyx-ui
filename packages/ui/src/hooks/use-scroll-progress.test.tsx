import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { triggerResize } from "../../test/observers.js";
import { type ScrollProgressOptions, useScrollProgress } from "./use-scroll-progress.js";

type OnProgress = (progress: number, offset: number) => void;

function Item({
  name = "item",
  onProgress,
  ...options
}: ScrollProgressOptions & { name?: string; onProgress: OnProgress }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useScrollProgress(ref, onProgress, options);
  return <p ref={ref} data-testid={name} />;
}

/** Where each element begins in its scroller's content. All are 100px, as is the view. */
let tops: Record<string, number>;
const area = () => screen.getByTestId("area");
const frame = () => act(() => vi.advanceTimersByTime(16));

function scrollTo(to: number) {
  area().scrollTop = to;
  area().dispatchEvent(new Event("scroll"));
}

const Area = ({ children }: { children?: React.ReactNode }) => (
  <div data-testid="area" style={{ overflowY: "scroll" }}>
    {children}
  </div>
);

/** Two items, of which the first takes both away at half the way. */
function Both({ onCall }: { onCall: (name: string) => void }) {
  const [shown, setShown] = useState(true);
  if (!shown) return <Area />;
  return (
    <Area>
      <Item
        name="a"
        onProgress={(progress) => {
          onCall("a");
          if (progress === 0.5) act(() => setShown(false));
        }}
      />
      <Item name="b" onProgress={() => onCall("b")} />
    </Area>
  );
}

beforeEach(() => {
  tops = { item: 200 };
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
    new DOMRect(),
  ] as unknown as DOMRectList);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const top = tops[(this as HTMLElement).dataset.testid ?? ""];
    return new DOMRect(0, top === undefined ? 0 : top - area().scrollTop, 100, 100);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useScrollProgress", () => {
  it("says where the element is at once, then once a frame", () => {
    const onProgress = vi.fn<OnProgress>();
    tops.item = 50;
    render(<Item onProgress={onProgress} />, { wrapper: Area });
    expect(onProgress.mock.calls).toEqual([[0.25, 0]]);
    scrollTo(10);
    scrollTo(50);
    expect(onProgress).toHaveBeenCalledTimes(1);
    frame();
    expect(onProgress.mock.calls).toEqual([
      [0.25, 0],
      [0.5, 50],
    ]);
  });

  it("ends on exactly 1 and 0 when it is passed in one frame", () => {
    const onProgress = vi.fn<OnProgress>();
    render(<Item onProgress={onProgress} />, { wrapper: Area });
    scrollTo(5000);
    frame();
    expect(onProgress).toHaveBeenLastCalledWith(1, 5000);
    scrollTo(0);
    frame();
    expect(onProgress).toHaveBeenLastCalledWith(0, 0);
    expect(onProgress).toHaveBeenCalledTimes(3);
  });

  it("is quiet while nothing scrolls and while the element is away", () => {
    const onProgress = vi.fn<OnProgress>();
    render(<Item onProgress={onProgress} />, { wrapper: Area });
    act(() => vi.advanceTimersByTime(500));
    scrollTo(20);
    frame();
    scrollTo(60);
    frame();
    expect(onProgress).toHaveBeenCalledTimes(1);
  });

  it("goes on for an element that is stuck in the view", () => {
    const onProgress = vi.fn<OnProgress>();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 100, 100),
    );
    render(<Item onProgress={onProgress} />, { wrapper: Area });
    scrollTo(30);
    frame();
    expect(onProgress.mock.calls).toEqual([
      [0.5, 0],
      [0.5, 30],
    ]);
  });

  it("counts between from and to, and starts anew when they change", () => {
    const onProgress = vi.fn<OnProgress>();
    tops.item = 50;
    const { rerender } = render(<Item onProgress={onProgress} to="center" />, { wrapper: Area });
    expect(onProgress).toHaveBeenLastCalledWith(0.5, 0);
    rerender(<Item onProgress={onProgress} to={0.25} />);
    expect(onProgress).toHaveBeenLastCalledWith(1, 0);
  });

  it("adds one listener for ten, and takes it away with the last", () => {
    const add = vi.spyOn(HTMLDivElement.prototype, "addEventListener");
    const remove = vi.spyOn(HTMLDivElement.prototype, "removeEventListener");
    // React has listeners of its own, on the root.
    const scrolls = ({ mock }: { mock: { calls: unknown[][]; contexts: unknown[] } }) =>
      mock.calls.filter(([type], i) => type === "scroll" && mock.contexts[i] === area()).length;
    const onProgress = vi.fn<OnProgress>();
    const items = (count: number) =>
      Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: they are only added at the end
        <Item key={i} name={`item-${i}`} onProgress={onProgress} />
      ));
    const { rerender } = render(<Area>{items(10)}</Area>);
    expect(scrolls(add)).toBe(1);
    rerender(<Area>{items(1)}</Area>);
    expect(scrolls(remove)).toBe(0);
    rerender(<Area />);
    expect(scrolls(remove)).toBe(1);
  });

  it("measures all before anybody writes", () => {
    const order: string[] = [];
    const items = ["a", "b"].map((name) => (
      <Item key={name} name={name} onProgress={() => order.push(`write ${name}`)} />
    ));
    tops = { a: 50, b: 60 };
    render(<Area>{items}</Area>);
    const measure = vi.mocked(Element.prototype.getBoundingClientRect).getMockImplementation();
    vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(function (this: Element) {
      const name = (this as HTMLElement).dataset.testid ?? "";
      if (name !== "area") order.push(`read ${name}`);
      return measure?.call(this) as DOMRect;
    });
    order.length = 0;
    scrollTo(10);
    frame();
    expect(order).toEqual(["read a", "read b", "write a", "write b"]);
  });

  it("uses a new callback without attaching again", () => {
    const [first, second] = [vi.fn<OnProgress>(), vi.fn<OnProgress>()];
    tops.item = 50;
    const { rerender } = render(<Item onProgress={first} />, { wrapper: Area });
    rerender(<Item onProgress={second} />);
    expect(second).not.toHaveBeenCalled();
    scrollTo(50);
    frame();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second.mock.calls).toEqual([[0.5, 50]]);
  });

  it("can be unmounted by a callback, its own or a neighbour's", () => {
    const calls: string[] = [];
    tops = { a: 50, b: 50 };
    render(<Both onCall={(name) => calls.push(name)} />);
    calls.length = 0;
    area().scrollTop = 50;
    area().dispatchEvent(new Event("scroll"));
    vi.advanceTimersByTime(16);
    expect(calls).toEqual(["a"]);
    expect(screen.queryByTestId("a")).toBeNull();
  });

  it("keeps the others going when a callback throws", () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const onProgress = vi.fn<OnProgress>();
    tops = { a: 50, b: 50 };
    const bad = (progress: number) => {
      if (progress === 0.5) throw new Error("no");
    };
    render(
      <Area>
        <Item name="a" onProgress={bad} />
        <Item name="b" onProgress={onProgress} />
      </Area>,
    );
    scrollTo(50);
    frame();
    expect(report).toHaveBeenCalledTimes(1);
    expect(onProgress).toHaveBeenLastCalledWith(0.5, 50);
    vi.unstubAllGlobals();
  });

  it("measures again when something above grows", () => {
    const onProgress = vi.fn<OnProgress>();
    tops.item = 50;
    render(<Item onProgress={onProgress} />, { wrapper: Area });
    tops.item = 0;
    act(() => triggerResize(screen.getByTestId("item")));
    frame();
    expect(onProgress).toHaveBeenLastCalledWith(0.5, 0);
  });

  it("follows the page, and a box inside it once that scrolls", () => {
    const onProgress = vi.fn<OnProgress>();
    vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(900);
    tops.item = 50;
    render(
      <div data-testid="area" style={{ overflowY: "auto" }}>
        <Item onProgress={onProgress} />
      </div>,
    );
    onProgress.mockClear();
    vi.spyOn(area(), "scrollHeight", "get").mockReturnValue(500);
    scrollTo(50);
    frame();
    expect(onProgress.mock.calls).toEqual([[0.5, 50]]);
  });

  it("does nothing while disabled", () => {
    const onProgress = vi.fn<OnProgress>();
    tops.item = 50;
    const { rerender } = render(<Item disabled onProgress={onProgress} />, { wrapper: Area });
    scrollTo(10);
    frame();
    expect(onProgress).not.toHaveBeenCalled();
    rerender(<Item onProgress={onProgress} />);
    expect(onProgress).toHaveBeenCalledTimes(1);
  });

  it("works in StrictMode and on a server", () => {
    const onProgress = vi.fn<OnProgress>();
    const tree = (
      <StrictMode>
        <Area>
          <Item onProgress={onProgress} />
        </Area>
      </StrictMode>
    );
    renderToString(tree);
    expect(onProgress).not.toHaveBeenCalled();
    const { unmount } = render(tree);
    onProgress.mockClear();
    scrollTo(200);
    unmount();
    frame();
    expect(onProgress).not.toHaveBeenCalled();
  });
});
