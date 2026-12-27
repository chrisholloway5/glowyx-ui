import { Combobox } from "@base-ui/react/combobox";
import { fireEvent, render, renderHook, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PickerAddText,
  PickerRowText,
  PickerStatus,
  type PickerStatusProps,
  pickerListLabels,
  useFurtherPages,
  useLastAnswer,
} from "./people-picker-status.js";

const status = (props: Partial<PickerStatusProps>) => (
  <Combobox.Root>
    <PickerStatus
      status="ready"
      isOutdated={false}
      count={2}
      isBare={props.count === 0}
      hasMore={false}
      statusText=""
      labels={pickerListLabels}
      input={createRef<HTMLInputElement>()}
      retryButton={createRef<HTMLButtonElement>()}
      onRetry={() => {}}
      {...props}
    />
  </Combobox.Root>
);
/** What the eye sees, and what is read when that is something else. */
const texts = () => {
  const line = document.querySelector("[data-slot=picker-status]");
  // Base UI adds a sign without a width, so that the same words are read again.
  return [line?.querySelector("span"), line?.querySelector("[data-slot=picker-said]")].map((one) =>
    one?.textContent?.replace("\u2060", ""),
  );
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PickerStatus", () => {
  it.each<[string, Partial<PickerStatusProps>, (string | undefined)[]]>([
    ["nothing found", { count: 0 }, ["Nothing found", undefined]],
    ["the number of results", {}, ["", "2 results"]],
    ["one result", { count: 1 }, ["", "1 result"]],
    ["that there are more", { hasMore: true }, ["Showing 2", "2 results, more below"]],
    ["nothing of an empty page before the next", { count: 0, hasMore: true }, ["", undefined]],
    ["nothing before it is asked", { status: "idle", count: 0 }, ["", undefined]],
    [
      "that more is loading",
      { status: "loading-more", hasMore: true, statusText: "Loading" },
      ["Loading more", "Loading"],
    ],
    [
      "that it loads, and not how many there were",
      { status: "loading", isOutdated: true, statusText: "Loading" },
      ["", "Loading"],
    ],
    ["an error", { status: "error", count: 0 }, ["Could not load", undefined]],
    ["an error below the rows", { status: "error", hasMore: true }, ["Could not load", undefined]],
  ])("says %s", (_, props, expected) => {
    render(status(props));
    expect(texts()).toEqual(expected);
    // Read once, and not a second time with the words beside it.
    expect(document.querySelectorAll("[data-slot=picker-status] [aria-hidden]")).toHaveLength(
      expected[1] === undefined ? 0 : 1,
    );
    expect(screen.queryByRole("button") !== null).toBe(props.status === "error");
    expect(document.querySelector("[data-slot=picker-error-icon]") !== null).toBe(
      props.status === "error",
    );
  });

  it("turns a wheel for a further page and in an empty list, and not over old rows", () => {
    const { rerender } = render(status({ status: "loading-more" }));
    const wheel = () => document.querySelector("[data-slot=picker-state] [data-slot=spinner]");
    expect(wheel()).not.toBeNull();
    rerender(status({ status: "loading", isOutdated: true, count: 0 }));
    expect(wheel()).not.toBeNull();
    rerender(status({ status: "loading", isOutdated: true, count: 2 }));
    expect(wheel()).toBeNull();
    rerender(status({ count: 0 }));
    expect(wheel()).toBeNull();
  });

  it("goes back to the box from Try again, with a press and with the keys", async () => {
    const onRetry = vi.fn();
    const input = createRef<HTMLInputElement>();
    render(
      <>
        <input ref={input} />
        {status({ status: "error", input, onRetry })}
      </>,
    );
    const button = screen.getByRole("button", { name: "Try again" });
    expect(fireEvent.mouseDown(button)).toBe(false);
    await userEvent.click(button);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(input.current).toHaveFocus();
    for (const [key, shiftKey, goes, isStopped] of [
      ["ArrowUp", false, true, true],
      ["Tab", true, true, true],
      ["Tab", false, true, false],
      ["Escape", false, true, false],
      ["ArrowDown", false, false, false],
    ] as const) {
      button.focus();
      expect(fireEvent.keyDown(button, { key, shiftKey })).toBe(!isStopped);
      expect(document.activeElement === input.current).toBe(goes);
    }
  });
});

