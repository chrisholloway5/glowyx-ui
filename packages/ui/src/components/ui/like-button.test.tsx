import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LikeButton, type LikeButtonProps } from "./like-button.js";

const button = () => screen.getByRole("button");
const part = (name: string) => document.querySelector(`[data-slot=like-button-${name}]`);
const press = () => fireEvent.click(button());

/** Draws it in English, whatever the machine speaks. */
const Like = (props: LikeButtonProps) => <LikeButton locale="en-US" {...props} />;

/** Holds `pressed` as a page does, and offers a way to set it from outside. */
function Held({ refuses = false, ...props }: LikeButtonProps & { refuses?: boolean }) {
  const [pressed, setPressed] = useState(false);
  return (
    <>
      <Like {...props} pressed={pressed} onPressedChange={(next) => !refuses && setPressed(next)} />
      <i data-testid="set" onClick={() => setPressed(true)} aria-hidden="true" />
      <i data-testid="unset" onClick={() => setPressed(false)} aria-hidden="true" />
    </>
  );
}

let reduced = false;
beforeEach(() => {
  reduced = false;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query.includes("reduce"),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("LikeButton", () => {
  it("is a toggle button that answers a press and can be taken back", async () => {
    const onPressedChange = vi.fn();
    render(<Like onPressedChange={onPressedChange} />);
    expect(button()).toHaveAccessibleName("Like");
    expect(button()).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button());
    expect(button()).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{Enter}");
    expect(button()).toHaveAttribute("aria-pressed", "false");
    expect(onPressedChange.mock.calls.map(([pressed]) => pressed)).toEqual([true, false]);
  });

  it("moves defaultCount up and back by one", () => {
    render(<Like defaultCount={128} />);
    expect(button()).toHaveAccessibleName("Like 128");
    press();
    expect(button()).toHaveAccessibleName("Like 129");
    press();
    expect(button()).toHaveAccessibleName("Like 128");
    press();
    press();
    press();
    expect(button()).toHaveAccessibleName("Like 129");
  });

  it("takes a like off a defaultCount that has it in already", () => {
    render(<Like defaultCount={128} defaultPressed />);
    expect(button()).toHaveAccessibleName("Like 128");
    press();
    expect(button()).toHaveAccessibleName("Like 127");
  });

  it("moves defaultCount with a `pressed` that is set back", () => {
    render(<Held defaultCount={128} />);
    press();
    expect(button()).toHaveAccessibleName("Like 129");
    fireEvent.click(screen.getByTestId("unset"));
    expect(button()).toHaveAccessibleName("Like 128");
  });

  it("shows count as it is given, whatever is pressed", () => {
    const { rerender } = render(<Like count={128} />);
    press();
    expect(button()).toHaveAccessibleName("Like 128");
    rerender(<Like count={140} />);
    expect(button()).toHaveAccessibleName("Like 140");
  });

  it("stays as it is when the change is cancelled", () => {
    render(<Like defaultCount={5} onPressedChange={(_, details) => details.cancel()} />);
    press();
    expect(button()).toHaveAttribute("aria-pressed", "false");
    expect(button()).toHaveAccessibleName("Like 5");
    expect(part("burst")).toBeNull();
  });

  it("holds the shown number in its name and the full one in its description", () => {
    const { rerender } = render(<Like count={12_400} aria-describedby="note" />);
    expect(button()).toHaveAccessibleName("Like 12K");
    expect(part("count")).toHaveTextContent("12K");
    expect(button()).toHaveAccessibleDescription("12,400");
    expect(button().getAttribute("aria-describedby")).toMatch(/^note ./);
    rerender(<Like count={999} />);
    expect(button()).not.toHaveAccessibleDescription();
    rerender(<Like count={12_400} format={{ notation: "standard" }} />);
    expect(button()).toHaveAccessibleName("Like 12,400");
    expect(button()).not.toHaveAccessibleDescription();
    rerender(<Like count={12_400} locale="de-DE" label="Gefällt mir" />);
    expect(button()).toHaveAccessibleName("Gefällt mir 12.400");
  });

  it("keeps every id it is described by, whatever the ids are called", () => {
    render(<Like count={12_400} aria-describedby="block hidden" />);
    expect(button().getAttribute("aria-describedby")).toMatch(/^block hidden ./);
  });

  it("writes the full number when the short one is rounded in steps", () => {
    const format = { roundingIncrement: 5, minimumFractionDigits: 1, maximumFractionDigits: 1 };
    render(<Like count={12_345} format={format as Intl.NumberFormatOptions} />);
    expect(button()).toHaveAccessibleName("Like 12.5K");
    expect(button()).toHaveAccessibleDescription("12,345");
  });

  it.each([0, -1, Number.NaN, null, undefined])("shows no number for %s", (count) => {
    render(<Like count={count} />);
    expect(part("count")).toBeNull();
    expect(button()).toHaveAccessibleName("Like");
  });

  it("is an icon alone without a count, pressed too", () => {
    render(<Like />);
    press();
    expect(part("count")).toBeNull();
    expect(button()).toHaveAccessibleName("Like");
  });

  it("begins to count at a first like", () => {
    render(<Like defaultCount={0} />);
    expect(part("count")).toBeNull();
    press();
    expect(button()).toHaveAccessibleName("Like 1");
  });

  it("never counts below zero", () => {
    render(<Like defaultCount={0} defaultPressed />);
    press();
    expect(part("count")).toBeNull();
    press();
    expect(part("count")).toBeNull();
  });

  it("does nothing while it is disabled", () => {
    render(<Like disabled defaultCount={3} />);
    press();
    expect(button()).toBeDisabled();
    expect(button()).toHaveAccessibleName("Like 3");
  });

  it("writes en-US on a server, whatever language it runs in", () => {
    expect(renderToString(<LikeButton count={12_400} />)).toContain("Like 12K");
  });

  it("passes props, classes and a ref to the button", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <LikeButton
        ref={ref}
        locale="en-US"
        id="mine"
        className="px-1"
        icon="star"
        size="sm"
        variant="outline"
      />,
    );
    expect(ref.current).toBe(button());
    expect(button()).toHaveAttribute("id", "mine");
    expect(button()).toHaveAttribute("type", "button");
    expect(button()).toHaveClass("px-1");
    expect(button()).toHaveAttribute("data-size", "sm");
    expect(button()).toHaveAttribute("data-variant", "outline");
    expect(document.querySelector("[data-slot=star-toggle-icon]")).toBeInTheDocument();
  });
});

