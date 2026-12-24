import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { type UseIsCutOptions, useIsCut } from "./use-is-cut.js";

/**
 * jsdom lays nothing out. Here a letter is 10px wide and a line 20px high, a box is as wide and as high
 * as `data-width` and `data-height` say, and scrollWidth and the like are rounded as in a browser.
 */
const number = (element: Element, name: string) => Number(element.getAttribute(name) ?? 0);
const textWidth = (element: Element) => (element.textContent ?? "").length * 10;
const reads = vi.fn();
let frames: FrameRequestCallback[] = [];

function stub(name: string, get: (this: HTMLElement) => number) {
  Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get });
}

beforeEach(() => {
  reads.mockClear();
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
  stub("clientWidth", function () {
    return Math.round(number(this, "data-width"));
  });
  stub("offsetWidth", function () {
    return Math.round(number(this, "data-width"));
  });
  stub("clientHeight", function () {
    return number(this, "data-height");
  });
  stub("scrollWidth", function () {
    reads();
    return Math.max(Math.round(number(this, "data-width")), Math.round(textWidth(this)));
  });
  stub("scrollHeight", function () {
    return Math.max(number(this, "data-height"), number(this, "data-lines") * 20);
  });
  Element.prototype.getBoundingClientRect = function () {
    return new DOMRect(0, 0, number(this, "data-width"), number(this, "data-height"));
  };
  Element.prototype.getClientRects = function () {
    const shown = !this.hasAttribute("hidden");
    return (shown ? [this.getBoundingClientRect()] : []) as unknown as DOMRectList;
  };
  Range.prototype.getBoundingClientRect = function () {
    return new DOMRect(0, 0, textWidth(this.startContainer as Element), 20);
  };
  Range.prototype.getClientRects = function () {
    const lines = number(this.startContainer as Element, "data-lines");
    return Array.from(
      { length: lines },
      (_, i) => new DOMRect(0, i * 20, 10, 20),
    ) as unknown as DOMRectList;
  };
});

const { getBoundingClientRect, getClientRects } = Element.prototype;
afterEach(() => {
  for (const name of [
    "clientWidth",
    "offsetWidth",
    "clientHeight",
    "scrollWidth",
    "scrollHeight",
  ]) {
    Reflect.deleteProperty(HTMLElement.prototype, name);
  }
  Object.assign(Element.prototype, { getBoundingClientRect, getClientRects });
  Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
  Reflect.deleteProperty(Range.prototype, "getClientRects");
  vi.unstubAllGlobals();
});

interface ProbeProps extends UseIsCutOptions {
  text?: string;
  width?: number;
  height?: number;
  lines?: number;
  hidden?: boolean;
  onRender?: () => void;
}

function Probe({
  text = "0123456789",
  width = 100,
  height = 20,
  lines = 1,
  hidden,
  onRender,
  ...options
}: ProbeProps) {
  const { ref, cut } = useIsCut(options);
  onRender?.();
  return (
    <p
      ref={ref}
      data-testid="text"
      data-cut={cut}
      data-width={width}
      data-height={height}
      data-lines={lines}
      hidden={hidden}
    >
      {text}
    </p>
  );
}

/** Both on one element, joined in a function that is a new one at every render. */
function Twice({ onRender }: { onRender: () => void }) {
  const wide = useIsCut({ axis: "inline" });
  const high = useIsCut({ axis: "block" });
  onRender();
  return (
    <p
      ref={(element) => {
        wide.ref(element);
        high.ref(element);
      }}
      data-testid="text"
      data-width={50}
      data-height={20}
      data-lines={1}
    >
      0123456789 {String(wide.cut)} {String(high.cut)}
    </p>
  );
}

function Swap({ tag: Tag }: { tag?: "p" | "h2" }) {
  const { ref, cut } = useIsCut();
  return (
    <>
      <output>{String(cut)}</output>
      {Tag && (
        <Tag ref={ref} data-testid="text" data-width={50} data-height={20} data-lines={1}>
          0123456789
        </Tag>
      )}
    </>
  );
}

const text = () => screen.getByTestId("text");
const isCut = () => text().dataset.cut === "true";
/** What an observer says as soon as it is given an element. */
const resize = () => act(() => triggerResize(text()));
const nextFrame = () =>
  act(() => {
    for (const callback of frames.splice(0)) callback(0);
  });

it("isn't cut when the text fits exactly", () => {
  render(<Probe />);
  expect(isCut()).toBe(false);
  resize();
  expect(isCut()).toBe(false);
});

it("is cut when half a pixel is missing, which scrollWidth doesn't show", () => {
  render(<Probe width={99.5} />);
  resize();
  expect(text().scrollWidth - text().clientWidth).toBe(0);
  expect(isCut()).toBe(true);
});

it("notices a box that changes its size", () => {
  render(<Probe />);
  resize();
  text().dataset.width = "60";
  resize();
  expect(isCut()).toBe(true);
  text().dataset.width = "200";
  resize();
  expect(isCut()).toBe(false);
});

it("notices another text in the same box, in the next frame", () => {
  const { rerender } = render(<Probe />);
  resize();
  rerender(<Probe text="0123456789 and more" />);
  expect(isCut()).toBe(false);
  nextFrame();
  expect(isCut()).toBe(true);
});

