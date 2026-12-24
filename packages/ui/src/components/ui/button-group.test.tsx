import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import { ButtonGroup, ButtonGroupSeparator, ButtonGroupText } from "./button-group.js";
import { Input } from "./input.js";

const group = () => screen.getByRole("group");

describe("ButtonGroup", () => {
  it("is a group with a name, and every button is a stop of its own", async () => {
    const { container } = render(
      <ButtonGroup aria-label="Week">
        <Button>Previous</Button>
        <ButtonGroupSeparator />
        <Button>Next</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole("group", { name: "Week" })).toBe(container.firstChild);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Previous" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    await expectNoA11yViolations(container);
  });

  it("takes the caller's props, ref and element", () => {
    const ref = createRef<HTMLElement>();
    const late = vi.fn();
    const { rerender } = render(
      <ButtonGroup ref={ref} render={<section />} className="w-80 flex-nowrap" id="week" />,
    );
    expect(ref.current).toBe(group());
    expect(ref.current?.tagName).toBe("SECTION");
    expect(ref.current).toHaveAttribute("id", "week");
    expect(ref.current).toHaveClass("w-80", "flex-nowrap");
    expect(ref.current).not.toHaveClass("flex-wrap");
    rerender(<ButtonGroup ref={late} />);
    expect(ref.current).toBeNull();
    expect(late).toHaveBeenCalledWith(group());
  });

  it("says which way it goes", () => {
    const { rerender } = render(<ButtonGroup />);
    expect(group()).toHaveAttribute("data-orientation", "horizontal");
    rerender(<ButtonGroup orientation="vertical" />);
    expect(group()).toHaveAttribute("data-orientation", "vertical");
    expect(group()).toHaveClass("flex-col");
  });

  it("hides its separator from screen readers, and draws it only between parts that touch", () => {
    const parts = (
      <>
        <Button>Save</Button>
        <ButtonGroupSeparator data-testid="line" />
        <Button>Close</Button>
      </>
    );
    const { rerender } = render(<ButtonGroup>{parts}</ButtonGroup>);
    expect(screen.getByTestId("line")).toHaveAttribute("aria-hidden", "true");
    rerender(<ButtonGroup attached={false}>{parts}</ButtonGroup>);
    expect(screen.queryByTestId("line")).toBeNull();
  });

  it("lets its text be the label of a field", () => {
    render(
      <ButtonGroup aria-label="Shop address">
        {/* biome-ignore lint/a11y/noLabelWithoutControl: the group puts the text into it */}
        <ButtonGroupText render={<label htmlFor="shop" />}>shops.example/</ButtonGroupText>
        <Input id="shop" />
      </ButtonGroup>,
    );
    expect(screen.getByRole("textbox", { name: "shops.example/" })).toHaveAttribute("id", "shop");
  });

  it("renders on a server", () => {
    const html = renderToString(
      <ButtonGroup aria-label="Week">
        <Button>Next</Button>
      </ButtonGroup>,
    );
    expect(html).toContain('role="group"');
  });
});

// jsdom lays nothing out, so the sizes are given here. In a browser: e2e/items/button-group.spec.ts.
describe("a group without the room for one line", () => {
  let resized = () => {};
  const observed = new Set<Element>();
  class Observer {
    constructor(report: () => void) {
      resized = report;
    }
    observe(element: Element) {
      observed.add(element);
    }
    disconnect() {
      observed.clear();
    }
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function layOut(room: { width: number }) {
    vi.stubGlobal("ResizeObserver", Observer);
    const widthOf = (element: Element) =>
      element.getAttribute("role") === "group" ? room.width : 100;
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return widthOf(this);
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return { width: widthOf(this) } as DOMRect;
    });
  }
  const isApart = () => group().classList.contains("gap-1.5");

  it("comes apart, joins again, and watches its parts too", () => {
    const room = { width: 299 };
    layOut(room);
    const { unmount } = render(
      <ButtonGroup>
        <Button>One</Button>
        <input type="hidden" style={{ display: "none" }} />
        <Button>Two</Button>
        <Button>Three</Button>
      </ButtonGroup>,
    );
    // Three times 100, less the 2px that they share.
    expect(isApart()).toBe(false);
    expect(observed).toEqual(new Set([group(), ...screen.getAllByRole("button")]));
    room.width = 290;
    act(resized);
    expect(isApart()).toBe(true);
    room.width = 298;
    act(resized);
    expect(isApart()).toBe(false);
    // In a closed tab: nothing is known, and nothing changes for it.
    room.width = 0;
    act(resized);
    expect(isApart()).toBe(false);
    unmount();
    expect(observed.size).toBe(0);
  });

  it("stays joined when it scrolls, sticks out or goes down", () => {
    layOut({ width: 150 });
    const parts = [<Button key="1">One</Button>, <Button key="2">Two</Button>];
    const { rerender } = render(<ButtonGroup>{parts}</ButtonGroup>);
    expect(isApart()).toBe(true);
    rerender(<ButtonGroup collapse="scroll">{parts}</ButtonGroup>);
    expect(isApart()).toBe(false);
    rerender(<ButtonGroup collapse="none">{parts}</ButtonGroup>);
    expect(isApart()).toBe(false);
    rerender(<ButtonGroup orientation="vertical">{parts}</ButtonGroup>);
    expect(isApart()).toBe(false);
  });
});
