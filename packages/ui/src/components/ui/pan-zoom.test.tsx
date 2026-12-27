import { act, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import { createRef, forwardRef, type RefAttributes, StrictMode, useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { setReducedMotion, triggerResize } from "../../../test/observers.js";
import {
  PanZoom,
  type PanZoomActions,
  PanZoomContent,
  type PanZoomContentProps,
  PanZoomControls,
  type PanZoomControlsProps,
  PanZoomMinimap,
  type PanZoomMinimapProps,
  type PanZoomProps,
} from "./pan-zoom.js";

type View = NonNullable<PanZoomProps["view"]>;

/** A plan of 800 by 400 in a frame of 400 by 200: at a zoom of 1 it is 400 by 200. */
const Plan = forwardRef<
  HTMLElement,
  Omit<Partial<PanZoomProps>, "content"> & {
    content?: Partial<PanZoomContentProps> & RefAttributes<HTMLElement>;
    controls?: PanZoomControlsProps | null;
    minimap?: PanZoomMinimapProps;
  }
>(function Plan({ content, controls = {}, minimap, children, ...props }, ref) {
  return (
    <PanZoom ref={ref} label="Plan" locale="en-US" {...props}>
      <PanZoomContent width={800} height={400} {...content}>
        {content?.children ?? <img src="/plan.png" alt="Six rooms" />}
      </PanZoomContent>
      {controls && <PanZoomControls {...controls} />}
      {minimap && <PanZoomMinimap {...minimap} />}
      {children}
    </PanZoom>
  );
});

/** Somebody who keeps the view, and lets it grow to less than 3. */
function Kept() {
  const [view, setView] = useState<View>({ x: 0.5, y: 0.5, zoom: 2 });
  return <Plan view={view} onViewChange={(next) => next.zoom < 3 && setView(next)} />;
}

function Room({ draw }: { draw: () => void }) {
  draw();
  return <span>Room</span>;
}

const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot="pan-zoom${name && `-${name}`}"]`) as HTMLElement;
const button = (name: string) => screen.getByRole("button", { name });
const names = (part = "controls") =>
  within(slot(part))
    .queryAllByRole("button")
    .map((each) => each.getAttribute("aria-label"));
const isOff = (name: string) => button(name).getAttribute("aria-disabled") === "true";
const level = () => slot("level").textContent;
const transform = () => slot("content").style.transform;
const said = () => slot("").querySelector("[data-slot=announcer]")?.textContent;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** Until every glide has arrived and the level has been said. */
const settle = () => wait(1000);
const resize = (width = 400, height = 200) =>
  act(() => triggerResize(slot("frame"), width, height));

function setup(props: Parameters<typeof Plan>[0] = {}) {
  const page = render(<Plan {...props} />);
  resize();
  return page;
}

beforeEach(() => {
  vi.useFakeTimers();
  setReducedMotion(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  setReducedMotion(false);
});

describe("PanZoom", () => {
  it("is a named frame that says its keys, with a group of buttons beside it", async () => {
    setup({ minimap: {} });
    const frame = screen.getByRole("group", { name: "Plan" });
    expect(frame).toHaveAccessibleDescription(
      "Arrow keys move it, plus and minus zoom, 0 shows all of it.",
    );
    expect(frame).toHaveAttribute("tabindex", "0");
    expect(frame).toContainElement(screen.getByRole("img", { name: "Six rooms" }));
    const controls = screen.getByRole("group", { name: "Plan, zoom" });
    expect(frame).not.toContainElement(controls);
    vi.useRealTimers();
    await expectNoA11yViolations(document.body);
  });

  it("has on a server the size that it has in the browser, and the shape of its content", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(<Plan defaultView={{ x: 0.4, y: 0.6, zoom: 2 }} minimap={{}} />);
    expect(html).toContain("width:min(100cqw, 200cqh);height:min(100cqh, 50cqw)");
    expect(html).toContain("transform:translate(-30%, -70%) scale(2)");
    expect(html).toContain("aspect-ratio:800 / 400");
    expect(renderToString(<Plan actualSize />)).toContain("width:800px;height:400px");

    const page = document.body.appendChild(document.createElement("div"));
    page.innerHTML = html;
    const { width, height } = slot("content").style;
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(page, <Plan defaultView={{ x: 0.4, y: 0.6, zoom: 2 }} minimap={{}} />);
    });
    expect(error).not.toHaveBeenCalled();
    expect(slot("content").style).toMatchObject({ width, height });
    act(() => root?.unmount());
    page.remove();
  });

  it("takes the keys while the frame has the focus, and not from a field inside", () => {
    setup({ content: { children: <input aria-label="Name" /> } });
    const press = (target: Element, key: string) => {
      const event = createEvent.keyDown(target, { key });
      fireEvent(target, event);
      settle();
      return event.defaultPrevented;
    };
    expect(press(screen.getByRole("textbox"), "+")).toBe(false);
    expect(level()).toBe("100%");
    expect(press(slot("frame"), "+")).toBe(true);
    expect(level()).toBe("150%");
    expect(press(slot("frame"), "0")).toBe(true);
    expect(level()).toBe("100%");
  });

  it("says the level when it has settled, and nothing when it was only moved", () => {
    setup();
    fireEvent.click(button("Zoom in"));
    fireEvent.click(button("Zoom in"));
    settle();
    expect(said()).toBe("225%");
    wait(6000);
    expect(said()).toBe("");
    fireEvent.click(button("Move left"));
    settle();
    expect(transform()).toMatch(/^translate\(-\d/);
    expect(said()).toBe("");
  });

  it("writes the level and its words in another language", () => {
    setup({
      locale: "de-DE",
      labels: {
        keys: "Pfeiltasten verschieben",
        controls: (label) => `Zoom von ${label}`,
        zoomIn: "Vergrößern",
        announcement: (level) => `Zoom ${level}`,
      },
    });
    expect(slot("frame")).toHaveAccessibleDescription("Pfeiltasten verschieben");
    expect(screen.getByRole("group", { name: "Zoom von Plan" })).toBeInTheDocument();
    fireEvent.click(button("Vergrößern"));
    settle();
    expect(said()?.replace(/\s/g, " ")).toBe("Zoom 150 %");
    // What nobody translated stays as it is.
    expect(button("Zoom out")).toBeInTheDocument();
  });

  it("gives functions that move it, also while nobody else may", () => {
    const actions = createRef<PanZoomActions>();
    const onViewCommitted = vi.fn();
    setup({ actionsRef: actions, disabled: true, onViewCommitted });
    act(() => actions.current?.showArea({ x: 0, y: 0, width: 0.25, height: 0.25 }));
    settle();
    expect(level()).toBe("400%");
    expect(onViewCommitted).toHaveBeenLastCalledWith({ x: 0.125, y: 0.125, zoom: 4 });
    act(() => actions.current?.fit());
    settle();
    expect(level()).toBe("100%");
    expect(Object.keys(actions.current ?? {}).sort()).toEqual(
      ["fill", "fit", "panBy", "showArea", "zoomBy", "zoomTo"].sort(),
    );
  });

  it("stands still while it is disabled", () => {
    setup({ disabled: true, minimap: {}, defaultView: { x: 0.5, y: 0.5, zoom: 2 } });
    expect(slot("")).toHaveAttribute("data-disabled");
    expect(slot("frame")).not.toHaveAttribute("tabindex");
    expect(slot("frame")).not.toHaveAccessibleDescription();
    for (const name of names()) expect(isOff(name as string)).toBe(true);
    expect(slot("minimap")).toHaveClass("pointer-events-none");
  });

  it("shows what its owner says, and not what they refuse", () => {
    render(<Kept />);
    resize();
    fireEvent.click(button("Zoom in"));
    settle();
    expect(level()).toBe("200%");
    expect(transform()).toContain("scale(2)");
    expect(slot("content").style.getPropertyValue("--glowyx-pan-zoom-level")).toBe("2");
    fireEvent.click(button("Zoom out"));
    settle();
    expect(level()).toBe("133%");
  });

  it("changes what fixed sizes go by in the same frame as the content", () => {
    setReducedMotion(false);
    const seen: [scale: number, level: number][] = [];
    setup({
      onViewChange() {
        const { style } = slot("content");
        const scale = /scale\((.*)\)/.exec(style.transform)?.[1];
        seen.push([Number(scale), Number(style.getPropertyValue("--glowyx-pan-zoom-level"))]);
      },
    });
    fireEvent.click(button("Zoom in"));
    settle();
    expect(seen.length).toBeGreaterThan(3);
    for (const [scale, level] of seen) expect(level).toBeCloseTo(scale, 4);
    expect(new Set(seen.map(([scale]) => scale)).size).toBeGreaterThan(3);
  });

  it("draws neither its content nor the buttons again while it is dragged", () => {
    const [content, extra] = [vi.fn(), vi.fn()];
    setup({
      defaultView: { x: 0.5, y: 0.5, zoom: 2 },
      content: { children: <Room draw={content} /> },
      controls: { children: <Room draw={extra} /> },
    });
    content.mockClear();
    extra.mockClear();
    const pointer = (name: string, x: number, target: Element = document.body) => {
      const init = { bubbles: true, cancelable: true, clientX: x, clientY: 100, pointerId: 1 };
      const buttons = name === "pointerup" ? 0 : 1;
      fireEvent(target, new PointerEvent(name, { ...init, isPrimary: true, buttons, button: 0 }));
      wait(16);
    };
    const before = transform();
    pointer("pointerdown", 200, slot("frame"));
    for (let x = 200; x > 160; x -= 4) pointer("pointermove", x);
    pointer("pointerup", 160);
    settle();
    expect(transform()).not.toBe(before);
    expect(content).not.toHaveBeenCalled();
    expect(extra).not.toHaveBeenCalled();
  });

  it("goes on showing all of it in a frame of another size, at its own size too", () => {
    setup({ actualSize: true, minZoom: 0.1 });
    expect(level()).toBe("100%");
    fireEvent.click(button("Show everything"));
    settle();
    expect(level()).toBe("50%");
    expect(isOff("Show everything")).toBe(true);
    resize(600, 300);
    settle();
    expect(level()).toBe("75%");
    fireEvent.click(button("Zoom in"));
    settle();
    resize(400, 200);
    settle();
    expect(level()).toBe("113%");
  });

  it("goes on enlarging in a frame that takes another size before the first step is drawn", () => {
    setReducedMotion(false);
    render(<Plan />);
    resize();
    slot("frame").focus();
    fireEvent.keyDown(slot("frame"), { key: "+" });
    resize(420, 210);
    settle();
    expect(level()).toBe("150%");
  });

  it("goes on showing all of a diagram that grows, and leaves a part of it that is enlarged", () => {
    const props = { actualSize: true, minZoom: 0.1 };
    const { rerender } = setup(props);
    const grow = (width: number, height: number) => {
      rerender(<Plan {...props} content={{ width, height }} />);
      settle();
    };
    fireEvent.click(button("Show everything"));
    settle();
    expect(level()).toBe("50%");
    grow(1600, 400);
    expect(level()).toBe("25%");
    expect(isOff("Show everything")).toBe(true);
    fireEvent.click(button("Zoom in"));
    settle();
    expect(level()).toBe("38%");
    grow(3200, 400);
    expect(level()).toBe("38%");
  });

  it("passes on what it is given, and works in StrictMode", () => {
    const [root, content] = [createRef<HTMLElement>(), createRef<HTMLElement>()];
    const onKeyDown = vi.fn();
    render(
      <StrictMode>
        <Plan
          ref={root}
          id="plan"
          className="h-96"
          onKeyDown={onKeyDown}
          content={{ ref: content, className: "font-mono", style: { color: "red", width: 3 } }}
        />
      </StrictMode>,
    );
    resize();
    expect(root.current).toBe(slot(""));
    expect(root.current).toHaveClass("h-96", "overflow-clip");
    expect(root.current).toHaveAttribute("id", "plan");
    expect(content.current).toBe(slot("content"));
    expect(content.current).toHaveClass("font-mono");
    expect(content.current?.style.color).toBe("red");
    expect(content.current?.style.width).toContain("cqw");
    fireEvent.keyDown(slot("frame"), { key: "+" });
    settle();
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(level()).toBe("150%");
  });

  it("wants its parts inside of it", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<PanZoomContent width={1} height={1} />)).toThrow(
      "PanZoomContent must be inside a PanZoom",
    );
    expect(() => render(<PanZoomControls />)).toThrow("PanZoomControls must be inside a PanZoom");
    expect(() => render(<PanZoomMinimap />)).toThrow("PanZoomMinimap must be inside a PanZoom");
  });
});

describe("the hint", () => {
  const hint = () => slot("hint");
  const come = () => {
    fireEvent.pointerMove(slot(""), { screenX: 1, screenY: 1 });
    fireEvent.pointerMove(slot(""), { screenX: 9, screenY: 1 });
  };
  const turn = (init = {}) => {
    fireEvent.wheel(slot("frame"), { deltaY: 100, ...init });
    wait(400);
  };

  it("says which key zooms when the wheel turns without it, and only once", () => {
    setup();
    // The page scrolls under a pointer that rests: nobody wants to zoom.
    turn();
    expect(hint()).toBeNull();
    come();
    turn({ ctrlKey: true });
    expect(hint()).toBeNull();
    turn();
    expect(hint()).toHaveTextContent("Hold Ctrl and scroll to zoom");
    expect(hint()).toHaveAttribute("aria-hidden", "true");
    wait(2000);
    expect(hint()).toBeNull();
    turn();
    expect(hint()).toBeNull();
  });

  it("goes when the pointer leaves, and doesn't come once it has", () => {
    setup();
    come();
    turn();
    expect(hint()).not.toBeNull();
    fireEvent(slot(""), new Event("pointerleave"));
    expect(hint()).toBeNull();
  });

  it.each<Omit<Partial<PanZoomProps>, "content">>([
    { wheel: "always" },
    { wheel: "off" },
    { disabled: true },
  ])("isn't there with %o", (props) => {
    setup(props);
    come();
    turn();
    expect(hint()).toBeNull();
  });
});

describe("PanZoomControls", () => {
  const all = ["Zoom in", "Zoom out", "Show everything"];

  it("has a button for each gesture, and arrows once there is something to move", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(150);
    const onViewCommitted = vi.fn();
    setup({ onViewCommitted, maxZoom: 3 });
    expect(names()).toEqual(all);
    expect(isOff("Zoom out")).toBe(true);
    expect(isOff("Show everything")).toBe(true);
    for (let i = 0; i < 3; i++) fireEvent.click(button("Zoom in"));
    settle();
    expect(level()).toBe("300%");
    expect(isOff("Zoom in")).toBe(true);
    expect(names("moves")).toEqual(["Move left", "Move up", "Move down", "Move right"]);
    fireEvent.click(button("Move right"));
    settle();
    // A third of the frame's 300 px, in a content that is three times 400 px wide.
    expect(onViewCommitted).toHaveBeenLastCalledWith({
      x: expect.closeTo(0.5 + 100 / 1200),
      y: 0.5,
      zoom: 3,
    });
    for (let i = 0; i < 5; i++) fireEvent.click(button("Move down"));
    settle();
    expect(isOff("Move down")).toBe(true);
    expect(isOff("Move up")).toBe(false);
    fireEvent.click(button("Show everything"));
    settle();
    expect(names()).toEqual(all);
  });

  it("keeps the arrows of a content that fills only a part of its frame", () => {
    render(<Plan defaultView={{ x: 0.5, y: 0.5, zoom: 2 }} />);
    resize(1600, 200);
    expect(isOff("Move left")).toBe(true);
    expect(isOff("Move right")).toBe(true);
    expect(isOff("Move up")).toBe(false);
  });

  it("lets everything be moved as far as the bounds allow", () => {
    const page = setup({ bounds: "none" });
    for (const way of ["left", "right", "up", "down"]) expect(isOff(`Move ${way}`)).toBe(false);
    page.unmount();
    setup({ bounds: "contain", defaultView: { x: 0, y: 1, zoom: 1 } });
    expect(isOff("Move left")).toBe(true);
    expect(isOff("Move right")).toBe(false);
    expect(isOff("Move up")).toBe(false);
    expect(isOff("Move down")).toBe(true);
  });

  it("has the parts that are asked for, in that order, and buttons of one's own", () => {
    setup({
      defaultView: { x: 0.5, y: 0.5, zoom: 2 },
      controls: {
        parts: ["fit", "out", "in"],
        placement: "top-start",
        children: (
          <button type="button" aria-label="Print">
            P
          </button>
        ),
      },
    });
    expect(names()).toEqual(["Show everything", "Zoom out", "Zoom in", "Print"]);
    expect(slot("level")).toBeNull();
    expect(slot("controls")).toHaveAttribute("data-placement", "top-start");
  });

  it("keeps the focus on a button at its end, and does nothing there", () => {
    const onViewChange = vi.fn();
    setup({ maxZoom: 1.5, onViewChange });
    act(() => button("Zoom in").focus());
    fireEvent.click(button("Zoom in"));
    settle();
    onViewChange.mockClear();
    expect(button("Zoom in")).toHaveFocus();
    fireEvent.click(button("Zoom in"));
    settle();
    expect(onViewChange).not.toHaveBeenCalled();
  });

  it("puts the whole of it over the screen where a browser can", () => {
    let full: Element | null = null;
    const change = (next: Element | null) => {
      full = next;
      fireEvent(document, new Event("fullscreenchange"));
    };
    vi.stubGlobal("fullscreenEnabled", true);
    Object.defineProperties(document, {
      fullscreenEnabled: { configurable: true, value: true },
      fullscreenElement: { configurable: true, get: () => full },
      exitFullscreen: { configurable: true, value: () => change(null) },
    });
    HTMLElement.prototype.requestFullscreen = async function request(this: HTMLElement) {
      change(this);
    };
    try {
      setup();
      fireEvent.click(button("Full screen"));
      expect(full).toBe(slot(""));
      fireEvent.click(button("Leave full screen"));
      expect(full).toBeNull();
      expect(button("Full screen")).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
      for (const name of ["fullscreenEnabled", "fullscreenElement", "exitFullscreen"]) {
        Reflect.deleteProperty(document, name);
      }
      Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
    }
  });

  it("has the button for the whole screen on a server, where nobody knows yet", () => {
    expect(renderToString(<Plan />)).toContain('aria-label="Full screen"');
  });
});

describe("PanZoomMinimap", () => {
  const view = () => {
    const { left, top, width, height } = slot("minimap-view").style;
    return [left, top, width, height].map((side) => Number.parseFloat(side));
  };
  const enlarged = { defaultView: { x: 0.5, y: 0.5, zoom: 2 }, minimap: {} };

  it("shows where the view is, and only while something is out of it", () => {
    setup(enlarged);
    expect(slot("minimap")).toBeVisible();
    expect(slot("minimap")).toHaveAttribute("aria-hidden", "true");
    expect(slot("minimap").style.aspectRatio).toBe("800 / 400");
    expect(view()).toEqual([25, 25, 50, 50]);
    fireEvent.click(button("Show everything"));
    settle();
    expect(slot("minimap")).not.toBeVisible();
  });

  it("isn't there before the frame is measured", () => {
    render(<Plan {...enlarged} />);
    expect(slot("minimap")).not.toBeVisible();
  });

  it("stays within the content where the frame reaches beyond it", () => {
    render(<Plan {...enlarged} defaultView={{ x: 0.5, y: 0.25, zoom: 2 }} />);
    resize(1600, 200);
    expect(view()).toEqual([0, 0, 100, 50]);
  });

  it("keeps the links of its picture out of reach", () => {
    setup({ ...enlarged, minimap: { children: <a href="#kitchen">Kitchen</a>, size: "sm" } });
    expect(slot("minimap-picture")).toHaveAttribute("inert");
    expect(slot("minimap")).toHaveAttribute("data-size", "sm");
  });

  it("leads to the place that is pressed, and its rectangle can be dragged", () => {
    const onViewCommitted = vi.fn();
    setup({ ...enlarged, onViewCommitted });
    slot("minimap").getBoundingClientRect = () => new DOMRect(0, 0, 100, 50);
    const pointer = (name: string, x: number, y: number, init: PointerEventInit = {}) => {
      fireEvent(
        slot("minimap"),
        new PointerEvent(name, { bubbles: true, clientX: x, clientY: y, pointerId: 1, ...init }),
      );
      settle();
    };
    // Beside the rectangle: its middle comes to the pointer, as far as the bounds let it.
    pointer("pointerdown", 10, 5);
    pointer("pointerup", 10, 5);
    expect(onViewCommitted).toHaveBeenLastCalledWith({ x: 0.25, y: 0.25, zoom: 2 });
    // In it: it goes along, and doesn't jump to the pointer first.
    onViewCommitted.mockClear();
    pointer("pointerdown", 40, 20);
    expect(onViewCommitted).not.toHaveBeenCalled();
    pointer("pointermove", 60, 20);
    expect(onViewCommitted).toHaveBeenLastCalledWith({
      x: expect.closeTo(0.45),
      y: 0.25,
      zoom: 2,
    });
    pointer("pointerup", 60, 20);
    onViewCommitted.mockClear();
    pointer("pointermove", 90, 40);
    pointer("pointerdown", 90, 40, { button: 2 });
    expect(onViewCommitted).not.toHaveBeenCalled();
  });
});
