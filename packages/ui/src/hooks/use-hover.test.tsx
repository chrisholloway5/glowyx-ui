import { act, createEvent, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { type ReactNode, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseHoverOptions, useHover } from "./use-hover.js";

const change = vi.fn();

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  change.mockReset();
});

function Box({
  tag: Tag = "div",
  gone = false,
  ...options
}: UseHoverOptions & { tag?: "div" | "section"; gone?: boolean; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const hovered = useHover(ref, { onChange: change, ...options });
  return (
    <>
      <output>{String(hovered)}</output>
      {!gone && (
        <Tag ref={ref} data-testid="box">
          <button type="button">Child</button>
        </Tag>
      )}
    </>
  );
}

const send = (type: "pointerEnter" | "pointerMove" | "pointerLeave", pointerType = "mouse") =>
  act(
    () =>
      void fireEvent(
        screen.getByTestId("box"),
        createEvent[type](screen.getByTestId("box"), { pointerType }),
      ),
  );
const enter = (pointerType?: string) => send("pointerEnter", pointerType);
const leave = (pointerType?: string) => send("pointerLeave", pointerType);
const answer = () => screen.getByRole("status").textContent;
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const draw = (ui: ReactNode = <Box />) => render(ui, { wrapper: StrictMode });

describe("useHover", () => {
  it("is true while the pointer rests, and tells each turn once", () => {
    draw();
    expect(answer()).toBe("false");
    enter();
    send("pointerMove");
    expect(answer()).toBe("true");
    leave();
    expect(answer()).toBe("false");
    expect(change.mock.calls).toEqual([[true], [false]]);
  });

  it("ignores a finger and counts a hovering pen", () => {
    draw();
    enter("touch");
    send("pointerMove", "touch");
    expect(answer()).toBe("false");
    enter("pen");
    expect(answer()).toBe("true");
  });

  it("notices a pointer that was there before it could enter", () => {
    draw();
    send("pointerMove");
    expect(answer()).toBe("true");
  });

  it("waits to open and to close, and a short visit counts for nothing", () => {
    draw(<Box openDelay={200} closeDelay={100} />);
    enter();
    wait(199);
    expect(answer()).toBe("false");
    wait(1);
    expect(answer()).toBe("true");
    leave();
    wait(99);
    enter();
    wait(500);
    expect(answer()).toBe("true");
    leave();
    wait(100);
    enter();
    wait(150);
    leave();
    wait(500);
    expect(answer()).toBe("false");
    expect(change.mock.calls).toEqual([[true], [false]]);
  });

  it("leaves a wait that has begun alone when the delay changes, and takes the new one after it", () => {
    const view = draw(<Box openDelay={200} />);
    enter();
    wait(100);
    view.rerender(<Box openDelay={900} />);
    wait(100);
    expect(answer()).toBe("true");
    leave();
    enter();
    wait(899);
    expect(answer()).toBe("false");
    wait(1);
    expect(answer()).toBe("true");
  });

  it("isn't ended by a finger that comes and goes beside a resting mouse", () => {
    draw();
    enter();
    enter("touch");
    leave("touch");
    expect(answer()).toBe("true");
  });

  it("watches the page only while the pointer is there", () => {
    const begin = vi.spyOn(MutationObserver.prototype, "observe");
    const end = vi.spyOn(MutationObserver.prototype, "disconnect");
    const view = draw(<Box openDelay={200} />);
    enter();
    expect(begin).toHaveBeenCalled();
    expect(end).not.toHaveBeenCalled();
    // A short visit, before the answer has turned.
    leave();
    expect(end).toHaveBeenCalledTimes(1);
    enter();
    wait(200);
    leave();
    expect(end).toHaveBeenCalledTimes(2);
    // It goes from under the pointer.
    enter();
    view.unmount();
    expect(end).toHaveBeenCalledTimes(3);
    begin.mockRestore();
    end.mockRestore();
  });

  it("counts the wait from the first sign, however the pointer moves", () => {
    draw(<Box openDelay={200} />);
    enter();
    wait(150);
    send("pointerMove");
    wait(50);
    expect(answer()).toBe("true");
  });

  it("turns false when the element goes", () => {
    const view = draw();
    enter();
    view.rerender(<Box gone />);
    expect(answer()).toBe("false");
    expect(change).toHaveBeenLastCalledWith(false);
  });

  it("turns false when the element is replaced, and listens to the new one", () => {
    const view = draw();
    enter();
    view.rerender(<Box tag="section" />);
    expect(answer()).toBe("false");
    enter();
    expect(answer()).toBe("true");
  });

  it("turns false when somebody else takes the element away", async () => {
    const element = document.body.appendChild(document.createElement("div"));
    const { result } = renderHook(() => useHover({ current: element }, { onChange: change }));
    act(() => void fireEvent(element, createEvent.pointerEnter(element, { pointerType: "mouse" })));
    // Something else on the page.
    await act(async () => document.body.append(document.createElement("p")));
    expect(result.current).toBe(true);
    await act(async () => element.remove());
    expect(result.current).toBe(false);
    expect(change.mock.calls).toEqual([[true], [false]]);
    // Put back, as by a library that sorts.
    document.body.append(element);
    act(() => void fireEvent(element, createEvent.pointerEnter(element, { pointerType: "mouse" })));
    expect(result.current).toBe(true);
    element.remove();
  });

  it("turns false when what holds its shadow root is taken away", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    const element = document.createElement("div");
    host.attachShadow({ mode: "open" }).append(element);
    const { result } = renderHook(() => useHover({ current: element }));
    act(() => void fireEvent(element, createEvent.pointerEnter(element, { pointerType: "mouse" })));
    expect(result.current).toBe(true);
    await act(async () => host.remove());
    expect(result.current).toBe(false);
  });

  it("turns false and stays so while it is off", () => {
    const view = draw();
    enter();
    view.rerender(<Box enabled={false} />);
    expect(answer()).toBe("false");
    enter();
    expect(answer()).toBe("false");
    expect(change.mock.calls).toEqual([[true], [false]]);
  });

  it("is false in the very draw that switches it off", () => {
    const element = document.body.appendChild(document.createElement("div"));
    const answers: string[] = [];
    const view = renderHook(
      ({ enabled }) => {
        const hovered = useHover({ current: element }, { enabled });
        answers.push(`${enabled} ${hovered}`);
      },
      { initialProps: { enabled: true } },
    );
    act(() => void fireEvent(element, createEvent.pointerEnter(element, { pointerType: "mouse" })));
    view.rerender({ enabled: false });
    expect(answers).toContain("true true");
    expect(answers).not.toContain("false true");
    element.remove();
  });

  it("says false at last when the component goes, and leaves no timer", () => {
    const view = draw(<Box closeDelay={300} />);
    enter();
    leave();
    view.unmount();
    expect(change).toHaveBeenLastCalledWith(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("is false on a server", () => {
    expect(renderToString(<Box />)).toContain("false");
  });
});
