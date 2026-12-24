import { DirectionProvider } from "@base-ui/react/direction-provider";
import { fireEvent, render, screen } from "@testing-library/react";
import { createRef, type MouseEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { NextLink, PreviousLink, PreviousNext, type PreviousNextProps } from "./previous-next.js";

const press = (key: string, target: Element = document.body, more = {}) =>
  fireEvent.keyDown(target, { key, code: key, ...more });

/** Both links, and what was followed. jsdom can't leave the page. */
function both(props: PreviousNextProps = {}) {
  const followed = vi.fn();
  const follow = (name: string) => (event: MouseEvent) => {
    event.preventDefault();
    followed(name);
  };
  const view = render(
    <PreviousNext {...props}>
      <PreviousLink href="/a" title="Installation" onClick={follow("previous")} />
      <NextLink href="/c" title="Routes" onClick={follow("next")} />
    </PreviousNext>,
  );
  return { ...view, followed };
}

describe("PreviousNext", () => {
  it("is a named landmark whose links read label and title", async () => {
    const { container } = both();
    expect(screen.getByRole("navigation", { name: "More pages" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Previous:\s*Installation$/ })).toHaveAttribute(
      "href",
      "/a",
    );
    expect(screen.getByRole("link", { name: /^Next:\s*Routes$/ })).toHaveAttribute("rel", "next");
    // `title` is the name of the page here, not a tooltip.
    expect(container.querySelector("[title]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("draws nothing without a link", () => {
    const { container } = render(
      <PreviousNext>
        {null}
        {false}
      </PreviousNext>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("keeps the next link at the end side when it is alone", () => {
    render(
      <PreviousNext>
        <NextLink href="/b" title="Routes" />
      </PreviousNext>,
    );
    expect(screen.getByRole("link")).toHaveClass("@md:col-start-2");
  });

  it("takes other words, a section, a picture, a ref and a router's link", () => {
    const ref = createRef<HTMLElement>();
    render(
      <PreviousNext>
        <NextLink
          ref={ref}
          label="Weiter"
          title="Routen"
          section="Grundlagen"
          image={<img src="/x.png" alt="" />}
          render={<a href="/router" data-router="" />}
        />
      </PreviousNext>,
    );
    const link = screen.getByRole("link", { name: /^Weiter:\s*Routen\s*Grundlagen$/ });
    expect(ref.current).toBe(link);
    expect(link).toHaveAttribute("data-router");
    expect(link).toHaveAttribute("href", "/router");
  });

  it("has no shortcuts until they are asked for", () => {
    const { followed } = both();
    press("ArrowRight");
    expect(followed).not.toHaveBeenCalled();
    expect(screen.getAllByRole("link")[0]).not.toHaveAttribute("aria-keyshortcuts");
  });

  it("turns the page with the arrow keys, but not with a modifier", () => {
    const { followed } = both({ shortcuts: true });
    press("ArrowRight", document.body, { altKey: true });
    press("ArrowRight", document.body, { shiftKey: true });
    expect(followed).not.toHaveBeenCalled();
    press("ArrowRight");
    press("ArrowLeft");
    expect(followed.mock.calls).toEqual([["next"], ["previous"]]);
    expect(screen.getByRole("link", { name: /^Next/ })).toHaveAttribute(
      "aria-keyshortcuts",
      "ArrowRight",
    );
  });

  it("leaves the arrow keys to what needs them", () => {
    const { followed } = both({ shortcuts: true });
    render(
      <>
        <input aria-label="Name" />
        <input type="range" aria-label="Volume" />
        <div role="tablist">
          <button type="button" role="tab">
            Tab
          </button>
        </div>
        <div data-testid="row" style={{ overflowX: "auto" }}>
          <button type="button">In a row</button>
        </div>
      </>,
    );
    const row = screen.getByTestId("row");
    Object.defineProperty(row, "scrollWidth", { value: 900 });
    for (const target of [
      screen.getByLabelText("Name"),
      screen.getByLabelText("Volume"),
      screen.getByRole("tab"),
      screen.getByRole("button", { name: "In a row" }),
    ]) {
      press("ArrowRight", target);
    }
    expect(followed).not.toHaveBeenCalled();
  });

  it("leaves them to a page that scrolls sideways, but not to one that only cuts off", () => {
    const { followed } = both({ shortcuts: true });
    const page = document.documentElement;
    Object.defineProperty(page, "scrollWidth", { value: 2000, configurable: true });
    press("ArrowRight");
    expect(followed).not.toHaveBeenCalled();
    document.body.style.overflowX = "hidden";
    press("ArrowRight");
    expect(followed).toHaveBeenCalledTimes(1);
    document.body.style.overflowX = "";
    Reflect.deleteProperty(page, "scrollWidth");
  });

  it("turns the keys round in right-to-left text", () => {
    const followed = vi.fn((event: MouseEvent) => event.preventDefault());
    render(
      <DirectionProvider direction="rtl">
        <div dir="rtl" style={{ direction: "rtl" }}>
          <PreviousNext shortcuts>
            <NextLink href="/c" title="Routes" onClick={followed} />
          </PreviousNext>
        </div>
      </DirectionProvider>,
    );
    expect(screen.getByRole("link")).toHaveAttribute("aria-keyshortcuts", "ArrowLeft");
    press("ArrowRight");
    expect(followed).not.toHaveBeenCalled();
    press("ArrowLeft");
    expect(followed).toHaveBeenCalledTimes(1);
  });
});
