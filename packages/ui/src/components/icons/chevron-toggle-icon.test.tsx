import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible.js";
import { ChevronToggleIcon } from "./chevron-toggle-icon.js";

const icon = () => document.querySelector("[data-slot=chevron-toggle-icon]") as SVGSVGElement;
const lines = () => icon().querySelectorAll("[data-slot=chevron-toggle-icon-line]");

describe("ChevronToggleIcon", () => {
  it("is drawn open by the server when it is on", () => {
    const html = renderToString(<ChevronToggleIcon on />);
    expect(html).toContain('data-on=""');
    expect(html).toContain("[--glowyx-icon-on:1]");
  });

  // What the icon follows. That it does is proved in a browser: e2e/items/chevron-toggle-icon.spec.ts.
  it("finds aria-expanded on the trigger of a Collapsible", async () => {
    render(
      <Collapsible>
        <CollapsibleTrigger>
          Delivery <ChevronToggleIcon />
        </CollapsibleTrigger>
        <CollapsibleContent>Two days</CollapsibleContent>
      </Collapsible>,
    );
    const trigger = screen.getByRole("button", { name: "Delivery" });
    expect(trigger).toContainElement(icon());
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("bends with two lines for each chevron, which begin at its point", () => {
    const { rerender } = render(<ChevronToggleIcon />);
    const starts = () => Array.from(lines(), (line) => line.getAttribute("d")?.split(/[Hh]/)[0]);
    expect(starts()).toEqual(["M12 12", "M12 12"]);
    rerender(<ChevronToggleIcon pair />);
    expect(starts()).toEqual(["M12 6.5", "M12 6.5", "M12 17.5", "M12 17.5"]);
  });

  it("turns each chevron of a pair by itself, and a quarter turn takes both together", () => {
    const { rerender } = render(<ChevronToggleIcon motion="turn" pair />);
    expect(lines()).toHaveLength(2);
    rerender(<ChevronToggleIcon motion="quarter" pair />);
    expect(lines()).toHaveLength(1);
  });

  it("changes sides from right to left only where it points along the text", () => {
    const { rerender } = render(<ChevronToggleIcon motion="quarter" />);
    expect(icon()).toHaveClass("rtl:-scale-x-100");
    rerender(<ChevronToggleIcon />);
    expect(icon()).not.toHaveClass("rtl:-scale-x-100");
  });

  it("passes props, a ref and classes to the svg, and is hidden without a label", () => {
    const ref = createRef<SVGSVGElement>();
    render(<ChevronToggleIcon ref={ref} id="chevron" className="text-primary" />);
    expect(ref.current).toBe(icon());
    expect(icon()).toHaveAttribute("id", "chevron");
    expect(icon()).toHaveClass("text-primary");
    expect(icon()).toHaveAttribute("aria-hidden", "true");
  });
});
