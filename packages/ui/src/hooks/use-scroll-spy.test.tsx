import { act, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion, triggerResize } from "../../test/observers.js";
import {
  type UseScrollSpyOptions,
  type UseScrollSpyReturn,
  useScrollSpy,
} from "./use-scroll-spy.js";

/** Where the sections stand in the content, by id: top and height. jsdom lays nothing out. */
let sections: Record<string, [top: number, height: number]> = {};
let scroller: HTMLElement = document.documentElement;
let height = 500;
let total = 0;
/** Where a box that scrolls stands in the window. */
let origin = 0;
/** What the page does with a jump: go there at once, or not yet. */
let jumps = true;

const max = () => Math.max(0, total - height);

function moveTo(top: number) {
  scroller.scrollTop = Math.min(max(), Math.max(0, top));
  const page = scroller === document.documentElement;
  (page ? document : scroller).dispatchEvent(new Event("scroll"));
}

/** The reader scrolls, and a frame goes by. */
function scroll(top: number) {
  act(() => {
    moveTo(top);
    vi.advanceTimersByTime(20);
  });
}

const wait = (time: number) => act(() => vi.advanceTimersByTime(time));

const scrollTo = vi.fn(function (this: HTMLElement, options?: ScrollToOptions) {
  if (jumps) moveTo(options?.top ?? 0);
});

beforeEach(() => {
  vi.useFakeTimers();
  // A page of 500 px windows: three long sections, and three short ones at its end.
  sections = {
    a: [100, 600],
    b: [700, 600],
    c: [1300, 600],
    d: [1900, 60],
    e: [1960, 60],
    f: [2020, 60],
  };
  scroller = document.documentElement;
  height = 500;
  total = 2080;
  origin = 0;
  jumps = true;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (this === scroller && this !== document.documentElement) {
      return new DOMRect(0, origin, 300, height);
    }
    const [top, size] = sections[this.id] ?? [0, total];
    return new DOMRect(0, origin + top - scroller.scrollTop, 300, size);
  });
  vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) {
    return (this.id in sections ? [new DOMRect()] : []) as unknown as DOMRectList;
  });
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(() => height);
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(() => total);
  Element.prototype.scrollTo = scrollTo as unknown as Element["scrollTo"];
});

afterEach(() => {
  vi.restoreAllMocks();
  scrollTo.mockClear();
  Reflect.deleteProperty(Element.prototype, "scrollTo");
  document.documentElement.scrollTop = 0;
  document.documentElement.removeAttribute("style");
  history.replaceState(null, "", "/");
  vi.useRealTimers();
});

const ids = ["a", "b", "c", "d", "e", "f"];
let spy: UseScrollSpyReturn;

function Links(props: Partial<UseScrollSpyOptions>) {
  spy = useScrollSpy({ ids: [...ids], ...props });
  return <output>{String(spy.active)}</output>;
}

interface PageProps extends Partial<UseScrollSpyOptions> {
  shown?: string[];
  as?: "section" | "h2";
}

function Page({ shown = ids, as: Tag = "section", ...props }: PageProps) {
  return (
    <>
      <Links {...props} />
      <a href="#e">Section e</a>
      {shown.map((id) => (
        <Tag key={id} id={id} aria-label={id} />
      ))}
    </>
  );
}

/** The hook inside the box it follows, whose ref is still empty when the hook's first effect runs. */
function Box() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box}>
      <Page target={box} />
    </div>
  );
}

function Counted({ seen }: { seen: (goTo: UseScrollSpyReturn["goTo"]) => void }) {
  seen(useScrollSpy({ ids: [...ids] }).goTo);
  return null;
}

const active = () => screen.getByRole("status").textContent;

