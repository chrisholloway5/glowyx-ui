import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useComposing } from "./use-composing.js";

const send = vi.fn();

function Chat({ tag: Tag = "div", gone = false }: { tag?: "div" | "section"; gone?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { composing, isComposing } = useComposing(ref);
  return (
    <Tag ref={ref}>
      <output>{String(composing)}</output>
      {!gone && (
        <input
          aria-label="Message"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !isComposing(event)) send();
          }}
        />
      )}
    </Tag>
  );
}

const field = () => screen.getByRole("textbox");
const answer = () => screen.getByRole("status").textContent;
const start = () => fireEvent.compositionStart(field());
const end = () => fireEvent.compositionEnd(field());
const enter = (init: { isComposing?: boolean; keyCode?: number } = {}) => {
  const event = createEvent.keyDown(field(), { key: "Enter", keyCode: init.keyCode ?? 13 });
  Object.defineProperty(event, "isComposing", { value: init.isComposing ?? false });
  fireEvent(field(), event);
};
const draw = () => {
  send.mockReset();
  return render(<Chat />, { wrapper: StrictMode });
};

describe("useComposing", () => {
  // What the browsers send when Enter ends a word, then a second Enter that means it.
  const orders = {
    Chrome: [start, () => enter({ isComposing: true, keyCode: 229 }), end],
    Firefox: [start, () => enter({ isComposing: true }), end],
    Safari: [start, end, () => enter({ keyCode: 229 })],
  };

  it.each(Object.entries(orders))(
    "doesn't send with the Enter that ends a word: %s",
    (_, steps) => {
      draw();
      for (const step of steps) step();
      expect(send).not.toHaveBeenCalled();
      expect(answer()).toBe("false");
      enter();
      expect(send).toHaveBeenCalledTimes(1);
    },
  );

  it("says so while the word is put together", () => {
    draw();
    start();
    expect(answer()).toBe("true");
    end();
    expect(answer()).toBe("false");
  });

  it("takes an end without a start", () => {
    draw();
    end();
    expect(answer()).toBe("false");
  });

  it("is over when the focus leaves", () => {
    draw();
    start();
    fireEvent.focusOut(field());
    expect(answer()).toBe("false");
  });

  it("is over when the field goes", async () => {
    const view = draw();
    start();
    await act(async () => view.rerender(<Chat gone />));
    expect(answer()).toBe("false");
  });

  it("listens to the element that took its place", () => {
    const view = draw();
    start();
    view.rerender(<Chat tag="section" />);
    expect(answer()).toBe("false");
    start();
    expect(answer()).toBe("true");
  });

  it("is false on a server", () => {
    expect(renderToString(<Chat />)).toContain("false");
  });
});
