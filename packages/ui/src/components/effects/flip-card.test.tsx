import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, type RefObject, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion } from "../../../test/observers.js";
import { Slider } from "../ui/slider.js";
import {
  FlipCard,
  FlipCardBack,
  FlipCardFront,
  type FlipCardProps,
  FlipCardTrigger,
} from "./flip-card.js";

const sides = (
  <>
    <FlipCardFront>
      <p>Lisbon</p>
      <FlipCardTrigger>Show details</FlipCardTrigger>
    </FlipCardFront>
    <FlipCardBack>
      <p>Capital of Portugal</p>
      <a href="#map">Map</a>
      <FlipCardTrigger>Back to the front</FlipCardTrigger>
    </FlipCardBack>
  </>
);

testEffectContract({
  slug: "flip-card",
  render: (props) => <FlipCard {...props}>{sides}</FlipCard>,
});

const onFlippedChange = vi.fn();
const show = (props: FlipCardProps = {}) =>
  render(
    <FlipCard data-testid="card" onFlippedChange={onFlippedChange} {...props}>
      {sides}
    </FlipCard>,
  );
const card = () => screen.getByTestId("card");
const side = (name: "front" | "back") =>
  document.querySelector<HTMLElement>(`[data-slot=flip-card-${name}]`) as HTMLElement;
const isUp = (name: "front" | "back") =>
  !side(name).hasAttribute("inert") && !side(name).hasAttribute("aria-hidden");
const up = () => (["front", "back"] as const).filter(isUp).join();
const button = (name: string) => screen.getByRole("button", { name, hidden: true });
const angle = () => Number(card().style.getPropertyValue("--glowyx-flip-card-turn"));
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const mouse = { pointerType: "mouse" };
/** A click of a mouse, which has a count. That of a key has none. */
const click = (target: Element) => fireEvent.click(target, { detail: 1 });

function Outside({ refs: [front, trigger, back] }: { refs: RefObject<HTMLElement | null>[] }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setFlipped(!flipped)}>
        All
      </button>
      <FlipCard flipped={flipped} onFlippedChange={setFlipped}>
        <FlipCardFront ref={front as RefObject<HTMLElement>} className="mine">
          <FlipCardTrigger ref={trigger as RefObject<HTMLElement>}>Show</FlipCardTrigger>
        </FlipCardFront>
        <FlipCardBack ref={back as RefObject<HTMLElement>}>
          <FlipCardTrigger>Hide</FlipCardTrigger>
        </FlipCardBack>
      </FlipCard>
    </>
  );
}

