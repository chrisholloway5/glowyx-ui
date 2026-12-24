import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { Avatar, AvatarFallback } from "./avatar.js";
import { Button } from "./button.js";
import { Indicator } from "./indicator.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=indicator-${name}]`);

describe("Indicator", () => {
  afterEach(() => vi.useRealTimers());

  it.runIf(hasServerComponents)("describes a control from a server component too", async () => {
    const control = await fromServer(<Button>Inbox</Button>);
    render(
      <Indicator count={3} label="3 unread messages">
        {control}
      </Indicator>,
    );
    expect(screen.getByRole("button", { name: "Inbox" })).toHaveAccessibleDescription(
      "3 unread messages",
    );
  });

  it("puts the label in the control's description, once, and hides the number", async () => {
    const { container } = render(
      <>
        <span id="own">Opens a list</span>
        <Indicator count={3} label="3 unread messages">
          <Button aria-describedby="own">Inbox</Button>
        </Indicator>
      </>,
    );
    const button = screen.getByRole("button", { name: "Inbox" });
    expect(button).toHaveAccessibleDescription("Opens a list 3 unread messages");
    expect(slot("mark")).toHaveTextContent(/^3$/);
    expect(slot("mark")).toHaveAttribute("aria-hidden", "true");
    // Else somebody who reads on after the button would hear it twice.
    expect(slot("label")).toHaveAttribute("aria-hidden", "true");
    await expectNoA11yViolations(container);
  });

  it("reads the label as text after what can't take the focus", () => {
    render(
      <a href="/ana">
        <Indicator dot label="online">
          <Avatar>
            <AvatarFallback>AS</AvatarFallback>
          </Avatar>
        </Indicator>
      </a>,
    );
    expect(slot("label")).not.toHaveAttribute("aria-hidden");
    expect(screen.getByRole("link", { name: /^AS\s*online$/ })).toBeInTheDocument();
    expect(slot("mark")).toBeEmptyDOMElement();
  });

  it("hides at 0, below it and for no number, and says nothing then", () => {
    for (const count of [0, -2, Number.NaN]) {
      const { unmount } = render(
        <Indicator count={count} label="unread">
          <Button>Inbox</Button>
        </Indicator>,
      );
      expect(slot("mark")).toBeNull();
      expect(screen.getByRole("button")).not.toHaveAttribute("aria-describedby");
      unmount();
    }
    const { rerender } = render(<Indicator count={0} showZero label="Nothing left" />);
    expect(slot("mark")).toHaveTextContent("0");
    rerender(<Indicator count={0} dot label="unread" />);
    expect(document.querySelector("[data-slot=indicator]")).toBeNull();
  });

  it("cuts a large number short, from left to right on every page", () => {
    const { rerender } = render(<Indicator count={1200} label="1,200 unread" />);
    expect(slot("mark")).toHaveTextContent(/^99\+$/);
    expect(slot("mark")?.firstElementChild).toHaveAttribute("dir", "ltr");
    rerender(<Indicator count={99} label="99 unread" />);
    expect(slot("mark")).toHaveTextContent(/^99$/);
    rerender(<Indicator count={12} max={9} label="12 unread" />);
    expect(slot("mark")).toHaveTextContent(/^9\+$/);
  });

  it("shows a word, and stands alone without an element", () => {
    render(<Indicator content="New" label="" tone="brand" />);
    expect(slot("mark")).toHaveTextContent("New");
    expect(slot("corner")).toBeNull();
    expect(slot("label")).toBeNull();
  });

  it("asks for a label", () => {
    // @ts-expect-error: a number alone says nothing. An empty text says that the page has the words.
    render(<Indicator count={3} />);
  });

  it("takes no press and moves inwards", () => {
    const { rerender } = render(
      <Indicator count={3} label="" inset={4}>
        <Button>Inbox</Button>
      </Indicator>,
    );
    expect(slot("corner")).toHaveClass("pointer-events-none");
    const at = () => slot("corner")?.style.getPropertyValue("--glowyx-indicator-at");
    expect(at()).toBe("calc(14.645% + 4px)");
    rerender(
      <Indicator count={3} label="" shape="square" inset="1rem">
        <Button>Inbox</Button>
      </Indicator>,
    );
    expect(at()).toBe("calc(0% + 1rem)");
  });

  it("reads a label that changes only with live, and not more than once in ten seconds", () => {
    vi.useFakeTimers();
    const draw = (count: number, live = true) => (
      <Indicator count={count} label={`${count} unread`} live={live}>
        <Button>Inbox</Button>
      </Indicator>
    );
    const { rerender } = render(draw(1));
    const status = screen.getByRole("status");
    const wait = (time: number) => act(() => void vi.advanceTimersByTime(time));
    wait(1000);
    expect(status).toBeEmptyDOMElement();
    rerender(draw(2));
    wait(600);
    expect(status).toHaveTextContent("2 unread");
    rerender(draw(3));
    rerender(draw(4));
    wait(7000);
    expect(status).toBeEmptyDOMElement();
    wait(3500);
    expect(status).toHaveTextContent("4 unread");
    rerender(draw(4, false));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("forwards its ref, merges className last and renders on a server", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <Indicator ref={ref} count={1} label="" className="flex">
        <Button>Inbox</Button>
      </Indicator>,
    );
    expect(ref.current).toHaveAttribute("data-slot", "indicator");
    expect(ref.current).toHaveClass("flex");
    expect(ref.current).not.toHaveClass("inline-flex");
    expect(
      renderToString(
        <Indicator count={3} label="3 unread">
          <Button>Inbox</Button>
        </Indicator>,
      ),
    ).toContain("aria-describedby");
  });
});
