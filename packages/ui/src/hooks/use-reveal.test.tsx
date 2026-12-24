import { act, fireEvent, render, screen } from "@testing-library/react";
import { createElement, type ReactNode, StrictMode, useRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MockIntersectionObserver,
  setAnimations,
  setReducedMotion,
  triggerIntersection,
} from "../../test/observers.js";
import { useReveal } from "./use-reveal.js";

function Reveal({
  as: As = "span",
  replay,
  subject,
  href,
}: {
  as?: "span" | "div";
  replay?: boolean;
  subject?: string;
  href?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, settle] = useReveal(ref, { replay, subject });
  const text = (
    <As ref={ref as never} data-testid="reveal" data-state={state} onAnimationEnd={settle}>
      Light
    </As>
  );
  return href ? <a href={href}>{text}</a> : text;
}

const element = () => screen.getByTestId("reveal");
const state = () => element().dataset.state;
const seen = (on: boolean) => act(() => triggerIntersection(element(), on));
const end = () => fireEvent.animationEnd(element());

/** jsdom calls anything that script focuses `:focus-visible`, so the test says what it is. */
function stubFocusVisible(el: Element, visible: boolean) {
  vi.spyOn(el, "matches").mockImplementation((selector) =>
    selector === ":focus-visible" ? visible : Element.prototype.matches.call(el, selector),
  );
}

/** What an event listener throws. The browser reports it and goes on, so nothing else fails. */
function thrownBy(run: () => void): unknown[] {
  const errors: unknown[] = [];
  const onError = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.error);
  };
  window.addEventListener("error", onError);
  run();
  window.removeEventListener("error", onError);
  return errors;
}

