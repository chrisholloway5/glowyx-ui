import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AccountReadyIllustration,
  AllDoneIllustration,
  CheckInboxIllustration,
  GoalReachedIllustration,
  MessageSentIllustration,
  OrderPlacedIllustration,
  PaymentDoneIllustration,
  PublishedIllustration,
  WelcomeIllustration,
} from "./success-illustrations.js";

const pictures = {
  AllDoneIllustration,
  MessageSentIllustration,
  PaymentDoneIllustration,
  WelcomeIllustration,
  AccountReadyIllustration,
  OrderPlacedIllustration,
  PublishedIllustration,
  GoalReachedIllustration,
  CheckInboxIllustration,
};

const svg = () => document.querySelector("[data-slot=illustration]") as SVGSVGElement;

/** Every colour written on a shape. */
const colors = (picture: Element) =>
  [...picture.querySelectorAll("*")].flatMap((shape) =>
    ["fill", "stroke", "style"].flatMap((name) => shape.getAttribute(name) ?? []),
  );

describe.each(Object.entries(pictures))("%s", (name, Picture) => {
  it("is hidden, or an image with the name it is given", () => {
    const { rerender } = render(<Picture />);
    expect(svg()).toHaveAttribute("aria-hidden", "true");
    expect(svg().textContent).toBe("");
    rerender(<Picture label="What it shows" />);
    expect(screen.getByRole("img", { name: "What it shows" })).toBe(svg());
  });

  it("takes every colour from the theme, and nothing that needs an id", () => {
    render(<Picture />);
    const names = /^(none|var\(--glowyx-art-(line|surface|soft|accent|glow|success)\))$/;
    for (const color of colors(svg())) expect(color).toMatch(names);
    expect(svg().querySelectorAll("[id], defs, text, image")).toHaveLength(0);
  });

  it("has the success colour in one place, whatever its tone", () => {
    render(<Picture tone="warm" />);
    const marks = svg().querySelectorAll('[fill="var(--glowyx-art-success)"]');
    expect(marks).toHaveLength(name === "AllDoneIllustration" ? 3 : 1);
    expect(svg()).toHaveClass("[--glowyx-art-success:--theme(--color-success)]");
  });

  it("leaves out fine lines when small, and keeps the thing itself", () => {
    render(<Picture size="sm" />);
    const fine = svg().querySelectorAll("[data-detail]");
    expect(fine.length).toBeGreaterThan(0);
    for (const line of fine) line.remove();
    expect(svg().querySelectorAll("rect, circle, path").length).toBeGreaterThan(4);
  });

  it("moves only when asked to, and is whole on the server", () => {
    const still = renderToString(<Picture />);
    expect(still).not.toContain("@keyframes");
    const moving = renderToString(<Picture animated />);
    expect(moving).toContain("data-pop");
    // The style is the only thing that is added.
    expect(moving.replace(/<style>.*<\/style>| data-animated=""/g, "")).toBe(still);
  });

  it("goes by its own name, and hands a ref, props and classes to the svg", () => {
    expect((Picture as { render?: { name: string } }).render?.name).toBe(name);
    const ref = createRef<SVGSVGElement>();
    render(<Picture ref={ref} size="lg" tone="warm" id="art" className="w-32" />);
    expect(ref.current).toBe(svg());
    expect(svg()).toHaveAttribute("id", "art");
    expect(svg()).toHaveAttribute("data-size", "lg");
    expect(svg()).toHaveAttribute("data-tone", "warm");
    expect(svg()).toHaveClass("w-32");
    expect(svg()).not.toHaveClass("w-60");
  });
});

it("lets a class change the success colour", () => {
  render(<GoalReachedIllustration className="[--glowyx-art-success:var(--primary)]" />);
  expect(svg()).toHaveClass("[--glowyx-art-success:var(--primary)]");
  expect(svg()).not.toHaveClass("[--glowyx-art-success:--theme(--color-success)]");
});

it("has no axe violations", async () => {
  render(Object.entries(pictures).map(([name, Picture]) => <Picture key={name} label={name} />));
  await expectNoA11yViolations(document.body);
});
