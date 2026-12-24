import { act, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { triggerResize } from "../../test/observers.js";
import { type TextOverlay, useTextOverlay } from "./use-text-overlay.js";

let overlay: TextOverlay;

function Line({ children }: { children?: ReactNode }) {
  const text = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  overlay = useTextOverlay(text, layer);
  return (
    <p>
      <span ref={text} data-testid="text">
        {children}
      </span>
      <span ref={layer} data-testid="layer" aria-hidden="true" />
    </p>
  );
}

const text = () => screen.getByTestId("text");
const layer = () => screen.getByTestId("layer");
const words = () => [...layer().children].map((copy) => copy.textContent);

const { getClientRects } = Range.prototype;
beforeEach(() => {
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
    new DOMRect(),
  ] as unknown as DOMRectList);
  // Letters of 10px in lines of 20. Where copies really stand is in e2e/items.
  Range.prototype.getClientRects = function (this: Range) {
    const before = document.createRange();
    before.selectNodeContents(this.startContainer.getRootNode());
    const root = screen.queryByTestId("text");
    if (!root?.contains(this.startContainer)) return [] as unknown as DOMRectList;
    before.selectNodeContents(root);
    before.setEnd(this.startContainer, this.startOffset);
    const start = before.toString().length;
    const rects: DOMRect[] = [];
    [...this.toString()].forEach((_, i) => {
      const y = Math.floor((start + i) / 20) * 20;
      const last = rects.at(-1);
      if (last?.y === y) last.width += 10;
      else rects.push(new DOMRect(((start + i) % 20) * 10, y, 10, 20));
    });
    return rects as unknown as DOMRectList;
  };
});
afterEach(() => {
  Range.prototype.getClientRects = getClientRects;
  vi.restoreAllMocks();
});

describe("useTextOverlay", () => {
  it("lays a copy over each piece, and leaves the text alone", () => {
    render(<Line>Good morning</Line>);
    const node = text().firstChild;
    const copies = overlay.cover("word");
    expect(copies).toEqual([...layer().children]);
    expect(words()).toEqual(["Good", "morning"]);
    expect(text().firstChild).toBe(node);
    expect(text()).toHaveTextContent("Good morning");
    expect(text().style.opacity).toBe("0.002");

    overlay.cover("letter");
    expect(words().join("")).toBe("Goodmorning");
    overlay.uncover();
    overlay.uncover();
    expect(layer()).toBeEmptyDOMElement();
    expect(text()).not.toHaveAttribute("style");
    expect(text().firstChild).toBe(node);
  });

  it("keeps what makes a piece bold or a link, but nothing that is there once or takes the focus", () => {
    render(
      <Line>
        See{" "}
        <a id="tides" href="/tides" className="underline">
          the <b>tide</b> table
        </a>
      </Line>,
    );
    overlay.cover("word");
    const [, the, tide] = [...layer().children];
    expect(the?.querySelector("a.underline")).toHaveTextContent("the");
    expect(tide?.querySelector("a.underline b")).toHaveTextContent("tide");
    expect(layer().querySelector("[id]")).toBeNull();
    for (const link of layer().querySelectorAll("a")) {
      expect(link).toHaveAttribute("tabindex", "-1");
      // Its colour comes with the address.
      expect(link).toHaveAttribute("href", "/tides");
    }
    expect(layer()).toHaveAttribute("inert");
    overlay.cover("line");
    expect(layer().querySelector("a b")).toHaveTextContent("tide");
  });

  it("takes a very long text by the line", () => {
    render(<Line>{"a word ".repeat(210)}</Line>);
    const copies = overlay.cover("word");
    expect(copies.length).toBeLessThan(100);
    expect(copies[0]?.textContent).toContain("a word a word");
  });

  it("uncovers when the size, the words or the font change, and when the focus comes", async () => {
    render(
      <Line>
        Read <a href="/more">more</a>
      </Line>,
    );
    const covered = () => layer().childElementCount > 0;
    const fonts = new EventTarget();
    Object.defineProperty(document, "fonts", { value: fonts, configurable: true });

    overlay.cover("word");
    // An observer says at first how large things are.
    triggerResize(layer(), 100, 20);
    expect(covered()).toBe(true);
    triggerResize(layer(), 80, 40);
    expect(covered()).toBe(false);

    overlay.cover("word");
    screen.getByRole("link", { name: "more" }).append("!");
    await act(async () => {});
    expect(covered()).toBe(false);

    overlay.cover("word");
    fonts.dispatchEvent(new Event("loadingdone"));
    expect(covered()).toBe(false);
    Reflect.deleteProperty(document, "fonts");

    overlay.cover("word");
    act(() => screen.getByRole("link").focus());
    expect(covered()).toBe(false);
    expect(overlay.cover("word"), "while the focus is in it").toEqual([]);
    expect(text()).not.toHaveAttribute("style");
  });

  it("does nothing in forced colours, without words and before it is there", () => {
    const { rerender } = render(<Line />);
    expect(overlay.cover("line")).toEqual([]);
    rerender(<Line>Good morning</Line>);
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    expect(overlay.cover("line")).toEqual([]);
    expect(text()).not.toHaveAttribute("style");
  });

  it.each(["print", "(forced-colors: active)"])("shows the text when %s comes", (query) => {
    const list = Object.assign(new EventTarget(), { matches: false, media: query });
    vi.spyOn(window, "matchMedia").mockImplementation(
      (asked) => (asked === query ? list : new EventTarget()) as MediaQueryList,
    );
    render(<Line>Good morning</Line>);
    expect(overlay.cover("word")).toHaveLength(2);
    list.matches = true;
    list.dispatchEvent(new Event("change"));
    expect(layer()).toBeEmptyDOMElement();
    expect(text()).not.toHaveAttribute("style");
    expect(overlay.cover("word"), "as long as it lasts").toEqual([]);
  });

  it("is the same object in each render, and leaves nothing when it goes", () => {
    const { rerender, unmount } = render(<Line>Good morning</Line>, { wrapper: StrictMode });
    const first = overlay;
    rerender(<Line>Good morning</Line>);
    expect(overlay).toBe(first);
    overlay.cover("word");
    const [held, copies] = [text(), layer()];
    unmount();
    expect(held).not.toHaveAttribute("style");
    expect(copies).toBeEmptyDOMElement();
    fireEvent.focusIn(held);
    expect(first.cover("word")).toEqual([]);
  });
});
