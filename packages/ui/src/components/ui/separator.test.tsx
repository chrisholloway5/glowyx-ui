import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Separator } from "./separator.js";

describe("Separator", () => {
  it("is a horizontal separator by default", () => {
    render(<Separator />);
    const separator = screen.getByRole("separator");
    expect(separator).toHaveAttribute("aria-orientation", "horizontal");
    expect(separator).toHaveAttribute("data-orientation", "horizontal");
  });

  it("turns vertical", () => {
    render(<Separator orientation="vertical" />);
    const separator = screen.getByRole("separator");
    expect(separator).toHaveAttribute("aria-orientation", "vertical");
    expect(separator).toHaveAttribute("data-orientation", "vertical");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Separator ref={ref} className="bg-primary" />);
    const separator = screen.getByRole("separator");
    expect(ref.current).toBe(separator);
    expect(separator.className).toContain("bg-primary");
    expect(separator.className).not.toMatch(/(^|\s)bg-border(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Separator />);
    const slots = [...document.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual(["separator"]);
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Separator orientation="vertical" />)).not.toThrow();
  });

  it("has no axe violations", async () => {
    render(
      <div>
        <p>Glowyx UI</p>
        <Separator />
        <p>Components you copy or install.</p>
        <div style={{ display: "flex" }}>
          <span>Docs</span>
          <Separator orientation="vertical" />
          <span>GitHub</span>
        </div>
      </div>,
    );
    await expectNoA11yViolations(document.body);
  });
});
