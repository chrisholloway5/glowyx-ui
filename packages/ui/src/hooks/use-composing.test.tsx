import { act, createEvent, fireEvent, render, renderHook, screen } from "@testing-library/react";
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

  it("goes on when something else on the page changes, and then watches no more", async () => {
    const watch = vi.spyOn(MutationObserver.prototype, "observe");
    const stop = vi.spyOn(MutationObserver.prototype, "disconnect");
    draw();
    start();
    await act(async () => document.body.append(document.createElement("p")));
    expect(answer()).toBe("true");
    // The next word, where the end of the first one wasn't said.
    start();
    end();
    expect(watch).toHaveBeenCalledTimes(2);
    const stopped = new Set<unknown>(stop.mock.contexts);
    expect(watch.mock.contexts.filter((watcher) => !stopped.has(watcher))).toHaveLength(0);
    watch.mockRestore();
    stop.mockRestore();
  });

  it("listens to the element that took its place, and no more to the old one", () => {
    const view = draw();
    const old = field();
    start();
    view.rerender(<Chat tag="section" />);
    expect(answer()).toBe("false");
    fireEvent.compositionStart(old);
    expect(answer()).toBe("false");
    start();
    expect(answer()).toBe("true");
  });

  it("asks events of the browser as it asks React's", () => {
    const { result } = renderHook(() => useComposing({ current: null }));
    const asked = (init: KeyboardEventInit) =>
      result.current.isComposing(new KeyboardEvent("keydown", { key: "Enter", ...init }));
    expect(asked({ isComposing: true })).toBe(true);
    expect(asked({})).toBe(false);
  });

  it("is false on a server", () => {
    expect(renderToString(<Chat />)).toContain("false");
  });
});
