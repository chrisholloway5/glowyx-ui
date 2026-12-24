import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { triggerResize } from "../../test/observers.js";
import { type UseScrollRestoreOptions, useScrollRestore } from "./use-scroll-restore.js";

const HEIGHT = 100;
/** How long the content of the area is. jsdom lays nothing out. */
let total = 1000;

/** The browser's history, as far as the hook asks. */
class FakeNavigation extends EventTarget {
  currentEntry: { key: string } | null = { key: "first" };
  go(key: string) {
    this.currentEntry = { key };
    this.dispatchEvent(new Event("currententrychange"));
  }
}
let browser: FakeNavigation;

const area = () => screen.getByRole("region");

function moveTo(element: Element, top: number) {
  element.scrollTop = Math.min(Math.max(0, total - HEIGHT), Math.max(0, top));
  element.dispatchEvent(new Event("scroll"));
}
const scroll = (top: number) => act(() => moveTo(area(), top));

/** The content gets another length. A browser cuts the position at once, and says so in the next frame. */
function resize(length: number) {
  total = length;
  const element = area();
  const most = Math.max(0, total - HEIGHT);
  const cut = element.scrollTop > most;
  if (cut) element.scrollTop = most;
  act(() => {
    triggerResize(element.firstElementChild as Element);
    if (cut) element.dispatchEvent(new Event("scroll"));
  });
}

beforeEach(() => {
  // Here and not at the end: what is still on the page then is stored after that.
  sessionStorage.clear();
  total = 1000;
  browser = new FakeNavigation();
  vi.stubGlobal("navigation", browser);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => HEIGHT);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => total);
  Element.prototype.scrollTo = function (this: Element, options?: ScrollToOptions) {
    moveTo(this, options?.top ?? 0);
  } as Element["scrollTo"];
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Reflect.deleteProperty(Element.prototype, "scrollTo");
  history.replaceState(null, "", "/");
});

function Area({ children = "Mail", ...options }: UseScrollRestoreOptions & { children?: string }) {
  const ref = useRef<HTMLElement>(null);
  useScrollRestore(ref, options);
  return (
    <section ref={ref} aria-label="Mail">
      <p>{children}</p>
    </section>
  );
}