describe("useScrollSpy", () => {
  it("says nothing above the first section, then the last one that was reached", () => {
    render(<Page />);
    expect(active()).toBe("null");
    scroll(99);
    // A zoomed page may stop a fraction short.
    expect(active()).toBe("a");
    scroll(690);
    expect(active()).toBe("a");
    scroll(700);
    expect(active()).toBe("b");
  });

  it("counts from the scroll-padding and a section's own scroll-margin, as a link does", () => {
    document.documentElement.style.setProperty("scroll-padding-top", "calc(10% + 10px)");
    render(<Page />);
    scroll(630);
    expect(active()).toBe("a");
    scroll(640);
    expect(active()).toBe("b");
    scroll(630);
    screen.getByRole("region", { name: "b" }).style.setProperty("scroll-margin-top", "20px");
    scroll(621);
    expect(active()).toBe("b");
  });

  it("takes an offset of its own", () => {
    render(<Page offset={100} />);
    expect(active()).toBe("a");
    scroll(598);
    expect(active()).toBe("a");
    scroll(600);
    expect(active()).toBe("b");
  });

  it("gives each short section its turn at the end of the page", () => {
    render(<Page />);
    const seen = new Set<string | null>();
    for (let top = 1000; top <= 1580; top += 10) {
      scroll(top);
      seen.add(active());
    }
    expect([...seen]).toEqual(["b", "c", "d", "e", "f"]);
    expect(active()).toBe("f");
    // And back again.
    scroll(1000);
    expect(active()).toBe("b");
  });

  it("starts at the offset on a page that scrolls by less than a screen", () => {
    total = 600;
    sections = { a: [0, 200], b: [200, 200], c: [400, 200] };
    render(<Page shown={["a", "b", "c"]} />);
    expect(active()).toBe("a");
    scroll(100);
    expect(active()).toBe("c");
  });

  it("lists what is in view", () => {
    render(<Page />);
    expect(spy.visible).toEqual(["a"]);
    scroll(650);
    expect(spy.visible).toEqual(["a", "b"]);
    scroll(1580);
    expect(spy.visible).toEqual(["c", "d", "e", "f"]);
    // Between the two stands something that isn't in the list.
    act(() => {
      sections = { a: [100, 200], b: [1300, 200] };
    });
    scroll(400);
    expect(spy.visible).toEqual([]);
  });

  it("counts a heading as in view with the text below it", () => {
    sections = { a: [100, 30], b: [1300, 30] };
    render(<Page as="h2" />);
    scroll(400);
    expect(spy.visible).toEqual(["a"]);
    scroll(1500);
    expect(spy.visible).toEqual(["b"]);
  });

  it("keeps the section of goTo while the page scrolls there and after", () => {
    jumps = false;
    render(<Page />);
    act(() => spy.goTo("e"));
    expect(active()).toBe("e");
    // On the way, for longer than any one wait.
    for (const top of [200, 500, 800, 1100, 1400, 1580]) {
      scroll(top);
      expect(active()).toBe("e");
      wait(100);
    }
    wait(1000);
    expect(active()).toBe("e");
    // By its place on the page alone it would be the last one.
    scroll(1570);
    expect(active()).toBe("f");
  });

  it("lets go when the reader turns back on the way, or stops the jump", () => {
    jumps = false;
    render(<Page />);
    act(() => spy.goTo("e"));
    scroll(300);
    expect(active()).toBe("e");
    scroll(250);
    expect(active()).toBe("a");

    act(() => spy.goTo("e"));
    scroll(800);
    expect(active()).toBe("e");
    wait(200);
    expect(active()).toBe("b");
  });

  it("keeps the section when what loads above moves the page", () => {
    render(<Page />);
    act(() => spy.goTo("d"));
    wait(500);
    act(() => {
      for (const place of Object.values(sections)) place[0] += 300;
      total += 300;
    });
    scroll(scroller.scrollTop + 300);
    expect(active()).toBe("d");
  });

  it("scrolls, moves the focus and writes the address in goTo", () => {
    document.documentElement.style.setProperty("scroll-padding-top", "80px");
    render(<Page />);
    const steps = history.length;
    act(() => spy.goTo("b"));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 620, behavior: "smooth" });
    expect(location.hash).toBe("#b");
    expect(history.length).toBe(steps + 1);
    const section = screen.getByRole("region", { name: "b" });
    expect(section).toHaveFocus();
    act(() => section.blur());
    expect(section).not.toHaveAttribute("tabindex");
    // The same again isn't another step.
    act(() => spy.goTo("b"));
    expect(history.length).toBe(steps + 1);
  });

  it("replaces the address, or leaves it alone", () => {
    const { rerender } = render(<Page hash="replace" />);
    const steps = history.length;
    act(() => spy.goTo("b"));
    expect(location.hash).toBe("#b");
    expect(history.length).toBe(steps);
    rerender(<Page hash={false} />);
    act(() => spy.goTo("c"));
    expect(location.hash).toBe("#b");
    act(() => spy.goTo("nowhere"));
    expect(active()).toBe("c");
  });

  it("doesn't glide with reduced motion", () => {
    setReducedMotion(true);
    render(<Page />);
    act(() => spy.goTo("b"));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 700, behavior: "instant" });
  });

  it("keeps the section of a plain link too, but not of one that opens a tab", () => {
    render(<Page />);
    const link = screen.getByRole("link");
    scroll(1000);
    act(() => {
      link.dispatchEvent(new MouseEvent("click", { bubbles: true, ctrlKey: true }));
    });
    expect(active()).toBe("b");
    act(() => {
      link.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    scroll(1580);
    wait(1000);
    expect(active()).toBe("e");
  });

  it("begins with the section in the address, when the page stands there", () => {
    history.replaceState(null, "", "/#d");
    scroller.scrollTop = 1580;
    const { unmount } = render(<Page />);
    expect(active()).toBe("d");
    unmount();
    scroller.scrollTop = 800;
    render(<Page />);
    expect(active()).toBe("b");
  });

  it("finds sections that come late, and forgets those that go", async () => {
    const { rerender } = render(<Page shown={["a"]} />);
    scroll(800);
    expect(active()).toBe("a");
    rerender(<Page shown={["a", "b"]} />);
    await act(async () => {});
    wait(20);
    expect(active()).toBe("b");
    rerender(<Page shown={["a"]} />);
    await act(async () => {});
    wait(20);
    expect(active()).toBe("a");
  });

  it("skips a section that isn't drawn, and looks again when sizes change", () => {
    render(<Page />);
    scroll(800);
    const b = sections.b;
    delete sections.b;
    act(() => triggerResize(document.body));
    wait(20);
    expect(active()).toBe("a");
    if (b) sections.b = b;
    act(() => triggerResize(screen.getByRole("region", { name: "a" })));
    wait(20);
    expect(active()).toBe("b");
  });

  it("follows a box that scrolls, also from inside it", () => {
    origin = 40;
    // Before the first render the box isn't there to be named.
    const { container } = render(<Box />);
    scroller = container.firstElementChild as HTMLElement;
    scroll(700);
    expect(active()).toBe("b");
    act(() => spy.goTo("c"));
    expect(scrollTo.mock.contexts.at(-1)).toBe(scroller);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1300, behavior: "smooth" });
  });

  it("renders again only when the answer changes, and keeps goTo", () => {
    const seen = vi.fn();
    render(
      <>
        <Counted seen={seen} />
        <Page />
      </>,
    );
    scroll(300);
    const before = seen.mock.calls.length;
    scroll(350);
    scroll(400);
    scroll(450);
    expect(seen).toHaveBeenCalledTimes(before);
    expect(new Set(seen.mock.calls.map(([goTo]) => goTo)).size).toBe(1);
  });

  it("hydrates without a difference, and works in StrictMode", async () => {
    scroller.scrollTop = 800;
    const page = (
      <StrictMode>
        <Page />
      </StrictMode>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    expect(container.querySelector("output")).toHaveTextContent("null");
    document.body.append(container);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(container, page));
    expect(active()).toBe("b");
    expect(errors).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });
});
