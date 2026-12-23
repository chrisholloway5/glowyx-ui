import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Spinner } from "./spinner.js";

describe("Spinner", () => {
  it("says Loading in a status region", () => {
    const { rerender } = render(<Spinner />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Loading");
    const icon = status.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass("lucide-loader-circle");
    rerender(<Spinner label="Chargement" />);
    expect(screen.getByRole("status")).toHaveTextContent("Chargement");
  });

  it("takes its text from label, and refuses children", () => {
    // @ts-expect-error children would be thrown away: label is the way in.
    render(<Spinner>Saving</Spinner>);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<Spinner ref={ref} className="size-6" data-testid="spinner" />);
    const spinner = screen.getByTestId("spinner");
    expect(ref.current).toBe(spinner);
    expect(spinner).toHaveClass("[:where(&)]:relative", "size-6");
    expect(spinner.className).not.toMatch(/(^|\s)size-4(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Spinner />);
    const slots = [...document.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual(["spinner", "spinner-icon", "spinner-label"]);
  });

  it("server-renders without touching window", () => {
    expect(() => renderToString(<Spinner />)).not.toThrow();
  });

  it("has no axe violations", async () => {
    render(<Spinner />);
    await expectNoA11yViolations(document.body);
  });
});
