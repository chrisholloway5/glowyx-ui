import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { setReducedMotion } from "../../../test/observers.js";
import { BackToTop, type BackToTopProps } from "./back-to-top.js";

const page = document.documentElement;
const scrollTo = vi.fn();

/** jsdom lays nothing out: a page of ten screens of 500px. */
function setSizes(element: HTMLElement, height = 5000) {
  Object.defineProperty(element, "clientHeight", { configurable: true, value: 500 });
  Object.defineProperty(element, "scrollHeight", { configurable: true, value: height });
  element.scrollTo = scrollTo as unknown as typeof element.scrollTo;
}

async function scroll(top: number, element: HTMLElement = page) {
  await act(async () => {
    element.scrollTop = top;
    (element === page ? document : element).dispatchEvent(new Event("scroll"));
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
}

beforeEach(() => {
  setSizes(page);
  // The window counts too, for a phone's address bar.
  vi.stubGlobal("visualViewport", undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  scrollTo.mockReset();
  page.scrollTop = 0;
  for (const name of ["clientHeight", "scrollHeight", "scrollTo"])
    Reflect.deleteProperty(page, name);
});

const button = () => screen.getByRole("button", { name: "Back to top" });
const isOpen = () => button().hasAttribute("data-open");

const scene = (props: BackToTopProps = {}) => (
  <main>
    <h1>Long</h1>
    <BackToTop {...props} />
  </main>
);

function Other({ own }: { own: boolean }) {
  const place = useRef<HTMLAnchorElement>(null);
  return (
    <>
      <h1>Long</h1>
      <a ref={place} href="/a">
        First
      </a>
      <BackToTop showOn="always" focusTarget={own ? place : undefined} />
    </>
  );
}

function Area() {
  const area = useRef<HTMLElement>(null);
  return (
    <section
      ref={(element) => {
        area.current = element;
        if (element) setSizes(element);
      }}
      aria-label="Log"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keys have to reach it
      tabIndex={0}
    >
      <BackToTop target={area} showOn="always" variant="progress" />
    </section>
  );
}

describe("BackToTop", () => {
  it("comes when people turn round far enough down", async () => {
    render(scene());
    expect(isOpen()).toBe(false);
    await scroll(2000);
    expect(isOpen()).toBe(false);
    await scroll(1900);
    expect(isOpen()).toBe(true);
    await scroll(1950);
    expect(isOpen()).toBe(false);
    await scroll(600);
    expect(isOpen()).toBe(false);
  });

  it("is there as soon as it is far enough down with showOn always", async () => {
    render(scene({ showOn: "always", showAfter: 1 }));
    await scroll(500);
    expect(isOpen()).toBe(false);
    await scroll(501);
    expect(isOpen()).toBe(true);
  });

  it("never comes on a short page", async () => {
    setSizes(page, 1100);
    render(scene({ showOn: "always" }));
    await scroll(600);
    expect(isOpen()).toBe(false);
  });

  it("goes to the start and takes the focus to main", async () => {
    const { container } = render(scene({ showOn: "always" }));
    await scroll(1000);
    await userEvent.click(button());
    expect(screen.getByRole("main")).toHaveFocus();
    expect(scrollTo.mock.calls).toEqual([[{ top: 0, behavior: "smooth" }]]);
    await expectNoA11yViolations(container);
  });

  it("takes the focus to the first heading of a page without main, or to where the caller says", async () => {
    const { rerender } = render(<Other own={false} />);
    await userEvent.click(button());
    expect(screen.getByRole("heading")).toHaveFocus();
    rerender(<Other own />);
    await userEvent.click(button());
    expect(screen.getByRole("link")).toHaveFocus();
  });

  it("jumps with reduced motion", async () => {
    setReducedMotion(true);
    render(scene());
    await userEvent.click(button());
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "instant" });
  });

  it("leaves it all to a caller who prevents it", async () => {
    render(scene({ onClick: (event) => event.preventDefault() }));
    await userEvent.click(button());
    expect(scrollTo).not.toHaveBeenCalled();
    expect(button()).toHaveFocus();
  });

  it("follows an area of its own", async () => {
    render(<Area />);
    const area = screen.getByRole("region", { name: "Log" });
    await scroll(2000);
    expect(isOpen()).toBe(false);
    await scroll(2250, area);
    expect(isOpen()).toBe(true);
    expect(button().style.getPropertyValue("--glowyx-back-to-top-progress")).toBe("0.5");
    await userEvent.click(button());
    expect(area).toHaveFocus();
    expect(scrollTo.mock.contexts).toEqual([area, area]);
  });

  it("shows its words, and takes a ref, a class, a style and a distance", () => {
    const ref = createRef<HTMLElement>();
    render(
      <BackToTop ref={ref} variant="label" className="mine" offset={2} style={{ color: "red" }} />,
    );
    expect(ref.current).toBe(button());
    expect(button()).toHaveTextContent("Back to top");
    expect(button()).not.toHaveAttribute("aria-label");
    expect(button()).toHaveClass("mine");
    // Long words of another language take a second line on a phone.
    expect(button()).not.toHaveClass("whitespace-nowrap");
    expect(button().style.color).toBe("red");
    expect(button().style.marginBottom).toContain("2");
  });
});
