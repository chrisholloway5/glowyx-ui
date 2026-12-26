import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { useWindowOrder, windowOrder } from "./use-window-order.js";

function Win({ name, open = true }: { name: string; open?: boolean }) {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const { depth, isBehind, raise } = useWindowOrder(element, open);
  return (
    <div
      ref={setElement}
      tabIndex={-1}
      data-testid={name}
      data-depth={depth}
      data-behind={isBehind}
    >
      <button type="button" onClick={raise}>
        Raise {name}
      </button>
      <iframe title={`Frame of ${name}`} />
    </div>
  );
}

const depths = (...names: string[]) =>
  names.map((name) => Number(screen.getByTestId(name).dataset.depth));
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
    expect(depths("a", "b", "c")).toEqual([0, 1, 2]);
    fireEvent.click(screen.getByText("Raise a"));
    expect(depths("a", "b", "c")).toEqual([2, 0, 1]);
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
    expect(depths("a", "b", "c")).toEqual([1, 0, 0]);
    unmount();
    expect(windowOrder()).toEqual([]);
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

  it("leaves out one that a modal dialog has taken out of use, and F6 alone without any", () => {
    render(
      <>
        <div inert>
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
    await waitFor(() => expect(depths("a", "b")).toEqual([1, 0]));
  });
});