describe("PickerRowText and PickerAddText", () => {
  it("show a reason and an error only when there is one", () => {
    const { rerender } = render(
      <>
        <PickerRowText reason={undefined}>Ana</PickerRowText>
        <PickerAddText label="Create" busy={false} />
      </>,
    );
    expect(document.querySelector("[data-slot=picker-reason]")).toBeNull();
    expect(document.querySelector("[data-slot=picker-add-error]")).toBeNull();
    expect(document.querySelector("[data-slot=spinner]")).toBeNull();
    rerender(
      <>
        <PickerRowText reason="Closed">Ana</PickerRowText>
        <PickerAddText label="Create" busy error="Failed" />
      </>,
    );
    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toHaveAttribute("data-slot", "picker-add-error");
    expect(document.querySelector("[data-slot=spinner]")).not.toBeNull();
  });
});

describe("useLastAnswer", () => {
  it("keeps the answer before with its own query, while the next is on its way", () => {
    const [first, second] = [["a"], ["b"]];
    const { result, rerender } = renderHook(
      ({ items, query, isOutdated }) => useLastAnswer(items, query, isOutdated),
      { initialProps: { items: first, query: "a", isOutdated: false } },
    );
    rerender({ items: first, query: "ab", isOutdated: true });
    expect(result.current).toEqual({ items: first, query: "a" });
    rerender({ items: second, query: "ab", isOutdated: false });
    expect(result.current).toEqual({ items: second, query: "ab" });
    rerender({ items: second, query: "abc", isOutdated: true });
    expect(result.current).toEqual({ items: second, query: "ab" });
    // The same items for another query.
    rerender({ items: second, query: "abc", isOutdated: false });
    rerender({ items: second, query: "x", isOutdated: true });
    expect(result.current).toEqual({ items: second, query: "abc" });
    // A further page of the same query.
    rerender({ items: first, query: "abc", isOutdated: false });
    rerender({ items: first, query: "x", isOutdated: true });
    expect(result.current).toEqual({ items: first, query: "abc" });
  });
});

describe("useFurtherPages", () => {
  function setUp(props: { isOn?: boolean; count?: number; options?: number }) {
    const { isOn = true, count = 2, options = 2 } = props;
    const calls: ((seen: { isIntersecting: boolean }[]) => void)[] = [];
    const watched: Element[] = [];
    const disconnect = vi.fn();
    class Observer {
      constructor(call: (seen: { isIntersecting: boolean }[]) => void) {
        calls.push(call);
      }
      observe(element: Element) {
        watched.push(element);
      }
      disconnect = disconnect;
    }
    vi.stubGlobal("IntersectionObserver", Observer);
    const list = document.createElement("div");
    list.innerHTML = `<div>${"<i role=option></i>".repeat(options)}</div>`;
    const loadMore = vi.fn();
    const items: unknown[] = [];
    const view = renderHook(
      (now: { isOn: boolean }) => useFurtherPages({ list, isOn: now.isOn, items, count, loadMore }),
      { initialProps: { isOn } },
    );
    return { ...view, calls, watched, disconnect, list, loadMore };
  }

  it("watches the last option, also one in a group, and loads when it comes into view", () => {
    const { calls, watched, list, loadMore, disconnect, rerender } = setUp({});
    expect(watched).toEqual([list.querySelectorAll("[role=option]")[1]]);
    calls[0]?.([{ isIntersecting: false }]);
    expect(loadMore).not.toHaveBeenCalled();
    calls[0]?.([{ isIntersecting: true }]);
    expect(loadMore).toHaveBeenCalledTimes(1);
    rerender({ isOn: false });
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("loads at once after an empty page, and nothing while it is off or has no option", () => {
    expect(setUp({ count: 0 }).loadMore).toHaveBeenCalledTimes(1);
    const off = setUp({ count: 0, isOn: false });
    expect(off.loadMore).not.toHaveBeenCalled();
    expect(setUp({ options: 0 }).watched).toEqual([]);
    vi.stubGlobal("IntersectionObserver", undefined);
    const list = document.createElement("div");
    list.innerHTML = "<i role=option></i>";
    const loadMore = vi.fn();
    const items: unknown[] = [];
    renderHook(() => useFurtherPages({ list, isOn: true, items, count: 1, loadMore }));
    expect(loadMore).not.toHaveBeenCalled();
  });
});