it("looks at the lines for a text that wraps, and only as far as it is asked to", () => {
  const { rerender } = render(<Probe text="012" lines={3} height={40} />);
  resize();
  expect(isCut()).toBe(true);
  rerender(<Probe text="012" lines={3} height={40} axis="inline" />);
  resize();
  expect(isCut()).toBe(false);
  rerender(<Probe text="0123456789 and more" axis="block" />);
  resize();
  expect(isCut()).toBe(false);
});

// Letters are taller than a line of 1.05, so scrollHeight is a little more than the box with nothing cut.
it("doesn't take letters that stick out of a tight line for a line that is cut", () => {
  render(<Probe height={17} />);
  resize();
  expect(text().scrollHeight).toBeGreaterThan(text().clientHeight);
  expect(isCut()).toBe(false);
});

it("waits for an element that isn't shown yet", () => {
  const { rerender } = render(<Probe width={50} hidden />);
  resize();
  expect(isCut()).toBe(false);
  rerender(<Probe width={50} />);
  resize();
  expect(isCut()).toBe(true);
});

it("measures nothing while it is disabled, and has the last answer at once afterwards", async () => {
  const { rerender } = render(<Probe width={50} />);
  resize();
  expect(isCut()).toBe(true);
  rerender(<Probe width={50} disabled />);
  await act(async () => {});
  expect(isCut()).toBe(false);
  expect(MockResizeObserver.instances.size).toBe(0);
  rerender(<Probe width={50} />);
  expect(isCut()).toBe(true);
});

it("renders again only when the answer is another one", () => {
  const onRender = vi.fn();
  render(<Probe onRender={onRender} />);
  resize();
  resize();
  expect(onRender).toHaveBeenCalledTimes(1);
  text().dataset.width = "50";
  resize();
  resize();
  expect(onRender).toHaveBeenCalledTimes(2);
});

it("measures again when a font arrives", () => {
  const fonts = new EventTarget();
  vi.stubGlobal("document", Object.assign(document, { fonts }));
  try {
    const { unmount } = render(<Probe />);
    resize();
    text().dataset.width = "80";
    act(() => fonts.dispatchEvent(new Event("loadingdone")));
    nextFrame();
    expect(isCut()).toBe(true);
    unmount();
    fonts.dispatchEvent(new Event("loadingdone"));
    expect(frames).toHaveLength(0);
  } finally {
    Reflect.deleteProperty(document, "fonts");
  }
});

it("measures again when the page is zoomed, and not at every other change of the window", () => {
  render(<Probe />);
  resize();
  act(() => window.dispatchEvent(new Event("resize")));
  expect(frames).toHaveLength(0);
  vi.stubGlobal("devicePixelRatio", 1.25);
  text().dataset.width = "99.5";
  act(() => window.dispatchEvent(new Event("resize")));
  nextFrame();
  expect(isCut()).toBe(true);
});

it("shares one observer and one frame between two hundred texts", () => {
  const many = (words: string) => (
    <div>
      {Array.from({ length: 200 }, (_, i) => (
        <Probe key={String(i)} text={words} />
      ))}
    </div>
  );
  const { rerender, unmount } = render(many("short"));
  expect(MockResizeObserver.instances.size).toBe(1);
  const [observer] = MockResizeObserver.instances;
  expect(observer?.elements.size).toBe(200);
  // The observer reports each as soon as it is given it, so nobody asks for a frame.
  expect(frames).toHaveLength(0);
  rerender(many("a longer one"));
  expect(frames).toHaveLength(1);
  nextFrame();
  expect(reads).toHaveBeenCalledTimes(200);
  expect(screen.getAllByTestId("text").every((each) => each.dataset.cut === "true")).toBe(true);
  unmount();
  expect(MockResizeObserver.instances.size).toBe(0);
});

it("lets two hooks watch one element, each in its own way", () => {
  const onRender = vi.fn();
  render(<Twice onRender={onRender} />);
  const settle = () => {
    for (let i = 0; i < 4; i += 1) {
      resize();
      nextFrame();
    }
  };
  settle();
  expect(text()).toHaveTextContent("true false");
  const renders = onRender.mock.calls.length;
  settle();
  expect(onRender).toHaveBeenCalledTimes(renders);
});

it("follows an element that is replaced, and lets the old one go", async () => {
  const { rerender } = render(<Swap tag="p" />);
  resize();
  expect(screen.getByRole("status")).toHaveTextContent("true");
  rerender(<Swap tag="h2" />);
  const [observer] = MockResizeObserver.instances;
  expect([...(observer?.elements ?? [])]).toEqual([screen.getByRole("heading")]);
  resize();
  rerender(<Swap />);
  await act(async () => {});
  expect(screen.getByRole("status")).toHaveTextContent("false");
});

it("works in StrictMode, without a ResizeObserver and on a server", () => {
  expect(renderToString(<Probe width={50} />)).toContain('data-cut="false"');
  vi.stubGlobal("ResizeObserver", undefined);
  render(
    <StrictMode>
      <Probe width={50} />
    </StrictMode>,
  );
  nextFrame();
  expect(isCut()).toBe(true);
});
