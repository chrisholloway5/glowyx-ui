import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MessageAction, MessageActions } from "./message-actions.js";
import { MessageVersions, type MessageVersionsProps } from "./message-versions.js";

const Row = forwardRef<HTMLDivElement, MessageVersionsProps>(function Row(props, ref) {
  return (
    <MessageActions>
      <MessageVersions ref={ref} {...props} />
      <MessageAction label="Share" />
    </MessageActions>
  );
});

const button = (name: string) => screen.getByRole("button", { name });
const back = () => button("Previous version");
const on = () => button("Next version");
const figures = () => document.querySelector("[data-slot=message-versions-figures]")?.textContent;

afterEach(() => vi.restoreAllMocks());

describe("MessageVersions", () => {
  it("shows nothing for one version, for none and for a count that isn't one", () => {
    const { rerender } = render(<Row count={1} />);
    expect(screen.queryByRole("group")).toBeNull();
    rerender(<Row count={0} />);
    expect(screen.queryByRole("group")).toBeNull();
    rerender(<Row count={Number.NaN} />);
    expect(screen.queryByRole("group")).toBeNull();
    rerender(<Row count={2} />);
    expect(screen.getByRole("group", { name: "Versions" })).toBeInTheDocument();
  });

  it("begins with the last, and steps through all of them", async () => {
    const onIndexChange = vi.fn();
    const { container } = render(<Row count={3} onIndexChange={onIndexChange} />);
    const user = userEvent.setup();
    expect(figures()).toBe("3 / 3");
    await user.click(back());
    expect(figures()).toBe("2 / 3");
    await user.click(back());
    expect(figures()).toBe("1 / 3");
    await user.click(on());
    expect(onIndexChange.mock.calls).toEqual([[1], [0], [1]]);
    await expectNoA11yViolations(container);
  });

  it("keeps the focus on a button at the end, which then does nothing", async () => {
    const onIndexChange = vi.fn();
    render(<Row count={2} defaultIndex={0} onIndexChange={onIndexChange} />);
    const user = userEvent.setup();
    expect(back()).toHaveAttribute("aria-disabled", "true");
    await user.click(on());
    expect(on()).toHaveFocus();
    expect(on()).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter}");
    await user.click(on());
    expect(onIndexChange).toHaveBeenCalledTimes(1);
  });

  it("shows what the app says, and holds an index within the count", () => {
    const { rerender } = render(<Row count={3} index={0} />);
    fireEvent.click(on());
    expect(figures()).toBe("1 / 3");
    rerender(<Row count={3} index={9} />);
    expect(figures()).toBe("3 / 3");
    rerender(<Row count={3} index={-2} />);
    expect(figures()).toBe("1 / 3");
    rerender(<Row count={3} index={Number.NaN} />);
    expect(figures()).toBe("1 / 3");
  });

  it("goes along when a version comes and when one goes", () => {
    const { rerender } = render(<Row count={2} index={1} />);
    rerender(<Row count={3} index={2} />);
    expect(figures()).toBe("3 / 3");
    rerender(<Row count={2} index={2} />);
    expect(figures()).toBe("2 / 2");
    expect(on()).toHaveAttribute("aria-disabled", "true");
  });

  it("says each step once, in the words of the app", async () => {
    render(
      <Row
        count={3}
        defaultIndex={0}
        describe={(index, count) => `${index + 1} of ${count}, by ${["Ada", "Ben", "Cem"][index]}`}
      />,
    );
    const said = () => document.querySelector("[data-slot=message-versions] [role=status]");
    expect(said()).toHaveTextContent("");
    fireEvent.click(on());
    await vi.waitFor(() => expect(said()).toHaveTextContent("2 of 3, by Ben"));
    // For somebody who comes by later.
    expect(document.querySelector("[data-slot=message-versions-words]")).toHaveTextContent(
      "2 of 3, by Ben",
    );
  });

  it("speaks another language and writes the figures as told", () => {
    render(
      <Row
        count={12}
        index={8}
        label="Fassungen"
        previousLabel="Vorige Fassung"
        nextLabel="Nächste Fassung"
        format={(index, count) => `${index + 1} von ${count}`}
      />,
    );
    expect(screen.getByRole("group", { name: "Fassungen" })).toBeInTheDocument();
    expect(button("Vorige Fassung")).toBeInTheDocument();
    expect(button("Nächste Fassung")).toBeInTheDocument();
    expect(figures()).toBe("9 von 12");
    // Room for the widest.
    expect(document.querySelector("[data-slot=message-versions-room]")).toHaveTextContent(
      "12 von 12",
    );
  });

  it("goes with the arrow keys of the row, as one stop for Tab", async () => {
    render(<Row count={3} index={1} />);
    const user = userEvent.setup();
    await user.tab();
    expect(back()).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(on()).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(button("Share")).toHaveFocus();
  });

  it("can be put out of use, and hands on the ref, the class and attributes", () => {
    const ref = createRef<HTMLDivElement>();
    const onIndexChange = vi.fn();
    render(
      <Row
        ref={ref}
        className="ms-2"
        id="versions"
        count={3}
        index={1}
        disabled
        onIndexChange={onIndexChange}
      />,
    );
    expect(ref.current).toBe(screen.getByRole("group"));
    expect(ref.current).toHaveClass("ms-2");
    expect(ref.current).toHaveAttribute("id", "versions");
    expect(back()).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(on());
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("scrolls back by what the answer above got shorter", () => {
    const scrollBy = vi.fn();
    // jsdom scrolls nothing.
    Object.assign(document.documentElement, { scrollBy });
    const top = vi.spyOn(Element.prototype, "getBoundingClientRect");
    top.mockReturnValue({ top: 500 } as DOMRect);
    const { rerender } = render(<Row count={2} index={1} />);
    // Another version that nobody asked for here moves nothing.
    top.mockReturnValue({ top: 400 } as DOMRect);
    rerender(<Row count={3} index={2} />);
    expect(scrollBy).not.toHaveBeenCalled();
    fireEvent.click(back());
    top.mockReturnValue({ top: 320 } as DOMRect);
    rerender(<Row count={3} index={1} />);
    expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ top: -80, behavior: "instant" });
  });

  it("is there from the server", () => {
    expect(renderToString(<Row count={3} index={1} />)).toContain("Version 2 of 3");
  });
});
