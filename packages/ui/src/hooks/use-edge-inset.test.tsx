import { act, fireEvent, render, screen } from "@testing-library/react";
import { type CSSProperties, type ReactNode, StrictMode, useRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { triggerResize } from "../../test/observers.js";
import type { Edge } from "../lib/edge-inset.js";
import { type UseEdgeInsetOptions, useEdgeInset } from "./use-edge-inset.js";

interface BarProps extends UseEdgeInsetOptions {
  name: string;
  height?: number;
  edge?: Edge;
  style?: CSSProperties;
  children?: ReactNode;
}

function Bar({ name, height = 40, edge = "bottom", style, children, ...options }: BarProps) {
  const ref = useEdgeInset(edge, options);
  return (
    <div ref={ref} data-testid={name} data-height={height} style={style}>
      {children}
    </div>
  );
}

function Pane() {
  const pane = useRef<HTMLDivElement>(null);
  return (
    <div ref={pane} data-testid="pane">
      <Bar name="bar" container={pane} />
    </div>
  );
}

const html = document.documentElement;
const inset = (edge: Edge = "bottom", root = html) =>
  root.style.getPropertyValue(`--glowyx-inset-${edge}`);
const before = (name: string) =>
  screen.getByTestId(name).style.getPropertyValue("--glowyx-inset-before");

beforeEach(() => {
  // jsdom has no layout.
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return Number(this.dataset.height ?? 0);
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  html.removeAttribute("style");
});

describe("useEdgeInset", () => {
  it("adds up the bars of an edge, and tells each what is before it", () => {
    render(
      <StrictMode>
        <Bar name="cookies" height={60} />
        <Bar name="save" height={40} />
        <Bar name="banner" height={30} edge="top" />
      </StrictMode>,
    );
    expect(inset()).toBe("100px");
    expect(inset("top")).toBe("30px");
    expect([before("cookies"), before("save"), before("banner")]).toEqual(["0px", "60px", "0px"]);
  });

  it("puts the lower order nearer the edge, whenever it comes", () => {
    const { rerender } = render(<Bar key="save" name="save" order={1} />);
    rerender(
      <>
        <Bar key="save" name="save" order={1} />
        <Bar key="nav" name="nav" height={56} />
      </>,
    );
    expect(before("nav")).toBe("0px");
    expect(before("save")).toBe("56px");
  });

  it("counts the margins, and nothing for a bar that isn't displayed", () => {
    render(
      <>
        <Bar name="hidden" style={{ display: "none", marginTop: 8 }} />
        <Bar name="floating" style={{ marginTop: 8, marginBottom: 16 }} />
      </>,
    );
    expect(before("floating")).toBe("0px");
    expect(inset()).toBe("64px");
  });

  it("follows a bar that grows", () => {
    render(
      <>
        <Bar name="cookies" />
        <Bar name="save" />
      </>,
    );
    triggerResize(screen.getByTestId("cookies"), 320, 72.5);
    expect(before("save")).toBe("72.5px");
    expect(inset()).toBe("112.5px");
  });

  it("measures once where there is no ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    render(<Bar name="save" />);
    expect(inset()).toBe("40px");
  });

  it("gives the room back when a bar begins to leave, and the bar stays where it is", () => {
    const bars = (active: boolean) => (
      <>
        <Bar name="cookies" />
        <Bar name="save" active={active} />
      </>
    );
    const { rerender } = render(bars(true));
    rerender(bars(false));
    expect(inset()).toBe("40px");
    expect(before("save")).toBe("40px");
  });

  it("leaves nothing behind when the last bar goes", () => {
    const { unmount } = render(<Bar name="save" />);
    expect(html.style.getPropertyValue("scroll-padding-bottom")).toContain("--glowyx-inset-bottom");
    unmount();
    expect(html.style).toHaveLength(0);
  });

  it("adds to the scroll-padding of the app, and puts it back", () => {
    html.style.setProperty("scroll-padding-top", "24px");
    const { rerender, unmount } = render(<Bar name="a" edge="top" />);
    rerender(<Bar name="a" edge="top" order={2} />);
    expect(html.style.getPropertyValue("scroll-padding-top")).toBe(
      "calc(24px + var(--glowyx-inset-top, 0px) + 0.75rem)",
    );
    unmount();
    expect(html.style.getPropertyValue("scroll-padding-top")).toBe("24px");
  });

  it("writes on the element that scrolls when it is given one", () => {
    render(<Pane />);
    expect(inset("bottom", screen.getByTestId("pane"))).toBe("40px");
    expect(inset()).toBe("");
  });

  it("writes nothing on a server, and hydrates without a word", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(<Bar name="save" />);
    expect(box.innerHTML).not.toContain("glowyx-inset");
    const root = await act(async () => hydrateRoot(box, <Bar name="save" />));
    expect(inset()).toBe("40px");
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
  });

  describe("while somebody types in a bar", () => {
    const padding = (edge: Edge = "top") => html.style.getPropertyValue(`scroll-padding-${edge}`);
    const full = "calc(0px + var(--glowyx-inset-top, 0px) + 0.75rem)";
    const frames = () =>
      act(async () => {
        for (let i = 0; i < 3; i += 1) await new Promise(requestAnimationFrame);
      });
    const page = (
      <>
        <Bar name="head" edge="top">
          <input aria-label="Search" />
          <textarea aria-label="Lines" />
          <button type="button">Menu</button>
        </Bar>
        <Bar name="foot" />
        <input aria-label="Name" />
      </>
    );

    it("keeps no room for the bars at that edge, until the letter is there", async () => {
      render(page);
      fireEvent.keyDown(screen.getByLabelText("Search"), { key: "a" });
      expect(padding()).toBe("0px");
      expect(padding("bottom")).toContain("--glowyx-inset-bottom");
      expect(inset("top")).toBe("40px");
      await frames();
      expect(padding()).toBe(full);
      // Pasted, say.
      fireEvent(screen.getByLabelText("Search"), new InputEvent("beforeinput", { bubbles: true }));
      expect(padding()).toBe("0px");
      await frames();
      expect(padding()).toBe(full);
    });

    it("has the room back at once when Enter or the focus leads elsewhere", () => {
      render(page);
      const search = screen.getByLabelText("Search");
      for (const leave of [
        () => fireEvent.keyDown(search, { key: "Enter" }),
        () => fireEvent.keyDown(search, { key: "Tab" }),
        () => fireEvent.focusOut(search),
      ]) {
        fireEvent.keyDown(search, { key: "a" });
        expect(padding()).toBe("0px");
        leave();
        expect(padding()).toBe(full);
      }
      // There it writes a new line.
      fireEvent.keyDown(screen.getByLabelText("Lines"), { key: "Enter" });
      expect(padding()).toBe("0px");
    });

    it("puts the page back where it stood when Tab leads to a field in the bar", async () => {
      render(page);
      // jsdom scrolls nothing, and has no such function on an element.
      const scrollTo = vi.fn();
      Object.assign(html, { scrollTo });
      html.scrollTop = 600;
      const search = screen.getByLabelText("Search");
      fireEvent.keyDown(document.body, { key: "Tab" });
      html.scrollTop = 274;
      fireEvent.focusIn(search);
      expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 600, behavior: "instant" });
      expect(padding()).toBe("0px");
      await frames();
      expect(padding()).toBe(full);
      // A press, a field in the page, a button in the bar.
      fireEvent.focusIn(search);
      fireEvent.keyDown(document.body, { key: "Tab" });
      fireEvent.focusIn(screen.getByLabelText("Name"));
      fireEvent.focusIn(screen.getByRole("button"));
      expect(scrollTo).toHaveBeenCalledOnce();
      Reflect.deleteProperty(html, "scrollTo");
      html.scrollTop = 0;
    });

    it("changes nothing for a button in the bar, or a field in the page", () => {
      render(page);
      fireEvent.keyDown(screen.getByRole("button"), { key: " " });
      fireEvent.keyDown(screen.getByLabelText("Name"), { key: "a" });
      expect(padding()).toBe(full);
    });

    it("stays so when the bar grows with the text, and leaves nothing behind when it goes", async () => {
      const { unmount } = render(page);
      fireEvent.keyDown(screen.getByLabelText("Lines"), { key: "a" });
      triggerResize(screen.getByTestId("head"), 320, 60);
      expect(inset("top")).toBe("60px");
      expect(padding()).toBe("0px");
      await frames();
      expect(padding()).toBe(full);
      fireEvent.keyDown(screen.getByLabelText("Lines"), { key: "a" });
      unmount();
      expect(html.style).toHaveLength(0);
    });
  });
});