describe("the burst", () => {
  it("comes with a press and is gone after half a second", () => {
    vi.useFakeTimers();
    render(
      <StrictMode>
        <Like />
      </StrictMode>,
    );
    expect(part("burst")).toBeNull();
    press();
    expect(part("burst")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-slot=like-button-speck]")).toHaveLength(6);
    act(() => vi.advanceTimersByTime(520));
    expect(part("burst")).toBeNull();
  });

  it("doesn't come when a like is taken back, and ends with it", () => {
    render(<Like />);
    press();
    press();
    expect(part("burst")).toBeNull();
  });

  it("doesn't come for what the page sets, nor when it sets it back", () => {
    const { unmount } = render(<Held />);
    fireEvent.click(screen.getByTestId("set"));
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(part("burst")).toBeNull();
    // An unlike that couldn't be saved.
    press();
    fireEvent.click(screen.getByTestId("set"));
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(part("burst")).toBeNull();
    unmount();
    // One that the page doesn't take.
    render(<Held refuses />);
    press();
    expect(part("burst")).toBeNull();
  });

  it("waits a while for the page's answer, but not for ever", () => {
    vi.useFakeTimers();
    render(<Held refuses />);
    press();
    act(() => vi.advanceTimersByTime(900));
    fireEvent.click(screen.getByTestId("set"));
    expect(part("burst")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("unset"));
    press();
    act(() => vi.advanceTimersByTime(5_000));
    fireEvent.click(screen.getByTestId("set"));
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(part("burst")).toBeNull();
  });

  it("begins at most once in 300 ms", () => {
    vi.useFakeTimers();
    render(<Like />);
    press();
    act(() => vi.advanceTimersByTime(100));
    press();
    press();
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(part("burst")).toBeNull();
    act(() => vi.advanceTimersByTime(300));
    press();
    press();
    expect(part("burst")).toBeInTheDocument();
  });

  it("can be left out", () => {
    render(<Like showBurst={false} />);
    press();
    expect(part("burst")).toBeNull();
  });
});

describe("the number", () => {
  const rolling = () => [part("out")?.textContent, part("in")?.textContent];
  /** What a layer shows, with a dot for each character that is only there for its width. */
  const seen = (name: string) =>
    [...(part(name)?.children ?? [])]
      .map((run) =>
        run.className.includes("invisible")
          ? ".".repeat((run.textContent ?? "").length)
          : run.textContent,
      )
      .join("");

  it("rolls the digits that change, and leaves the others", () => {
    vi.useFakeTimers();
    render(<Like defaultCount={1_239} format={{ notation: "standard" }} />);
    expect(rolling()).toEqual([undefined, undefined]);
    press();
    expect([seen("still"), seen("out"), seen("in")]).toEqual(["1,2..", "...39", "...40"]);
    expect(part("count")).toHaveAttribute("data-direction", "up");
    act(() => vi.advanceTimersByTime(300));
    expect(rolling()).toEqual([undefined, undefined]);
    expect(part("count")).toHaveTextContent("1,240");
    press();
    expect(part("count")).toHaveAttribute("data-direction", "down");
  });

  it("changes without a roll when its shape changes", () => {
    render(<Like defaultCount={999} />);
    press();
    expect(part("count")).toHaveTextContent("1K");
    expect(rolling()).toEqual([undefined, undefined]);
  });

  it("doesn't roll into another language", () => {
    const { rerender } = render(<Like count={1_250} />);
    rerender(<Like count={1_250} locale="fr" />);
    expect(rolling()).toEqual([undefined, undefined]);
  });
});

it("stands still with reduced motion", () => {
  reduced = true;
  render(<Like defaultCount={128} />);
  press();
  expect(button()).toHaveAccessibleName("Like 129");
  expect(part("burst")).toBeNull();
  expect(part("in")).toBeNull();
});
