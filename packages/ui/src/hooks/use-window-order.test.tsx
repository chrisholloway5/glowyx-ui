import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { useWindowOrder, windowOrder } from "./use-window-order.js";

function Win({ name, open = true }: { name: string; open?: boolean }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const { level, isBehind, raise } = useWindowOrder(element, open);
  return (
    <div
      ref={setElement}
      tabIndex={-1}
      data-testid={name}
      data-level={level}
      data-behind={isBehind}
    >
      <button type="button" onClick={raise}>
        Raise {name}
      </button>
      <iframe title={`Frame of ${name}`} />
    </div>
  );
}

const levels = (...names: string[]) =>
  names.map((name) => Number(screen.getByTestId(name).dataset.level));
const f6 = (init = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "F6", ...init });

describe("useWindowOrder", () => {
  it("puts the newest in front, and the one that is raised", () => {
    const { rerender, unmount } = render(
      <>
        <Win name="a" />
        <Win name="b" />
        <Win name="c" />
      </>,
    );
    expect(levels("a", "b", "c")).toEqual([0, 1, 2]);
    fireEvent.click(screen.getByText("Raise a"));
    expect(levels("a", "b", "c")).toEqual([2, 0, 1]);
    expect(screen.getByTestId("a").dataset.behind).toBe("false");
    // One that closes leaves no gap, and one that isn't open can't be raised.
    rerender(
      <>
        <Win name="a" />
        <Win name="b" open={false} />
        <Win name="c" />
      </>,
    );
    fireEvent.click(screen.getByText("Raise b"));
    expect(levels("a", "b", "c")).toEqual([1, 0, 0]);
    unmount();
    expect(windowOrder()).toEqual([]);
  });

  it("keeps one that closes where it is, so that it fades away in front of the others", () => {
    const { rerender } = render(
      <>
        <Win name="a" />
        <Win name="b" />
        <Win name="c" />
      </>,
    );
    rerender(
      <>
        <Win name="a" />
        <Win name="b" />
        <Win name="c" open={false} />
      </>,
    );
    expect(levels("a", "b", "c")).toEqual([0, 1, 2]);
    expect(screen.getByTestId("b").dataset.behind).toBe("false");
  });

  it("has nine levels, and tells the nine in front apart", () => {
    const names = Array.from({ length: 12 }, (_, i) => `w${i}`);
    render(names.map((name) => <Win key={name} name={name} />));
    expect(levels(...names)).toEqual([0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8]);
    fireEvent.click(screen.getByText("Raise w9"));
    expect(levels("w9", "w11", "w10", "w8")).toEqual([8, 7, 6, 5]);
  });

  it("goes with F6 from the page through the windows, as they were opened, and back", () => {
    render(
      <>
        <button type="button">Pay</button>
        <Win name="a" />
        <Win name="b" />
      </>,
    );
    screen.getByText("Pay").focus();
    f6();
    expect(screen.getByTestId("a")).toHaveFocus();
    act(() => screen.getByText("Raise a").click());
    f6();
    expect(screen.getByTestId("b")).toHaveFocus();
    f6();
    expect(screen.getByText("Pay")).toHaveFocus();
    f6({ shiftKey: true });
    expect(screen.getByTestId("b")).toHaveFocus();
    f6({ ctrlKey: true });
    expect(screen.getByTestId("b")).toHaveFocus();
  });

  it("goes back with F6 to what had the focus when a window opened and took it", () => {
    render(
      <>
        <button type="button">Pay</button>
        <Win name="a" />
        <div data-base-ui-portal="">
          <button type="button">In a menu of a</button>
        </div>
      </>,
    );
    screen.getByText("Pay").focus();
    screen.getByTestId("a").focus();
    screen.getByText("In a menu of a").focus();
    screen.getByText("Raise a").focus();
    f6();
    expect(screen.getByText("Pay")).toHaveFocus();
  });

  it("leaves out one that a modal dialog has taken out of use, and F6 alone without any", () => {
    render(
      <>
        {/* By hand, as React 18 doesn't know the attribute. */}
        <div ref={(box) => void box?.toggleAttribute("inert", true)}>
          <Win name="a" />
        </div>
        <Win name="b" />
      </>,
    );
    f6();
    expect(screen.getByTestId("b")).toHaveFocus();
  });

  it("brings one to the front when a frame in it takes the focus", async () => {
    render(
      <>
        <Win name="a" />
        <Win name="b" />
      </>,
    );
    screen.getByTitle("Frame of a").focus();
    fireEvent.blur(window);
    await waitFor(() => expect(levels("a", "b")).toEqual([1, 0]));
  });
});
