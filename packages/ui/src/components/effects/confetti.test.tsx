import { render } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireConfetti } from "../../lib/fire-confetti.js";
import { Confetti } from "./confetti.js";

vi.mock("../../lib/fire-confetti.js", () => ({ fireConfetti: vi.fn() }));
const fired = vi.mocked(fireConfetti);

/** Ends the showers that fly. */
let land: () => void;

beforeEach(() => {
  fired.mockReset();
  const ends: (() => void)[] = [];
  fired.mockImplementation(() => new Promise((resolve) => ends.push(resolve)));
  land = () => {
    for (const end of ends.splice(0)) end();
  };
});

describe("Confetti", () => {
  it("fires when the value changes, and not for the one that it begins with", () => {
    const { rerender, container } = render(<Confetti fire="A1" preset="sides" count={40} />);
    expect(fired).not.toHaveBeenCalled();
    rerender(<Confetti fire="A1" preset="sides" count={40} />);
    expect(fired).not.toHaveBeenCalled();
    rerender(<Confetti fire="A2" preset="sides" count={40} />);
    expect(fired).toHaveBeenCalledExactlyOnceWith({ preset: "sides", count: 40 });
    expect(container).toBeEmptyDOMElement();
  });

  it.each([undefined, null, "", 0, false, Number.NaN])("doesn't fire for %s", (empty) => {
    const { rerender } = render(<Confetti fire="A1" />);
    rerender(<Confetti fire={empty} />);
    expect(fired).not.toHaveBeenCalled();
    // The same value once more is a change again.
    rerender(<Confetti fire="A1" />);
    expect(fired).toHaveBeenCalledTimes(1);
  });

  it("fires for the first order that comes in", () => {
    const { rerender } = render(<Confetti fire={undefined} />);
    rerender(<Confetti fire="A1" />);
    expect(fired).toHaveBeenCalledTimes(1);
  });

  it("fires at once with onMount, and once under StrictMode", () => {
    render(
      <StrictMode>
        <Confetti onMount />
      </StrictMode>,
    );
    expect(fired).toHaveBeenCalledTimes(1);
    render(<Confetti onMount fire="A1" />);
    expect(fired).toHaveBeenCalledTimes(2);
  });

  it("waits with onMount for a value that isn't there yet", () => {
    const { rerender } = render(<Confetti onMount fire={undefined} />);
    expect(fired).not.toHaveBeenCalled();
    rerender(<Confetti onMount fire="A1" />);
    expect(fired).toHaveBeenCalledTimes(1);
  });

  it("doesn't fire when only onMount or the looks change", () => {
    const { rerender } = render(<Confetti fire="A1" />);
    rerender(<Confetti fire="A1" onMount colors={["teal"]} />);
    expect(fired).not.toHaveBeenCalled();
  });

  it("hands on the ref, which has its element by then", () => {
    const from = createRef<HTMLButtonElement>();
    fired.mockImplementation((options) => {
      expect(options?.from).toBe(from);
      expect(from.current?.localName).toBe("button");
      return Promise.resolve();
    });
    render(
      <>
        <Confetti onMount from={from} />
        <button type="button" ref={from}>
          Order
        </button>
      </>,
    );
    expect(fired).toHaveBeenCalledTimes(1);
  });

  it("calls the newest onDone when the last piece is gone", async () => {
    const old = vi.fn();
    const onDone = vi.fn();
    const { rerender } = render(<Confetti onMount onDone={old} />);
    rerender(<Confetti onMount onDone={onDone} />);
    await Promise.resolve();
    expect(onDone).not.toHaveBeenCalled();
    land();
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(old).not.toHaveBeenCalled();
  });

  it("calls nothing any more once it is gone", async () => {
    const onDone = vi.fn();
    const { unmount } = render(<Confetti onMount onDone={onDone} />);
    unmount();
    land();
    await new Promise((resolve) => setTimeout(resolve));
    expect(onDone).not.toHaveBeenCalled();
  });

  it("renders nothing on a server", () => {
    expect(renderToString(<Confetti onMount fire="A1" />)).toBe("");
    expect(fired).not.toHaveBeenCalled();
  });
});