describe("useScrollRestore", () => {
  it("restores on Back, and starts at the top for a new link", () => {
    // Each page has an area of its own.
    const { rerender } = render(<Area key="inbox" />);
    scroll(400);
    act(() => browser.go("second"));
    rerender(<Area key="letter" />);
    expect(area().scrollTop).toBe(0);
    scroll(150);
    act(() => browser.go("first"));
    rerender(<Area key="inbox" />);
    expect(area().scrollTop).toBe(400);
    act(() => browser.go("second"));
    rerender(<Area key="letter" />);
    expect(area().scrollTop).toBe(150);
  });

  it("does the same in an area that stays while its content changes", () => {
    render(<Area />);
    scroll(400);
    act(() => browser.go("second"));
    expect(area().scrollTop).toBe(0);
    act(() => browser.go("first"));
    expect(area().scrollTop).toBe(400);
  });

  it("takes the visit from a router, and then doesn't ask the browser", () => {
    const { rerender } = render(<Area entry="k1" />);
    scroll(300);
    act(() => browser.go("second"));
    expect(area().scrollTop).toBe(300);
    rerender(<Area entry="k2" />);
    expect(area().scrollTop).toBe(0);
    rerender(<Area entry="k1" />);
    expect(area().scrollTop).toBe(300);
  });

  it("does nothing without a name for the visit", () => {
    vi.stubGlobal("navigation", undefined);
    const { rerender } = render(<Area key="1" />);
    scroll(300);
    rerender(<Area key="2" />);
    expect(area().scrollTop).toBe(0);
    expect(sessionStorage).toHaveLength(0);
  });

  it("waits for content that comes late", () => {
    const { rerender } = render(<Area key="1" />);
    scroll(400);
    total = 100;
    rerender(<Area key="2" />);
    expect(area().scrollTop).toBe(0);
    resize(300);
    expect(area().scrollTop).toBe(200);
    resize(900);
    expect(area().scrollTop).toBe(400);
    // Another page takes the place of what was there, short at first.
    resize(150);
    expect(area().scrollTop).toBe(50);
    resize(900);
    expect(area().scrollTop).toBe(400);
  });

  it("isn't stored half way", () => {
    const { rerender } = render(<Area key="1" />);
    scroll(400);
    total = 300;
    rerender(<Area key="2" />);
    expect(area().scrollTop).toBe(200);
    rerender(<Area key="3" />);
    resize(900);
    expect(area().scrollTop).toBe(400);
  });

  it("waits until ready", () => {
    const { rerender } = render(<Area key="1" />);
    scroll(400);
    rerender(<Area key="2" ready={false} />);
    expect(area().scrollTop).toBe(0);
    rerender(<Area key="2" ready />);
    expect(area().scrollTop).toBe(400);
  });

  it("stops waiting when the reader scrolls, and after three seconds", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Area key="1" />);
    scroll(400);
    total = 300;
    rerender(<Area key="2" />);
    scroll(120);
    resize(900);
    expect(area().scrollTop).toBe(120);

    scroll(400);
    total = 300;
    rerender(<Area key="3" />);
    act(() => vi.advanceTimersByTime(3000));
    resize(900);
    expect(area().scrollTop).toBe(200);
  });

  it("takes a jump to the very end for the reader's own", () => {
    const { rerender } = render(<Area key="1" />);
    scroll(400);
    rerender(<Area key="2" />);
    scroll(900);
    resize(1200);
    expect(area().scrollTop).toBe(900);
  });

  it("leaves the place of an address with a hash alone", () => {
    render(<Area />);
    scroll(400);
    history.replaceState(null, "", "/#prices");
    act(() => browser.go("second"));
    expect(area().scrollTop).toBe(400);
    // A router's address isn't a place on the page.
    history.replaceState(null, "", "/#/letters");
    act(() => browser.go("third"));
    expect(area().scrollTop).toBe(0);
  });

  it("goes back to where the reader was, and not to the hash", () => {
    history.replaceState(null, "", "/#prices");
    const { rerender } = render(<Area key="1" />);
    scroll(400);
    rerender(<Area key="2" />);
    expect(area().scrollTop).toBe(400);
  });

  it("tells areas apart, and forgets one that went back to the top", () => {
    const { rerender } = render(<Area key="1" id="list" />);
    scroll(400);
    rerender(<Area key="2" id="detail" />);
    expect(area().scrollTop).toBe(0);
    rerender(<Area key="3" id="list" />);
    expect(area().scrollTop).toBe(400);
    scroll(0);
    rerender(<Area key="4" id="list" />);
    expect(area().scrollTop).toBe(0);
  });

  it("keeps a place for each id that one element takes on", () => {
    const { rerender } = render(<Area id="open" />);
    scroll(400);
    rerender(<Area id="done" />);
    expect(area().scrollTop).toBe(0);
    scroll(150);
    rerender(<Area id="open" />);
    expect(area().scrollTop).toBe(400);
    rerender(<Area id="done" />);
    expect(area().scrollTop).toBe(150);
  });

  it("keeps a place it couldn't reach in time", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Area key="1" />);
    scroll(400);
    total = 300;
    rerender(<Area key="2" />);
    expect(area().scrollTop).toBe(200);
    act(() => vi.advanceTimersByTime(3000));
    total = 1000;
    rerender(<Area key="3" />);
    expect(area().scrollTop).toBe(400);
    // The reader's own place counts, also when it is the first thing that happens.
    total = 300;
    rerender(<Area key="4" />);
    scroll(120);
    total = 1000;
    rerender(<Area key="5" />);
    expect(area().scrollTop).toBe(120);
  });

  it("stores the place when the page is hidden", () => {
    render(<Area />);
    scroll(400);
    window.dispatchEvent(new Event("pagehide"));
    expect(sessionStorage.getItem("glowyx-scroll")).toBe('[["first",{"main":[0,400]}]]');
  });

  it("keeps the last 50 visits", () => {
    render(<Area />);
    for (let i = 0; i < 60; i += 1) {
      scroll(10 + i);
      browser.go(`visit ${i}`);
    }
    const kept = JSON.parse(sessionStorage.getItem("glowyx-scroll") ?? "[]");
    expect(kept).toHaveLength(50);
    expect(kept.at(-1)[0]).toBe("visit 58");
  });

  it("does without storage, and with something else in it", () => {
    sessionStorage.setItem("glowyx-scroll", '[["first",{"main":["x"]}],7]');
    const { rerender } = render(<Area key="1" />);
    expect(area().scrollTop).toBe(0);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    scroll(400);
    rerender(<Area key="2" />);
    expect(area().scrollTop).toBe(0);
  });

  it("can be turned off", () => {
    const { rerender } = render(<Area key="1" enabled={false} />);
    scroll(400);
    rerender(<Area key="2" enabled={false} />);
    expect(area().scrollTop).toBe(0);
    expect(sessionStorage).toHaveLength(0);
  });

  it("works in StrictMode and on a server, and leaves no style behind", () => {
    expect(renderToString(<Area />)).toContain("Mail");
    const { rerender, unmount } = render(<Area key="1" />, { wrapper: StrictMode });
    scroll(400);
    rerender(<Area key="2" />);
    expect(area().scrollTop).toBe(400);
    scroll(200);
    expect(area()).toHaveAttribute("style", "");
    unmount();
  });
});
