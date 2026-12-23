import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js";

function Demo({ defaultOpen }: { defaultOpen?: boolean }) {
  return (
    <Tooltip defaultOpen={defaultOpen}>
      <TooltipTrigger delay={0} aria-label="Bold">
        B
      </TooltipTrigger>
      <TooltipContent>Bold</TooltipContent>
    </Tooltip>
  );
}

describe("Tooltip", () => {
  it("shows on keyboard focus and hides on Escape, keeping focus on the trigger", async () => {
    render(<Demo />);
    const trigger = screen.getByRole("button", { name: "Bold" });
    await userEvent.tab();
    expect(trigger).toHaveFocus();
    expect(await screen.findByText("Bold")).toHaveAttribute("data-slot", "tooltip-content");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("Bold")).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it("shows on hover", async () => {
    render(<Demo />);
    await userEvent.hover(screen.getByRole("button", { name: "Bold" }));
    expect(await screen.findByText("Bold")).toHaveAttribute("data-slot", "tooltip-content");
  });

  it("leaves the trigger named by its own aria-label", async () => {
    render(<Demo />);
    expect(screen.getByRole("button", { name: "Bold" })).toBeInTheDocument();
    await userEvent.tab();
    await screen.findByText("Bold");
    expect(screen.getByRole("button", { name: "Bold" })).toBeInTheDocument();
  });

  it("Escape inside a Dialog closes the tooltip but not the dialog", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <Tooltip>
            <TooltipTrigger delay={0}>Help</TooltipTrigger>
            <TooltipContent>Needs a title</TooltipContent>
          </Tooltip>
        </DialogContent>
      </Dialog>,
    );
    const trigger = await screen.findByRole("button", { name: "Help" });
    trigger.focus();
    await screen.findByText("Needs a title");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("Needs a title")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("portals into container and passes placement to the positioner", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    render(
      <Tooltip defaultOpen>
        <TooltipTrigger>B</TooltipTrigger>
        <TooltipContent container={host} side="bottom">
          Bold
        </TooltipContent>
      </Tooltip>,
    );
    const tip = await screen.findByText("Bold");
    expect(host.contains(tip)).toBe(true);
    expect(host.querySelector("[data-slot=tooltip-positioner]")).toHaveAttribute(
      "data-side",
      "bottom",
    );
    host.remove();
  });

  it("merges className last and forwards ref on TooltipContent", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Tooltip defaultOpen>
        <TooltipTrigger>B</TooltipTrigger>
        <TooltipContent ref={ref} className="px-6 extra">
          Bold
        </TooltipContent>
      </Tooltip>,
    );
    const tip = await screen.findByText("Bold");
    expect(ref.current).toBe(tip);
    expect(tip).toHaveClass("extra", "px-6");
    expect(tip).not.toHaveClass("px-2.5");
  });

  it("puts data-slot on every part", async () => {
    render(
      <TooltipProvider>
        <Demo defaultOpen />
      </TooltipProvider>,
    );
    const tip = await screen.findByText("Bold");
    expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute(
      "data-slot",
      "tooltip-trigger",
    );
    expect(tip).toHaveAttribute("data-slot", "tooltip-content");
    expect(tip.closest("[data-slot=tooltip-positioner]")).not.toBeNull();
  });

  it("renders nothing on the server while closed", () => {
    expect(renderToString(<Demo />)).not.toContain('role="tooltip"');
  });

  it("has no axe violations, closed and open", async () => {
    const { unmount } = render(<Demo />);
    await expectNoA11yViolations(document.body);
    unmount();
    render(<Demo defaultOpen />);
    await screen.findByText("Bold");
    await expectNoA11yViolations(document.body);
  });
});
