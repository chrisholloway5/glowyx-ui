import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, type Ref, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { ShowMore } from "./show-more.js";

// Lines, places on screen and the browser's search are in e2e/items/show-more.spec.ts. Here the
// content is `all` px tall, and `some` px while it is folded.
let all = 400;
let some = 100;

beforeEach(() => {
  all = 400;
  some = 100;
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.hasAttribute("data-folded") ? Math.min(all, some) : all;
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (this.hasAttribute("data-folded")) return new DOMRect(0, 0, 300, Math.min(all, some));
    return new DOMRect(0, Number((this as HTMLElement).dataset.top ?? 0), 100, 20);
  });
});
afterEach(() => vi.restoreAllMocks());

const button = () => screen.queryByRole("button", { name: /^Show/ });
const content = () => document.querySelector("[data-slot=show-more-content]") as HTMLElement;

function Growing({ root }: { root: Ref<HTMLElement> }) {
  const [text, setText] = useState("Text");
  return (
    <ShowMore ref={root} id="review">
      <button type="button" onClick={() => setText("Another")}>
        {text}
      </button>
    </ShowMore>
  );
}

describe("ShowMore", () => {
  it("opens and folds with one button that says so", () => {
    render(<ShowMore>Text</ShowMore>);
    const it = button() as HTMLElement;
    expect(it.textContent).toBe("Show more");
    expect(it.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(it.getAttribute("aria-controls") ?? "")).toBe(content());
    fireEvent.click(it);
    expect(button()).toBe(it);
    expect(it.textContent).toBe("Show less");
    expect(it.getAttribute("aria-expanded")).toBe("true");
    expect(content().hasAttribute("data-folded")).toBe(false);
    fireEvent.click(it);
    expect(content().hasAttribute("data-folded")).toBe(true);
  });

  it("has no button when everything fits", () => {
    all = 100;
    render(<ShowMore>Text</ShowMore>);
    expect(button()).toBeNull();
    expect(content().hasAttribute("data-folded")).toBe(false);
  });

  it("simply shows a rest of one line, or of as many as it is told", () => {
    all = 125;
    const { rerender } = render(<ShowMore lines={4}>Text</ShowMore>);
    expect(button()).toBeNull();
    rerender(
      <ShowMore lines={4} tolerance={0}>
        Text
      </ShowMore>,
    );
    expect(button()).toBeTruthy();
  });

  it("looks again when another text comes", () => {
    const { rerender } = render(<ShowMore>Long</ShowMore>);
    all = 60;
    rerender(<ShowMore>Short</ShowMore>);
    expect(button()).toBeNull();
  });

  it("is folded on a server, with room for a button that nobody can press yet", async () => {
    const view = <ShowMore>Text</ShowMore>;
    const html = renderToString(view);
    expect(html).toContain("data-folded");
    expect(html).toMatch(/show-more-action" class="[^"]*\binvisible\b/);
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = html;
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(box, view));
    expect(error).not.toHaveBeenCalled();
    expect(box.querySelector(".invisible")).toBeNull();
    act(() => root.unmount());
    box.remove();
  });

  it("keeps links in the hidden part from Tab until it is open", () => {
    render(
      <ShowMore>
        <a href="#a">Seen</a>
        <a href="#b" data-top="150">
          Hidden
        </a>
        <button type="button" data-top="160" tabIndex={0}>
          Hidden button
        </button>
      </ShowMore>,
    );
    const stops = () =>
      ["Seen", "Hidden", "Hidden button"].map((text) =>
        screen.getByText(text).getAttribute("tabindex"),
      );
    expect(stops()).toEqual([null, "-1", "-1"]);
    fireEvent.click(button() as HTMLElement);
    expect(stops()).toEqual([null, null, "0"]);
    fireEvent.click(button() as HTMLElement);
    expect(stops()).toEqual([null, "-1", "-1"]);
  });

  it("opens when something hidden takes the focus or is scrolled to", () => {
    const onOpenChange = vi.fn();
    const { unmount } = render(
      <ShowMore onOpenChange={onOpenChange}>
        <a href="#a">Seen</a>
        <a href="#b" data-top="150">
          Hidden
        </a>
      </ShowMore>,
    );
    act(() => screen.getByText("Seen").focus());
    expect(onOpenChange).not.toHaveBeenCalled();
    act(() => screen.getByText("Hidden").focus());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "focus" }),
    );
    unmount();

    render(<ShowMore onOpenChange={onOpenChange}>Text</ShowMore>);
    content().scrollTop = 30;
    fireEvent.scroll(content());
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "scroll" }),
    );
    expect(content().scrollTop).toBe(0);
  });

  it("can't be folded again with lessLabel false, and keeps the focus in the text", () => {
    render(<ShowMore lessLabel={false}>Text</ShowMore>);
    act(() => (button() as HTMLElement).focus());
    fireEvent.click(button() as HTMLElement);
    expect(button()).toBeNull();
    expect(document.activeElement).toBe(content());
  });

  it("folds at once when it is pressed again while it still opens", () => {
    const cancel = vi.fn();
    const animate = vi.fn(() => ({ cancel }) as unknown as Animation);
    HTMLElement.prototype.animate = animate;
    try {
      render(<ShowMore>Text</ShowMore>);
      fireEvent.click(button() as HTMLElement);
      expect(animate).toHaveBeenCalledTimes(1);
      expect(cancel).not.toHaveBeenCalled();
      fireEvent.click(button() as HTMLElement);
      expect(cancel).toHaveBeenCalledTimes(1);
      expect(content().hasAttribute("data-folded")).toBe(true);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, "animate");
    }
  });

  it("leaves it to its owner when it is controlled", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <ShowMore open={false} onOpenChange={onOpenChange}>
        Text
      </ShowMore>,
    );
    fireEvent.click(button() as HTMLElement);
    expect(onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ reason: "trigger-press" }),
    );
    expect(content().hasAttribute("data-folded")).toBe(true);
    rerender(
      <ShowMore open onOpenChange={onOpenChange}>
        Text
      </ShowMore>,
    );
    expect(content().hasAttribute("data-folded")).toBe(false);
  });

  it("begins open with defaultOpen", () => {
    render(<ShowMore defaultOpen>Text</ShowMore>);
    expect(button()?.textContent).toBe("Show less");
  });

  it("finishes the button's name for screen readers", () => {
    render(<ShowMore hiddenLabel="about Ana Silva">Text</ShowMore>);
    expect(screen.getByRole("button", { name: "Show more about Ana Silva" })).toBeTruthy();
  });

  it("takes a button of one's own, with its words or without", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <ShowMore button={<button type="button" className="mine" onClick={onClick} />}>
        Text
      </ShowMore>,
    );
    expect(button()?.className).toBe("mine");
    fireEvent.click(button() as HTMLElement);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button()?.getAttribute("aria-expanded")).toBe("true");
    rerender(<ShowMore button={<button type="button">Read on</button>}>Text</ShowMore>);
    expect(screen.getByRole("button", { name: "Read on" })).toBeTruthy();
  });

  it.runIf(hasServerComponents)("takes one from a server component", async () => {
    const own = await fromServer(<button type="button">Read on</button>);
    render(<ShowMore button={own}>Text</ShowMore>);
    expect(screen.getByRole("button", { name: "Read on" })).toBeTruthy();
  });

  it("gives its root the ref, and lets its content change", () => {
    const root = createRef<HTMLElement>();
    render(<Growing root={root} />);
    expect(root.current?.id).toBe("review");
    fireEvent.click(screen.getByText("Text"));
    expect(screen.getByText("Another")).toBeTruthy();
  });
});