describe("FlipCard", () => {
  beforeEach(() => {
    onFlippedChange.mockClear();
    vi.useFakeTimers({
      toFake: [
        "setTimeout",
        "clearTimeout",
        "requestAnimationFrame",
        "cancelAnimationFrame",
        "performance",
      ],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("turns over when its trigger is pressed, and back again", () => {
    show();
    expect(up()).toBe("front");
    click(button("Show details"));
    expect(onFlippedChange).toHaveBeenCalledExactlyOnceWith(true, {
      reason: "trigger-press",
      event: expect.any(Event),
    });
    pass(600);
    expect(up()).toBe("back");
    expect(card()).toHaveAttribute("data-flipped");
    expect(side("back")).not.toHaveAttribute("data-turning");
    click(button("Back to the front"));
    pass(600);
    expect(up()).toBe("front");
    expect(onFlippedChange).toHaveBeenCalledTimes(2);
  });

  it("changes the sides at the half turn, and the focus with them", () => {
    show();
    const first = button("Show details");
    first.focus();
    click(first);
    pass(150);
    expect(side("front")).toHaveAttribute("data-turning", "y");
    expect([up(), document.activeElement]).toEqual(["front", first]);
    pass(150);
    expect(up()).toBe("back");
    const second = button("Back to the front");
    expect(second).toHaveFocus();
    // So that a screen reader reads the side, once.
    expect(second).toHaveAccessibleDescription(/Capital of Portugal/);
    second.blur();
    expect(second).not.toHaveAccessibleDescription();
  });

  it("gives the focus to a side without a trigger, and to one that scrolls", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { unmount } = render(
      <FlipCard duration={0}>
        <FlipCardFront>
          <FlipCardTrigger>Turn</FlipCardTrigger>
        </FlipCardFront>
        <FlipCardBack>The back</FlipCardBack>
      </FlipCard>,
    );
    button("Turn").focus();
    click(button("Turn"));
    expect(side("back")).toHaveFocus();
    unmount();

    show({ duration: 0, height: "front" });
    vi.spyOn(side("back"), "scrollHeight", "get").mockReturnValue(400);
    button("Show details").focus();
    click(button("Show details"));
    expect(side("back")).toHaveFocus();
  });

  it("begins a side that scrolls at its top each time", () => {
    show({ duration: 0, height: "front" });
    click(button("Show details"));
    side("back").scrollTop = 80;
    click(button("Back to the front"));
    click(button("Show details"));
    expect(side("back").scrollTop).toBe(0);
  });

  it("leaves the focus alone where it is elsewhere", () => {
    const turn = (flipped: boolean) => (
      <>
        <button type="button">Turn all</button>
        <FlipCard flipped={flipped} duration={0}>
          {sides}
        </FlipCard>
      </>
    );
    const { rerender } = render(turn(false));
    button("Turn all").focus();
    rerender(turn(true));
    expect(up()).toBe("back");
    expect(button("Turn all")).toHaveFocus();
  });

  it("goes back from the angle it has come to", () => {
    const turn = (flipped: boolean) => (
      <FlipCard data-testid="card" flipped={flipped}>
        {sides}
      </FlipCard>
    );
    const { rerender } = render(turn(false));
    rerender(turn(true));
    pass(350);
    const there = angle();
    expect(there).toBeGreaterThan(0.5);
    expect(there).toBeLessThan(1);
    rerender(turn(false));
    expect(angle()).toBe(there);
    pass(50);
    expect(angle()).toBeLessThan(there);
    pass(600);
    expect([angle(), up()]).toEqual([0, "front"]);
  });

  it("stays where its owner holds it", () => {
    show({ flipped: false });
    click(button("Show details"));
    pass(600);
    expect(onFlippedChange).toHaveBeenCalledExactlyOnceWith(true, expect.anything());
    expect(up()).toBe("front");
  });

  it("is drawn with the back up on a server too", () => {
    const html = renderToString(<FlipCard defaultFlipped>{sides}</FlipCard>);
    const box = document.createElement("div");
    box.innerHTML = html;
    expect(box.querySelector("[data-flip-card-side=down]")?.textContent).toContain("Lisbon");
    expect(box.querySelector("[data-flip-card-side=down]")).toHaveAttribute("inert");
  });

  it("changes the side at once with reduced motion, and without a duration", () => {
    act(() => setReducedMotion(true));
    const { unmount } = show();
    click(button("Show details"));
    expect(up()).toBe("back");
    expect(side("back")).not.toHaveAttribute("data-turning");
    unmount();
    act(() => setReducedMotion(false));
    show({ duration: 0 });
    click(button("Show details"));
    expect(up()).toBe("back");
  });

  it("means the same side with a double click, and rests while Enter is held", () => {
    show();
    const first = button("Show details");
    click(first);
    click(first);
    expect(onFlippedChange).toHaveBeenCalledOnce();
    expect(fireEvent.keyDown(first, { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(first, { key: "Enter", repeat: true })).toBe(false);
  });

  it("asks the caller's own handler first", () => {
    render(
      <FlipCard onFlippedChange={onFlippedChange}>
        <FlipCardFront>
          <FlipCardTrigger onClick={(event) => event.preventDefault()}>Turn</FlipCardTrigger>
        </FlipCardFront>
        <FlipCardBack>
          <FlipCardTrigger>Back</FlipCardTrigger>
        </FlipCardBack>
      </FlipCard>,
    );
    click(button("Turn"));
    expect(onFlippedChange).not.toHaveBeenCalled();
  });

  describe("pressAnywhere", () => {
    it("turns it for a press on a free part, but not on a link or a button", () => {
      show({ pressAnywhere: true, duration: 0 });
      click(screen.getByText("Lisbon"));
      expect(onFlippedChange).toHaveBeenLastCalledWith(
        true,
        expect.objectContaining({ reason: "card-press" }),
      );
      expect(up()).toBe("back");
      click(screen.getByRole("link"));
      expect(up()).toBe("back");
      click(button("Back to the front"));
      expect(onFlippedChange).toHaveBeenCalledTimes(2);
      expect(up()).toBe("front");
    });

    it("leaves a slider alone, and a drag that began in a field", () => {
      render(
        <FlipCard pressAnywhere duration={0} onFlippedChange={onFlippedChange}>
          <FlipCardFront>
            <p>Lisbon</p>
            <Slider aria-label="Level" defaultValue={50} />
            <input aria-label="Name" />
            <FlipCardTrigger>Turn</FlipCardTrigger>
          </FlipCardFront>
          <FlipCardBack>
            <FlipCardTrigger>Back</FlipCardTrigger>
          </FlipCardBack>
        </FlipCard>,
      );
      click(document.querySelector("[data-slot=slider-track]") as Element);
      // Let go outside the field, the click belongs to what holds both places.
      fireEvent.pointerDown(screen.getByRole("textbox"));
      click(side("front"));
      expect(onFlippedChange).not.toHaveBeenCalled();
      fireEvent.pointerDown(screen.getByText("Lisbon"));
      click(screen.getByText("Lisbon"));
      expect(up()).toBe("back");
      // It has had the focus, and is as free to press as before.
      side("back").tabIndex = -1;
      click(side("back"));
      expect(up()).toBe("front");
    });

    it("leaves selected text alone", () => {
      show({ pressAnywhere: true, duration: 0 });
      const words = screen.getByText("Lisbon");
      getSelection()?.selectAllChildren(words);
      click(words);
      expect(up()).toBe("front");
      getSelection()?.removeAllRanges();
      click(words);
      expect(up()).toBe("back");
    });

    it("is off by itself", () => {
      show();
      click(screen.getByText("Lisbon"));
      expect(onFlippedChange).not.toHaveBeenCalled();
    });
  });

  describe("flipOn hover", () => {
    it("turns while a mouse rests on it, and back when it has gone", () => {
      show({ flipOn: "hover" });
      fireEvent.pointerEnter(card(), mouse);
      pass(50);
      fireEvent.pointerLeave(card(), mouse);
      pass(1000);
      expect(onFlippedChange).not.toHaveBeenCalled();
      fireEvent.pointerEnter(card(), mouse);
      pass(130);
      pass(700);
      expect(up()).toBe("back");
      fireEvent.pointerLeave(card(), mouse);
      pass(130);
      pass(700);
      expect(up()).toBe("front");
      expect(onFlippedChange.mock.calls.map(([flipped, { reason }]) => [flipped, reason])).toEqual([
        [true, "hover"],
        [false, "hover"],
      ]);
    });

    // React draws what a timer asks for a little later, and the mouse may be back by then.
    it("turns again for a mouse that is back just as it turns to its front", () => {
      show({ flipOn: "hover" });
      fireEvent.pointerEnter(card(), mouse);
      pass(120);
      pass(700);
      expect(up()).toBe("back");
      fireEvent.pointerLeave(card(), mouse);
      act(() => {
        vi.advanceTimersByTime(120);
        fireEvent.pointerEnter(card(), mouse);
      });
      pass(120);
      pass(700);
      expect(onFlippedChange.mock.calls.map(([flipped]) => flipped)).toEqual([true, false, true]);
      expect(up()).toBe("back");
    });

    it("doesn't turn for a finger, or without being asked to", () => {
      const { unmount } = show({ flipOn: "hover" });
      fireEvent.pointerEnter(card(), { pointerType: "touch" });
      pass(800);
      unmount();
      show();
      fireEvent.pointerEnter(card(), mouse);
      pass(800);
      expect(onFlippedChange).not.toHaveBeenCalled();
    });

    it("doesn't undo what a press wanted too", () => {
      show({ flipOn: "hover" });
      fireEvent.pointerEnter(card(), mouse);
      pass(130);
      pass(320);
      // Aimed at the front's button, which has just turned away.
      click(button("Back to the front"));
      pass(600);
      expect(up()).toBe("back");
      click(button("Back to the front"));
      pass(600);
      expect(up()).toBe("front");
    });

    it("stays as a trigger has turned it", () => {
      show({ flipOn: "hover" });
      click(button("Show details"));
      pass(600);
      fireEvent.pointerEnter(card(), mouse);
      pass(200);
      fireEvent.pointerLeave(card(), mouse);
      pass(130);
      pass(700);
      expect(up()).toBe("back");
    });
  });

  it("says in development when a side has no trigger", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bare = (
      <>
        <FlipCardFront>Front</FlipCardFront>
        <FlipCardBack>Back</FlipCardBack>
      </>
    );
    const { rerender } = render(<FlipCard flipped={false}>{bare}</FlipCard>);
    render(
      <FlipCard>
        {bare}
        <FlipCardTrigger>Turn</FlipCardTrigger>
      </FlipCard>,
    );
    expect(warn).not.toHaveBeenCalled();
    rerender(
      <FlipCard flipped={false} pressAnywhere>
        {bare}
      </FlipCard>,
    );
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("FlipCardTrigger"));
  });

  it("turns both ways with one trigger beside the sides", () => {
    render(
      <FlipCard duration={0}>
        <FlipCardFront>Front</FlipCardFront>
        <FlipCardBack>Back</FlipCardBack>
        <FlipCardTrigger>Turn</FlipCardTrigger>
      </FlipCard>,
    );
    button("Turn").focus();
    click(button("Turn"));
    expect(up()).toBe("back");
    expect(button("Turn")).toHaveFocus();
    click(button("Turn"));
    expect(up()).toBe("front");
  });

  it("hands on refs, and works in StrictMode under a button outside", async () => {
    const refs = [createRef<HTMLElement>(), createRef<HTMLElement>(), createRef<HTMLElement>()];
    const { container } = render(<Outside refs={refs} />, { wrapper: StrictMode });
    expect(refs.map((ref) => ref.current)).toEqual([side("front"), button("Show"), side("back")]);
    expect(side("front")).toHaveClass("mine");
    click(button("All"));
    pass(600);
    expect(up()).toBe("back");
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});
