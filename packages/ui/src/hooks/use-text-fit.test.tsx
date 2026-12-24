import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { triggerResize } from "../../test/observers.js";
import { type UseTextFitOptions, useTextFit } from "./use-text-fit.js";

/** jsdom lays nothing out: a letter is half as wide as its font is high here, and the room is this. */
let room = 400;
let looks = 0;

function Title({ text = "Garden", ...options }: UseTextFitOptions & { text?: string }) {
  const { ref, size, fontSize, fits } = useTextFit(options);
  return (
    <div data-testid="box">
      <span ref={ref} id="title" style={{ fontSize }}>
        {text}
      </span>
      <output>{JSON.stringify({ size, fits })}</output>
    </div>
  );
}

function Guess({ words }: { words: string }) {
  return <i style={{ fontSize: useTextFit({ fluid: true, text: words }).fontSize }} />;
}

const answer = () => JSON.parse(screen.getByRole("status").textContent ?? "");
const font = () => document.getElementById("title")?.style.fontSize;

beforeEach(() => {
  room = 400;
  looks = 0;
  const real = window.getComputedStyle;
  vi.spyOn(window, "getComputedStyle").mockImplementation((element) => {
    const style = real.call(window, element);
    const isCopy = element.hasAttribute("inert");
    if (!isCopy && !(element as HTMLElement).dataset.testid) return style;
    return new Proxy(style, {
      get(target, name) {
        if (name === "width" && isCopy) {
          looks++;
          const size = Number.parseFloat((element as HTMLElement).style.fontSize);
          return `${(element.textContent?.length ?? 0) * size * 0.5}px`;
        }
        if (name === "width") return `${room}px`;
        const value = Reflect.get(target, name, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.style.fontSize = "";
});

describe("useTextFit", () => {
  it("fills the width in the first picture, with a look or two", () => {
    render(<Title />);
    // 6 letters of half an em each: a third of the room.
    expect(answer()).toEqual({ size: 133.16, fits: true });
    expect(font()).toBe("8.3225rem");
    expect(looks).toBeLessThanOrEqual(3);
  });

  it("leaves no copy behind, and no second id on the way", () => {
    let copies = 0;
    const after = Element.prototype.after;
    vi.spyOn(Element.prototype, "after").mockImplementation(function (this: Element, ...nodes) {
      const [copy] = nodes as Element[];
      copies++;
      expect(copy?.id).toBe("");
      expect(copy).toHaveAttribute("aria-hidden", "true");
      after.apply(this, nodes);
    });
    render(<Title />);
    expect(copies).toBe(1);
    expect(screen.getAllByText("Garden")).toHaveLength(1);
  });

  it("stays between min and max, and says when even min is too large", () => {
    const { rerender } = render(<Title text="Go" max={96} />);
    expect(answer()).toEqual({ size: 96, fits: true });
    rerender(<Title text={"Long ".repeat(20)} min={20} />);
    expect(answer()).toEqual({ size: 20, fits: false });
    expect(font()).toBe("1.25rem");
  });

  it("never goes above the text around it with max inherit", () => {
    const { rerender } = render(<Title text="Go" min={10} max="inherit" />);
    // jsdom's text has no size of its own; the page around it says 16px.
    screen.getByTestId("box").style.fontSize = "20px";
    rerender(<Title text="Gone" min={10} max="inherit" />);
    expect(answer()).toEqual({ size: 20, fits: true });
  });

  it("counts in the reader's text size", () => {
    document.documentElement.style.fontSize = "32px";
    render(<Title />);
    expect(answer()).toEqual({ size: 66.58, fits: true });
    expect(font()).toBe("4.16125rem");
  });

  it("follows the box, its text and a font that comes late", async () => {
    const onFit = vi.fn();
    const { rerender } = render(<Title onFit={onFit} />);
    expect(onFit).toHaveBeenLastCalledWith({ size: 133.16, fits: true });
    room = 200;
    act(() => triggerResize(screen.getByTestId("box"), 200, 50));
    expect(answer().size).toBe(66.5);
    rerender(<Title text="Garden Fair" onFit={onFit} />);
    expect(answer().size).toBe(36.27);
    // Not by this component: a clock in the text, say.
    await act(async () => {
      const text = document.getElementById("title")?.firstChild as Text;
      text.data = "Garden";
    });
    expect(answer().size).toBe(66.5);
    expect(onFit).toHaveBeenCalledTimes(4);
  });

  it("measures nothing again while nothing changes", () => {
    const { rerender } = render(<Title />);
    looks = 0;
    rerender(<Title />);
    expect(looks).toBe(0);
  });

  it("keeps the last size while it is disabled or hidden", () => {
    const { rerender } = render(<Title />);
    rerender(<Title text="Garden Fair" disabled />);
    expect(answer().size).toBe(133.16);
    room = Number.NaN;
    rerender(<Title text="Garden Fair" />);
    expect(answer().size).toBe(133.16);
    room = 400;
    act(() => triggerResize(screen.getByTestId("box"), 400, 50));
    expect(answer().size).toBe(72.63);
  });

  it("catches up with a box that changed while it was disabled", () => {
    const { rerender } = render(<Title />);
    rerender(<Title disabled />);
    room = 200;
    act(() => triggerResize(screen.getByTestId("box"), 200, 50));
    expect(answer().size).toBe(133.16);
    rerender(<Title />);
    expect(answer().size).toBe(66.5);
  });

  it("guesses a size for a server from the letters, and writes a part of the width when it may", () => {
    expect(renderToString(<Title />)).toContain("font-size:1rem");
    expect(renderToString(<Guess words="Garden" />)).toMatch(
      /font-size:min\(10rem, max\(1rem, 2\d\.\d+cqi\)\)/,
    );
    render(<Title fluid />);
    expect(font()).toBe("min(10rem, max(1rem, 33.291cqi))");
  });

  it("works in Strict Mode, and stops when it is gone", () => {
    const { unmount } = render(
      <StrictMode>
        <Title />
      </StrictMode>,
    );
    expect(answer().size).toBe(133.16);
    const box = screen.getByTestId("box");
    unmount();
    looks = 0;
    triggerResize(box, 100, 100);
    expect(looks).toBe(0);
  });
});
