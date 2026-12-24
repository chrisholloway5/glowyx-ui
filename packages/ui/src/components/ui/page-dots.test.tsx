import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { PageDots } from "./page-dots.js";

const names = (role: string) =>
  screen.getAllByRole(role).map((element) => element.getAttribute("aria-label"));
const dot = (at: number) => screen.getByRole("button", { name: new RegExp(`^Go to ${at} of`) });
const tab = (at: number) => screen.getByRole("tab", { name: `Page ${at}` });
/** How many places the row has moved on, from the share of its own width that it is moved by. */
const shift = (container: HTMLElement) =>
  container
    .querySelector<HTMLElement>("[data-slot=page-dots-track]")
    ?.style.getPropertyValue("--glowyx-page-dots-shift");

describe("PageDots", () => {
  it("is a named group of plain buttons, each a stop of Tab, when no panel is told", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <PageDots count={3} defaultValue={1} label="Photos" onValueChange={onValueChange} />,
    );
    expect(screen.getByRole("group", { name: "Photos" })).toBeInTheDocument();
    expect(names("button")).toEqual(["Go to 1 of 3", "Go to 2 of 3", "Go to 3 of 3"]);
    expect(dot(2)).toHaveAttribute("aria-current", "true");
    expect(dot(2)).toHaveAttribute("aria-disabled", "true");
    expect(container.querySelectorAll("[aria-current]")).toHaveLength(1);
    await userEvent.tab();
    expect(dot(1)).toHaveFocus();
    await userEvent.tab();
    expect(dot(2)).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(dot(3));
    expect(onValueChange.mock.calls).toEqual([[2]]);
    expect(dot(3)).toHaveAttribute("aria-current", "true");
    await expectNoA11yViolations(container);
  });

  it("is a list of tabs with one stop and arrow keys when each shows a panel", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <>
        <PageDots count={3} panelId={(index) => `panel-${index}`} onValueChange={onValueChange} />
        {[0, 1, 2].map((index) => (
          <div key={index} id={`panel-${index}`} role="tabpanel" aria-label={`${index + 1} of 3`} />
        ))}
      </>,
    );
    expect(screen.getByRole("tablist", { name: "Pages" })).toBeInTheDocument();
    expect(tab(1)).toHaveAttribute("aria-selected", "true");
    expect(tab(3)).toHaveAttribute("aria-controls", "panel-2");
    await userEvent.tab();
    expect(tab(1)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(tab(2)).toHaveFocus();
    expect(tab(2)).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{End}{ArrowRight}");
    expect(tab(3)).toHaveFocus();
    expect(onValueChange.mock.calls).toEqual([[1], [2]]);
    await userEvent.tab();
    expect(document.body).toHaveFocus();
    await expectNoA11yViolations(container);
  });

  it("moves with up and down when it stands upright", async () => {
    render(<PageDots count={3} orientation="vertical" panelId={String} interactive />);
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "vertical");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(tab(2)).toHaveFocus();
  });

  it("leaves a value that the caller holds to the caller", async () => {
    const onValueChange = vi.fn();
    render(<PageDots count={4} value={0} onValueChange={onValueChange} />);
    await userEvent.click(dot(4));
    expect(onValueChange).toHaveBeenCalledWith(3);
    expect(dot(1)).toHaveAttribute("aria-current", "true");
  });

  it("is a picture with a text when nothing can be pressed", async () => {
    const { container, rerender } = render(<PageDots count={6} value={2} />);
    expect(screen.getByRole("img", { name: "3 of 6" })).toBeInTheDocument();
    expect(container.querySelector("button, [tabindex]")).toBeNull();
    rerender(<PageDots count={6} value={2} variant="numbers" onValueChange={() => {}} />);
    expect(screen.getByRole("img", { name: "3 of 6" })).toHaveTextContent("3 / 6");
    expect(container.querySelector("button")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("draws nothing for one page or none", () => {
    const { container, rerender } = render(<PageDots count={1} onValueChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<PageDots count={0} variant="numbers" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("holds a value out of range at the nearest end", () => {
    const { rerender } = render(<PageDots count={3} value={9} />);
    expect(screen.getByRole("img", { name: "3 of 3" })).toBeInTheDocument();
    rerender(<PageDots count={3} value={-1} />);
    expect(screen.getByRole("img", { name: "1 of 3" })).toBeInTheDocument();
    rerender(<PageDots count={3} value={Number.NaN} />);
    expect(screen.getByRole("img", { name: "1 of 3" })).toBeInTheDocument();
  });

  it("shows a window of many, which follows the current one and the keyboard's focus", async () => {
    const { container, rerender } = render(
      <PageDots count={20} value={0} onValueChange={vi.fn()} />,
    );
    const sizes = () =>
      [...container.querySelectorAll("button > span")].map((each) =>
        each.getAttribute("data-size"),
      );
    expect(shift(container)).toBe("0%");
    expect(sizes().slice(0, 9)).toEqual([..."333332100"]);
    rerender(<PageDots count={20} value={10} onValueChange={vi.fn()} />);
    // Seven are seen, and the current one is the fourth of them.
    expect(shift(container)).toBe("-100%");
    expect(sizes().slice(6, 15)).toEqual([..."012333210"]);
    rerender(<PageDots count={20} value={19} onValueChange={vi.fn()} />);
    expect(sizes().slice(12)).toEqual([..."01233333"]);

    act(() => dot(1).focus());
    expect(shift(container)).toBe("0%");
    act(() => dot(1).blur());
    expect(shift(container)).not.toBe("0%");
  });

  it("fills the current one as far as progress says", () => {
    const { container, rerender } = render(<PageDots count={3} variant="line" progress={0.25} />);
    const fill = () =>
      container
        .querySelector<HTMLElement>("[data-slot=page-dots-mark]")
        ?.style.getPropertyValue("--glowyx-page-dots-progress");
    expect(fill()).toBe("25%");
    rerender(<PageDots count={3} variant="line" progress={7} />);
    expect(fill()).toBe("100%");
    rerender(<PageDots count={3} variant="line" />);
    expect(fill()).toBe("100%");
    // What useAutoAdvance gives: an animation that stops where it is.
    const style = { animationDuration: "6000ms", animationPlayState: "paused" } as const;
    rerender(<PageDots count={3} variant="line" progress={{ key: 1, style }} />);
    const bar = container.querySelector("[data-slot=page-dots-fill]");
    expect(bar?.className).toContain("glowyx-page-dots-across");
    rerender(<PageDots count={3} variant="line" progress={{ key: 2, style }} />);
    expect(container.querySelector("[data-slot=page-dots-fill]")).not.toBe(bar);
  });

  it("takes other words, a ref, a class and attributes", () => {
    const ref = createRef<HTMLElement>();
    render(
      <PageDots
        ref={ref}
        count={2}
        className="mt-4"
        data-testid="dots"
        labels={{ item: (at, count) => `Bild ${at} von ${count}` }}
        onValueChange={() => {}}
      />,
    );
    expect(names("button")).toEqual(["Bild 1 von 2", "Bild 2 von 2"]);
    expect(ref.current).toBe(screen.getByTestId("dots"));
    expect(ref.current).toHaveClass("mt-4");
  });

  it("comes finished from a server", () => {
    const html = renderToString(<PageDots count={12} value={6} panelId={String} interactive />);
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toContain("--glowyx-page-dots-shift:");
  });
});
