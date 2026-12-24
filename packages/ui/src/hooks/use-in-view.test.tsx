import { act, render, screen, waitFor } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MockIntersectionObserver, triggerIntersection } from "../../test/observers.js";
import { type UseInViewOptions, useInView } from "./use-in-view.js";

function Probe() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  return (
    <div ref={ref} data-testid="probe">
      {String(inView)}
    </div>
  );
}

/** A section that shows something else until its element is there, as a page does with a skeleton. */
function Late({
  tag: Tag,
  rootMargin,
  onRender,
}: {
  tag?: "section" | "article";
  rootMargin?: string;
  onRender?: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { rootMargin });
  onRender?.();
  return (
    <>
      <output>{String(inView)}</output>
      {Tag ? <Tag ref={ref} data-testid="late" /> : <p>Loading</p>}
    </>
  );
}

/** Every element that some observer is watching. */
function watched(): Element[] {
  return [...MockIntersectionObserver.instances].flatMap((observer) => [...observer.elements]);
}

describe("useInView", () => {
  it("is false until the element intersects, then true", () => {
    render(<Probe />);
    const el = screen.getByTestId("probe");
    expect(el).toHaveTextContent("false");
    act(() => triggerIntersection(el, true));
    expect(el).toHaveTextContent("true");
    act(() => triggerIntersection(el, false));
    expect(el).toHaveTextContent("false");
  });

  it("returns true when IntersectionObserver is unavailable", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    try {
      render(<Probe />);
      expect(screen.getByTestId("probe")).toHaveTextContent("true");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("disconnects its observer on unmount", () => {
    const disconnect = vi.spyOn(MockIntersectionObserver.prototype, "disconnect");
    const { unmount } = render(<Probe />);
    expect(MockIntersectionObserver.instances.size).toBe(1);
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
    disconnect.mockRestore();
  });

  it("notices an element that mounts after the first render", () => {
    const { rerender } = render(<Late />);
    expect(watched()).toEqual([]);
    rerender(<Late tag="section" />);
    const el = screen.getByTestId("late");
    expect(watched()).toEqual([el]);
    act(() => triggerIntersection(el, true));
    expect(screen.getByRole("status")).toHaveTextContent("true");
  });

  it("follows the ref to another element, and lets the old one go", () => {
    const { rerender } = render(<Late tag="section" />);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    rerender(<Late tag="article" />);
    const el = screen.getByTestId("late");
    expect(el.tagName).toBe("ARTICLE");
    expect(watched()).toEqual([el]);
    expect(MockIntersectionObserver.instances.size).toBe(1);
    // It keeps its word until the new element has been looked at.
    expect(screen.getByRole("status")).toHaveTextContent("true");
    act(() => triggerIntersection(el, false));
    expect(screen.getByRole("status")).toHaveTextContent("false");
  });

  it("says false when the element goes away, and keeps no observer", async () => {
    const { rerender } = render(<Late tag="section" />);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    rerender(<Late />);
    expect(MockIntersectionObserver.instances.size).toBe(0);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("false"));
  });

  it("stays true when the element goes away and is back at once", async () => {
    const { rerender } = render(<Late tag="section" />);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    rerender(<Late />);
    rerender(<Late tag="section" />);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByRole("status")).toHaveTextContent("true");
  });

  it("neither renders again nor observes again while nothing changes", async () => {
    const observe = vi.spyOn(MockIntersectionObserver.prototype, "observe");
    const onRender = vi.fn();
    const { rerender } = render(<Late tag="section" onRender={onRender} />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(onRender).toHaveBeenCalledTimes(1);
    rerender(<Late tag="section" onRender={onRender} />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(onRender).toHaveBeenCalledTimes(2);
    expect(observe).toHaveBeenCalledTimes(1);
    observe.mockRestore();
  });

  it("observes again with a new rootMargin", () => {
    const { rerender } = render(<Late tag="section" rootMargin="0px" />);
    rerender(<Late tag="section" rootMargin="100px" />);
    const observers = [...MockIntersectionObserver.instances];
    expect(observers.map((observer) => observer.rootMargin)).toEqual(["100px"]);
  });

  it("watches once, and still watches, under StrictMode", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>;
    const { unmount } = render(<Late tag="section" />, { wrapper });
    expect(watched()).toEqual([screen.getByTestId("late")]);
    act(() => triggerIntersection(screen.getByTestId("late"), true));
    expect(screen.getByRole("status")).toHaveTextContent("true");
    unmount();
    expect(MockIntersectionObserver.instances.size).toBe(0);
  });

  it("turns true when a server-rendered page wakes up without IntersectionObserver", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(<Probe />);
    try {
      const root = await act(async () => hydrateRoot(box, <Probe />));
      expect(screen.getByTestId("probe")).toHaveTextContent("true");
      act(() => root.unmount());
    } finally {
      box.remove();
      vi.unstubAllGlobals();
    }
  });

  it("starts false on the server, whatever the browser turns out to have", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    try {
      expect(renderToString(<Probe />)).toContain("false");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

/** A box with an element in it, and what the hook says about that. */
function Boxed({
  box = true,
  tag: Tag = "section",
  options,
}: {
  box?: boolean;
  tag?: "section" | "article" | null;
  options?: UseInViewOptions;
}) {
  const ref = useRef<HTMLElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { ...options, root });
  return (
    <>
      <output>{String(inView)}</output>
      {box && <div ref={root} data-testid="box" />}
      {Tag && <Tag ref={ref} data-testid="el" />}
    </>
  );
}

function Optional({
  tag: Tag = "section",
  options,
}: {
  tag?: "section" | "article" | null;
  options: UseInViewOptions;
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, options);
  return (
    <>
      <output>{String(inView)}</output>
      {Tag && <Tag ref={ref} data-testid="el" />}
    </>
  );
}

function Counter() {
  const ref = useRef<HTMLParagraphElement>(null);
  const [times, setTimes] = useState(0);
  useInView(ref, { onInViewChange: (inView) => inView && setTimes(times + 1) });
  return (
    <p ref={ref} data-testid="el">
      {times}
    </p>
  );
}

const answer = () => screen.getByRole("status").textContent;
const onlyObserver = () => [...MockIntersectionObserver.instances][0] as MockIntersectionObserver;

/** Says that `visible` px of an element `height` px high are seen in a window 100 px high. */
function see(visible: number, height: number): void {
  const observer = onlyObserver();
  const box = (height: number) => new DOMRect(0, 0, 50, height);
  const entry = {
    target: screen.getByTestId("el"),
    isIntersecting: visible > 0,
    intersectionRatio: visible / height,
    boundingClientRect: box(height),
    intersectionRect: box(visible),
    rootBounds: new DOMRect(0, 0, 200, 100),
    time: 0,
  };
  act(() => observer.callback([entry], observer));
}

describe("useInView with once", () => {
  it("stops the observer after the first true, and stays true", () => {
    render(<Optional options={{ once: true }} />);
    act(() => triggerIntersection(screen.getByTestId("el"), false));
    expect(watched()).toHaveLength(1);
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    expect(answer()).toBe("true");
    expect(MockIntersectionObserver.instances.size).toBe(0);
  });

  it("stays true when what it waited with gives way to another element, or to none", async () => {
    const options = { once: true };
    const { rerender } = render(<Optional options={options} />);
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    rerender(<Optional options={options} tag="article" />);
    expect(MockIntersectionObserver.instances.size).toBe(0);
    rerender(<Optional options={options} tag={null} />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(answer()).toBe("true");
  });

  it("doesn't take initial for having been seen", () => {
    render(<Optional options={{ once: true, initial: true }} />);
    act(() => triggerIntersection(screen.getByTestId("el"), false));
    expect(answer()).toBe("false");
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    expect(answer()).toBe("true");
    expect(MockIntersectionObserver.instances.size).toBe(0);
  });

  it("watches again when once is taken back", () => {
    const { rerender } = render(<Optional options={{ once: true }} />);
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    rerender(<Optional options={{ once: false }} />);
    act(() => triggerIntersection(screen.getByTestId("el"), false));
    expect(answer()).toBe("false");
  });
});

describe("useInView with amount", () => {
  it("waits for that share of the element", () => {
    render(<Optional options={{ amount: 0.5 }} />);
    see(20, 50);
    expect(answer()).toBe("false");
    see(25, 50);
    expect(answer()).toBe("true");
    see(20, 50);
    expect(answer()).toBe("false");
  });

  it("asks an element taller than the window to fill that share of the window", () => {
    render(<Optional options={{ amount: 0.5 }} />);
    const first = onlyObserver();
    see(1, 1000);
    // Only now is it known how tall it is, and which share to wait for.
    expect(onlyObserver()).not.toBe(first);
    expect(MockIntersectionObserver.instances.size).toBe(1);
    see(40, 1000);
    expect(answer()).toBe("false");
    see(50, 1000);
    expect(answer()).toBe("true");
    const settled = onlyObserver();
    see(60, 1000);
    expect(onlyObserver()).toBe(settled);
  });

  it("sees the whole of an element that lies between two pixels", () => {
    render(<Optional options={{ amount: 1 }} />);
    see(39.7, 40);
    expect(answer()).toBe("true");
  });

  it("keeps an amount within 0 and 1", () => {
    render(<Optional options={{ amount: 50 }} />);
    see(50, 50);
    expect(answer()).toBe("true");
  });

  it("lets go of its observer on unmount, also of the second one", () => {
    const { unmount } = render(<Optional options={{ amount: 0.5 }} />);
    see(1, 1000);
    unmount();
    expect(MockIntersectionObserver.instances.size).toBe(0);
  });
});

describe("useInView with a root", () => {
  it("measures against it", () => {
    render(<Boxed />);
    expect(onlyObserver().root).toBe(screen.getByTestId("box"));
  });

  it("waits for a root that mounts later instead of asking the window", () => {
    const { rerender } = render(<Boxed box={false} />);
    expect(watched()).toEqual([]);
    rerender(<Boxed />);
    expect(onlyObserver().root).toBe(screen.getByTestId("box"));
    expect(watched()).toEqual([screen.getByTestId("el")]);
  });
});

describe("useInView with onInViewChange", () => {
  it("calls the newest one after each change, with the entry, and makes no new observer", () => {
    const observe = vi.spyOn(MockIntersectionObserver.prototype, "observe");
    const [first, second] = [vi.fn(), vi.fn()];
    const { rerender } = render(<Optional options={{ onInViewChange: first }} />);
    act(() => triggerIntersection(screen.getByTestId("el"), false));
    expect(first).not.toHaveBeenCalled();
    rerender(<Optional options={{ onInViewChange: second }} />);
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    expect(first).not.toHaveBeenCalled();
    expect(second.mock.calls).toEqual([
      [true, expect.objectContaining({ target: screen.getByTestId("el") })],
    ]);
    expect(observe).toHaveBeenCalledTimes(1);
    observe.mockRestore();
  });

  it("is called once for one change under StrictMode", () => {
    const onInViewChange = vi.fn();
    render(<Optional options={{ onInViewChange }} />, { wrapper: StrictMode });
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    expect(onInViewChange).toHaveBeenCalledTimes(1);
  });

  it("says false without an entry when the element goes away", async () => {
    const onInViewChange = vi.fn();
    const { rerender } = render(<Optional options={{ onInViewChange }} />);
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    rerender(<Optional options={{ onInViewChange }} tag={null} />);
    await waitFor(() => expect(onInViewChange).toHaveBeenLastCalledWith(false, null));
  });

  it("is called where there is no IntersectionObserver, or what it does would never happen", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    try {
      const onInViewChange = vi.fn();
      render(<Optional options={{ onInViewChange }} />);
      expect(onInViewChange.mock.calls).toEqual([[true, null]]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("may set state", () => {
    render(<Counter />);
    const el = screen.getByTestId("el");
    for (const inView of [true, false, true]) act(() => triggerIntersection(el, inView));
    expect(el).toHaveTextContent("2");
  });
});

describe("useInView with initial", () => {
  it("is what the server draws, until the first look", () => {
    const options = { initial: true, onInViewChange: vi.fn() };
    expect(renderToString(<Optional options={options} />)).toContain("true");
    render(<Optional options={options} />);
    expect(answer()).toBe("true");
    act(() => triggerIntersection(screen.getByTestId("el"), true));
    expect(options.onInViewChange).not.toHaveBeenCalled();
    act(() => triggerIntersection(screen.getByTestId("el"), false));
    expect(answer()).toBe("false");
    expect(options.onInViewChange).toHaveBeenCalledTimes(1);
  });
});
