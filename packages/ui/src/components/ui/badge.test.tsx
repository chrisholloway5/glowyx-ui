import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { statusClasses } from "../../lib/status-styles.js";
import { Badge } from "./badge.js";

const variants = [
  "default",
  "secondary",
  "outline",
  "info",
  "success",
  "warning",
  "error",
] as const;

describe("Badge", () => {
  it.each([
    ["default", "bg-primary"],
    ["secondary", "bg-secondary"],
    ["outline", "border-border"],
    ["info", "bg-info"],
    ["success", "bg-success"],
    ["warning", "bg-warning"],
    ["error", "bg-destructive"],
  ] as const)("draws the %s variant", (variant, fill) => {
    render(<Badge variant={variant}>Paid</Badge>);
    const badge = screen.getByText("Paid");
    expect(badge).toHaveAttribute("data-variant", variant);
    expect(badge).toHaveClass(fill);
  });

  it("is the default variant when none is given", () => {
    render(<Badge>New</Badge>);
    const badge = screen.getByText("New");
    expect(badge).toHaveAttribute("data-variant", "default");
    expect(badge).toHaveClass("bg-primary", "text-primary-foreground");
  });

  it.each(["info", "success", "warning", "error"] as const)(
    "colours the %s variant with the shared status classes",
    (variant) => {
      render(<Badge variant={variant}>Status</Badge>);
      const badge = screen.getByText("Status");
      for (const name of statusClasses[variant].split(" ")) {
        expect(badge, name).toHaveClass(name);
      }
    },
  );

  it("is a pill that keeps its ring clear of its fill", () => {
    render(<Badge>New</Badge>);
    expect(defaultClasses(screen.getByText("New"))).toEqual(
      expect.arrayContaining([
        "rounded-[calc(var(--radius)*4)]",
        "focus-visible:ring-[3px]",
        "focus-visible:ring-ring",
        "focus-visible:ring-offset-2",
        "focus-visible:ring-offset-background",
      ]),
    );
  });

  it("renders as a link with render", () => {
    render(<Badge render={<a href="/inbox" />}>3 new</Badge>);
    const link = screen.getByRole("link", { name: "3 new" });
    expect(link).toHaveAttribute("href", "/inbox");
    expect(link).toHaveAttribute("data-slot", "badge");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Badge ref={ref} className="px-4" data-testid="badge">
        New
      </Badge>,
    );
    const badge = screen.getByTestId("badge");
    expect(ref.current).toBe(badge);
    expect(badge.className).toContain("px-4");
    expect(badge.className).not.toMatch(/(^|\s)px-2(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Badge>New</Badge>);
    const slots = [...document.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual(["badge"]);
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Badge variant="success">Paid</Badge>)).not.toThrow();
  });

  it("has no axe violations", async () => {
    render(
      <div>
        {variants.map((variant) => (
          <Badge key={variant} variant={variant}>
            {variant}
          </Badge>
        ))}
      </div>,
    );
    await expectNoA11yViolations(document.body);
  });
});
