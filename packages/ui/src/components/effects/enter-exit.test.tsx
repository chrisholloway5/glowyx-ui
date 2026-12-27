import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setAnimations } from "../../../test/observers.js";
import { EnterExit, type EnterExitProps } from "./enter-exit.js";

testEffectContract({
  slug: "enter-exit",
  render: (props) => (
    <EnterExit show {...props}>
      Saved
    </EnterExit>
  ),
});

/** Makes the way out last until `end` is called. */
function lasting() {
  let end = () => {};
  const finished = new Promise<Animation>((resolve) => {
    end = () => resolve({} as Animation);
  });
  const effect = { getComputedTiming: () => ({ endTime: 200 }) } as unknown as AnimationEffect;
  setAnimations([{ playState: "running", finished, effect, finish: vi.fn() }]);
  return async () => {
    setAnimations([]);
    await act(async () => end());
  };
}

const box = () => document.querySelector<HTMLElement>("[data-glowyx-enter-exit]");
const variable = (name: string) => box()?.style.getPropertyValue(`--glowyx-enter-exit-${name}`);

/** A message that is empty as soon as it goes, as most are. */
const Message = ({ text, ...props }: { text?: string } & Omit<EnterExitProps, "show">) => (
  <EnterExit show={text !== undefined} {...props}>
    {text}
  </EnterExit>
);

function Hint() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button">Before</button>
      <EnterExit show={open}>
        <button type="button" onClick={() => setOpen(false)}>
          Got it
        </button>
      </EnterExit>
      <button type="button">After</button>
    </>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("EnterExit", () => {
  it("draws nothing while it isn't shown, on the server neither", () => {
    expect(renderToString(<EnterExit show={false}>Saved</EnterExit>)).toBe("");
    const { rerender } = render(<Message />);
    expect(box()).toBeNull();
    rerender(<Message text="Saved" />);
    expect(box()).toHaveTextContent("Saved");
    expect(box()).toHaveAttribute("data-open");
    expect(box()).not.toHaveAttribute("aria-hidden");
  });

  it("keeps its last words until it has left, out of everybody's reach", async () => {
    const onExited = vi.fn();
    const { rerender } = render(<Message text="Saved" onExited={onExited} />);
    const end = lasting();
    rerender(<Message onExited={onExited} />);
    expect(box()).toHaveTextContent("Saved");
    expect(box()).toHaveAttribute("inert");
    expect(box()).toHaveAttribute("aria-hidden", "true");
    expect(box()).toHaveAttribute("data-ending-style");
    expect(onExited).not.toHaveBeenCalled();
    await end();
    expect(box()).toBeNull();
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it("turns round on the way with the same element and the new words", async () => {
    const onExited = vi.fn();
    const { rerender } = render(<Message text="Saved" onExited={onExited} />);
    const first = box();
    const end = lasting();
    rerender(<Message onExited={onExited} />);
    rerender(<Message text="Sent" onExited={onExited} />);
    expect(box()).toBe(first);
    expect(box()).toHaveTextContent("Sent");
    expect(box()).not.toHaveAttribute("inert");
    expect(box()).not.toHaveAttribute("data-starting-style");
    await end();
    expect(box()).toHaveTextContent("Sent");
    expect(onExited).not.toHaveBeenCalled();
  });

  it("changes its words while it is shown", () => {
    const { rerender } = render(<Message text="Saved" />);
    rerender(<Message text="Saved again" />);
    expect(box()).toHaveTextContent("Saved again");
  });

  it("tells that it has gone once in StrictMode, and never for one that wasn't there", () => {
    const onExited = vi.fn();
    const { rerender } = render(<Message onExited={onExited} />, { wrapper: StrictMode });
    expect(onExited).not.toHaveBeenCalled();
    rerender(<Message text="Saved" onExited={onExited} />);
    rerender(<Message onExited={onExited} />);
    expect(box()).toBeNull();
    expect(onExited).toHaveBeenCalledTimes(1);
  });

  it("stays on the page with keepMounted, hidden, and what was typed is still there", async () => {
    const user = userEvent.setup();
    const form = (show: boolean) => (
      <EnterExit show={show} keepMounted>
        <input aria-label="City" />
      </EnterExit>
    );
    const { rerender } = render(form(false));
    expect(box()).not.toBeVisible();
    rerender(form(true));
    await user.type(screen.getByRole("textbox"), "Oslo");
    rerender(form(false));
    expect(box()).toHaveAttribute("hidden");
    rerender(form(true));
    expect(box()).toBeVisible();
    expect(screen.getByRole("textbox")).toHaveValue("Oslo");
  });

  it("writes its times as CSS, and takes nonsense for none", () => {
    const { rerender } = render(<Message text="Saved" />);
    expect([variable("time"), variable("delay")]).toEqual([
      "var(--glowyx-enter-exit-duration,0.2s)",
      "0s",
    ]);
    rerender(<Message text="Saved" duration={0.5} delay={1} />);
    expect([variable("time"), variable("delay")]).toEqual(["0.5s", "1s"]);
    rerender(<Message text="Saved" duration={Number.NaN} delay={-1} />);
    expect([variable("time"), variable("delay")]).toEqual(["0s", "0s"]);
  });

  describe("with the focus inside", () => {
    it("hands it on to what follows", async () => {
      const user = userEvent.setup();
      render(<Hint />);
      const end = lasting();
      act(() => screen.getByRole("button", { name: "Got it" }).focus());
      await user.keyboard("{Enter}");
      expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
      await end();
      expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });

    it("leaves it alone when it is elsewhere, or moved by the page", () => {
      const { rerender } = render(<Message text="Saved" />);
      const elsewhere = document.createElement("button");
      document.body.append(elsewhere);
      elsewhere.focus();
      rerender(<Message />);
      expect(elsewhere).toHaveFocus();
      elsewhere.remove();
    });
  });
});
