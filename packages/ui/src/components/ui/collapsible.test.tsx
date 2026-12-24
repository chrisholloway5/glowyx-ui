import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleProps,
  CollapsibleTrigger,
} from "./collapsible.js";

const items = "Notebook, pen set and desk lamp.";

function Example({ keepMounted, ...props }: Partial<CollapsibleProps> & { keepMounted?: boolean }) {
  return (
    <Collapsible {...props}>
      <CollapsibleTrigger>Show items</CollapsibleTrigger>
      <CollapsibleContent keepMounted={keepMounted}>{items}</CollapsibleContent>
    </Collapsible>
  );
}

const trigger = () => screen.getByRole("button", { name: "Show items" });

describe("Collapsible", () => {
  it("opens and closes its content from the trigger", async () => {
    render(<Example />);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(items)).toBeNull();
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(items)).toBeVisible();
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    await vi.waitFor(() => expect(screen.queryByText(items)).toBeNull());
  });

  it("works controlled", async () => {
    const onOpenChange = vi.fn();
    render(<Example open={false} onOpenChange={onOpenChange} />);
    await userEvent.click(trigger());
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(true);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(items)).toBeNull();
  });

  it("passes a className function through to Base UI", async () => {
    const { container } = render(<Example className={() => "px-2 px-4"} />);
    expect(container.querySelector("[data-slot=collapsible]")?.getAttribute("class")).toBe(
      "px-2 px-4",
    );
  });

  it("keeps its content in the page with keepMounted", () => {
    render(<Example keepMounted />);
    const content = screen.getByText(items).closest("[data-slot=collapsible-content]");
    expect(content).toHaveAttribute("hidden");
    expect(content).not.toBeVisible();
  });

  it("dims its trigger and keeps it from opening when disabled", async () => {
    render(<Example disabled />);
    expect(defaultClasses(trigger())).toContain("data-disabled:cursor-not-allowed");
    expect(trigger().className).toContain("data-disabled:opacity-50");
    await userEvent.click(trigger());
    expect(screen.queryByText(items)).toBeNull();
  });

  it("sets its content in the accordion panel's text size and wraps long words", () => {
    render(<Example defaultOpen />);
    const content = screen.getByText(items).closest("[data-slot=collapsible-content]");
    expect(content).toHaveClass("text-sm");
    expect(content).toHaveClass("wrap-break-word");
  });

  it("merges className last and forwards ref", () => {
    const rootRef = createRef<HTMLDivElement>();
    const triggerRef = createRef<HTMLButtonElement>();
    const contentRef = createRef<HTMLDivElement>();
    render(
      <Collapsible ref={rootRef} className="flex-col" defaultOpen>
        <CollapsibleTrigger ref={triggerRef} className="focus-visible:outline-solid">
          Show items
        </CollapsibleTrigger>
        <CollapsibleContent ref={contentRef} className="overflow-visible">
          {items}
        </CollapsibleContent>
      </Collapsible>,
    );
    expect(rootRef.current).toBeInstanceOf(HTMLDivElement);
    expect(rootRef.current).toHaveClass("flex-col");
    expect(triggerRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(triggerRef.current).toHaveClass("focus-visible:outline-solid");
    expect(triggerRef.current).not.toHaveClass("focus-visible:outline-hidden");
    expect(contentRef.current).toHaveClass(holdHiddenInputs, "overflow-visible");
    expect(contentRef.current).not.toHaveClass("overflow-hidden");
  });

  it("puts data-slot on every part", () => {
    const { container } = render(<Example defaultOpen />);
    expect(
      [...container.querySelectorAll("[data-slot]")].map((el) => el.getAttribute("data-slot")),
    ).toEqual(["collapsible", "collapsible-trigger", "collapsible-content", "collapsible-body"]);
  });

  it("server-renders without touching window", () => {
    expect(renderToString(<Example defaultOpen />)).toContain(items);
  });

  it("has no axe violations, closed and open", async () => {
    render(<Example />);
    await expectNoA11yViolations(document.body);
    await userEvent.click(trigger());
    await expectNoA11yViolations(document.body);
  });
});
