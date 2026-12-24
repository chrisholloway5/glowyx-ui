import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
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

  it("draws what it always drew when nothing new is asked for", () => {
    // As version 0.1.0 wrote it, but for the drawing, which is lucide's, and for the variables.
    const html = renderToString(<Spinner />)
      .replace(/(?<=class=")[^"]*/g, (classes) => defaultClasses(classes).join(" "))
      .replace(/<svg.*class="[^"]*(animate-spin[^"]*)".*<\/svg>/, "<$1>");
    expect(html).toBe(
      '<span data-slot="spinner" role="status" class="[:where(&amp;)]:relative inline-flex size-4 shrink-0 [&amp;&gt;svg]:size-full"><animate-spin motion-reduce:animate-none><span data-slot="spinner-label" class="sr-only">Loading</span></span>',
    );
  });

  it("has five drawings, each hidden and each turning as a whole", () => {
    const { rerender } = render(<Spinner />);
    const drawings = (["arc", "track", "double", "spokes", "comet"] as const).map((variant) => {
      rerender(<Spinner variant={variant} />);
      const icon = document.querySelector("[data-slot=spinner-icon]") as Element;
      expect(icon).toHaveAttribute("aria-hidden", "true");
      const turning = document.querySelectorAll(".animate-spin");
      expect(turning).toHaveLength(variant === "double" ? 2 : 1);
      for (const box of turning) {
        expect(["svg", "SPAN"]).toContain(box.tagName);
        expect(box).toHaveClass("motion-reduce:animate-none");
      }
      expect(screen.getByRole("status")).toHaveAttribute("data-variant", variant);
      return icon.outerHTML;
    });
    expect(new Set(drawings).size).toBe(5);
  });

  it("takes a named size, and a size in className wins", () => {
    const { rerender } = render(<Spinner size="lg" />);
    const status = screen.getByRole("status");
    expect(status).toHaveClass("size-10");
    expect(status).not.toHaveClass("size-4");
    expect(status.querySelector("svg")).toHaveAttribute("stroke-width", "1.5");
    rerender(<Spinner size="lg" className="size-5" />);
    expect(status).toHaveClass("size-5");
    expect(status).not.toHaveClass("size-10");
  });

  it("leaves out the status region and its text when it is decorative", () => {
    render(<Spinner decorative data-testid="spinner" />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByTestId("spinner")).toHaveTextContent("");
  });

  it("hides the drawing for the delay, and says its text from the start", () => {
    const { rerender } = render(<Spinner delay={300} />);
    const waiting = document.querySelector<HTMLElement>("[data-slot=spinner-delay]");
    expect(waiting?.style.animation).toContain("ease-out 300ms backwards");
    expect(waiting?.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    rerender(<Spinner delay={Number.NaN} />);
    expect(document.querySelector("[data-slot=spinner-delay]")).toBeNull();
  });

  it.each([
    [2, "0.5s"],
    [0.5, "2s"],
    [0, ""],
    [-1, ""],
    [Number.NaN, ""],
  ])("turns at the speed %s", (speed, duration) => {
    render(<Spinner speed={speed} />);
    const icon = document.querySelector<SVGElement>("svg");
    expect(icon?.style.animationDuration).toBe(duration);
  });
});
