import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Skeleton } from "./skeleton.js";

describe("Skeleton", () => {
  it("is hidden from screen readers", () => {
    render(<Skeleton data-testid="skeleton" />);
    expect(screen.getByTestId("skeleton")).toHaveAttribute("aria-hidden", "true");
  });

  it("lets the caller's aria-hidden win", () => {
    render(<Skeleton data-testid="skeleton" aria-hidden="false" />);
    expect(screen.getByTestId("skeleton")).toHaveAttribute("aria-hidden", "false");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<Skeleton ref={ref} className="rounded-full" data-testid="skeleton" />);
    const skeleton = screen.getByTestId("skeleton");
    expect(ref.current).toBe(skeleton);
    expect(skeleton.className).toContain("rounded-full");
    expect(skeleton.className).not.toMatch(/(^|\s)rounded-md(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Skeleton />);
    const slots = [...document.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual(["skeleton"]);
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Skeleton />)).not.toThrow();
  });

  it("has no axe violations", async () => {
    render(<Skeleton className="h-4 w-32" />);
    await expectNoA11yViolations(document.body);
  });
});