beforeEach(() => {
  // Something is running. Without it every reveal has ended when it mounts.
  setAnimations([{ animationName: "any" }]);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useReveal", () => {
  it("starts as the server sent it", () => {
    expect(renderToString(<Reveal />)).toContain('data-state="auto"');
    render(<Reveal />);
    expect(state()).toBe("auto");
    end();
    expect(state()).toBe("done");
  });

  it("settles by itself when nothing runs any more", () => {
    setAnimations([]);
    render(<Reveal />);
    expect(state()).toBe("done");
  });

  it("settles by itself when only something of the caller's goes on inside", () => {
    // A spinner, and a change of colour.
    setAnimations([
      {
        animationName: "spin",
        effect: { getComputedTiming: () => ({ endTime: Infinity }) } as never,
      },
      { transitionProperty: "color" } as never,
    ]);
    render(<Reveal />);
    expect(state()).toBe("done");
  });

  it.each(["auto", "playing"])("is over from %s when reduced motion is turned on", (before) => {
    render(<Reveal />);
    if (before === "playing") {
      seen(false);
      seen(true);
    }
    expect(state()).toBe(before);
    act(() => setReducedMotion(true));
    expect(state()).toBe("done");
    act(() => setReducedMotion(false));
    expect(state()).toBe("done");
  });

  // No animation runs, so none ends.
  it("is over as soon as it is seen under reduced motion", () => {
    setReducedMotion(true);
    render(<Reveal />);
    seen(false);
    expect(state()).toBe("armed");
    seen(true);
    expect(state()).toBe("done");
    act(() => setReducedMotion(false));
    expect(state()).toBe("done");
  });

  it("is held while it hasn't been seen, and plays when it is", () => {
    render(<Reveal />);
    seen(false);
    expect(state()).toBe("armed");
    // The end of an animation that was cut off is not the end of the reveal.
    end();
    expect(state()).toBe("armed");
    seen(true);
    expect(state()).toBe("playing");
    end();
    expect(state()).toBe("done");
  });

  it("is held, too, when it had ended out of sight before React took over", () => {
    setAnimations([]);
    render(<Reveal />);
    seen(false);
    expect(state()).toBe("armed");
    seen(true);
    expect(state()).toBe("playing");
  });

  it("leaves alone what was on screen from the start", () => {
    render(<Reveal />);
    seen(true);
    expect(state()).toBe("auto");
    seen(false);
    expect(state()).toBe("auto");
  });

  it("never plays again unasked", () => {
    render(<Reveal />);
    seen(false);
    seen(true);
    end();
    expect(MockIntersectionObserver.instances.size).toBe(0);
    seen(false);
    seen(true);
    expect(state()).toBe("done");
  });

  it("plays again each time with replay", () => {
    render(<Reveal replay />);
    const states = [];
    for (const step of [() => seen(false), () => seen(true), end, () => seen(false)]) {
      step();
      states.push(state());
    }
    seen(true);
    expect([...states, state()]).toEqual(["armed", "playing", "done", "armed", "playing"]);
  });

  it("still plays when replay is turned off while it is held", () => {
    const { rerender } = render(<Reveal replay />);
    seen(true);
    seen(false);
    expect(state()).toBe("armed");
    rerender(<Reveal />);
    seen(true);
    expect(state()).toBe("playing");
  });

  it("is held again when replay is turned on after it has played", () => {
    const { rerender } = render(<Reveal />);
    seen(true);
    end();
    rerender(<Reveal replay />);
    seen(false);
    expect(state()).toBe("armed");
  });

  it("goes by the last of several reports", () => {
    render(<Reveal />);
    const [observer] = MockIntersectionObserver.instances;
    const report = (...on: boolean[]) =>
      act(() =>
        observer?.callback(
          on.map((isIntersecting) => ({ isIntersecting }) as IntersectionObserverEntry),
          observer,
        ),
      );
    report(true, false);
    expect(state()).toBe("armed");
    report(false, true);
    expect(state()).toBe("playing");
  });

  it("starts again with a new subject", () => {
    const { rerender } = render(<Reveal subject="one" />);
    end();
    expect(state()).toBe("done");
    rerender(<Reveal subject="two" />);
    expect(state()).toBe("auto");
  });

  it("stays held when the subject changes out of sight", () => {
    const { rerender } = render(<Reveal subject="one" />);
    seen(false);
    rerender(<Reveal subject="two" />);
    expect(state()).toBe("armed");
  });

  it.each(["armed", "playing"])(
    "shows whole from %s once the link that holds it has the keyboard's focus",
    (before) => {
      render(<Reveal href="#light" />);
      seen(false);
      if (before === "playing") seen(true);
      expect(state()).toBe(before);
      const link = screen.getByRole("link");
      stubFocusVisible(link, true);
      fireEvent.focusIn(link);
      expect(state()).toBe("done");
      seen(false);
      expect(state()).toBe("done");
    },
  );

  // A section stands for a panel that is a Tab stop, wherever it stands in the order.
  it.each(["button", "summary", "section"])(
    "shows whole once the %s that holds it has the keyboard's focus",
    (tag) => {
      const { container } = render(createElement(tag, {}, <Reveal />));
      seen(false);
      const holder = container.firstElementChild as HTMLElement;
      if (tag === "section") holder.tabIndex = 2;
      stubFocusVisible(holder, true);
      fireEvent.focusIn(holder);
      expect(state()).toBe("done");
    },
  );

  it("goes on playing after a mouse click on its link", () => {
    render(<Reveal href="#light" />);
    seen(false);
    seen(true);
    const link = screen.getByRole("link");
    stubFocusVisible(link, false);
    fireEvent.focusIn(link);
    expect(state()).toBe("playing");
  });

  // Dialogs and <main> take focus by script, and their headlines should still play.
  it("goes on playing in something that only script can focus", () => {
    render(
      <main tabIndex={-1}>
        <Reveal />
      </main>,
    );
    seen(false);
    const main = screen.getByRole("main");
    stubFocusVisible(main, true);
    fireEvent.focusIn(main);
    expect(state()).toBe("armed");
  });

  it("takes focus that comes from no element", () => {
    render(<Reveal href="#light" />);
    seen(false);
    const errors = thrownBy(() => {
      fireEvent.focusIn(document);
      fireEvent.focusIn(window);
    });
    expect(errors).toEqual([]);
    expect(state()).toBe("armed");
  });

  it("shows everything where there is no IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Reveal />);
    expect(state()).toBe("auto");
    end();
    expect(state()).toBe("done");
  });

  it("survives StrictMode", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>;
    render(<Reveal />, { wrapper });
    seen(false);
    expect(state()).toBe("armed");
    seen(true);
    expect(state()).toBe("playing");
  });

  it("follows another element", () => {
    const { rerender } = render(<Reveal />);
    rerender(<Reveal as="div" />);
    expect(element().tagName).toBe("DIV");
    seen(false);
    expect(state()).toBe("armed");
  });

  it("leaves no observer and no listener when it goes", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const focus = (spy: typeof add | typeof remove) =>
      spy.mock.calls.filter(([type]) => type === "focusin").map(([, listener]) => listener);
    const { unmount } = render(<Reveal />);
    expect(focus(add)).toHaveLength(1);
    unmount();
    expect(MockIntersectionObserver.instances.size).toBe(0);
    expect(focus(remove)).toEqual(focus(add));
  });
});
