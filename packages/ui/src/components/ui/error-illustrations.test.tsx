import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ExpiredIllustration,
  ForbiddenIllustration,
  MaintenanceIllustration,
  NotFoundIllustration,
  OfflineIllustration,
  PaymentFailedIllustration,
  ServerErrorIllustration,
  TimeoutIllustration,
  TooManyRequestsIllustration,
  UnsupportedIllustration,
} from "./error-illustrations.js";

const pictures = {
  NotFoundIllustration,
  ServerErrorIllustration,
  OfflineIllustration,
  ForbiddenIllustration,
  MaintenanceIllustration,
  ExpiredIllustration,
  TimeoutIllustration,
  UnsupportedIllustration,
  PaymentFailedIllustration,
  TooManyRequestsIllustration,
};

const svg = () => document.querySelector("[data-slot=illustration]") as SVGSVGElement;

/** Every colour written on the frame or on a shape. */
const colors = (picture: Element) =>
  [picture, ...picture.querySelectorAll("*")].flatMap((shape) =>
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

  it("takes every colour from the theme with a grey to fall back on, and needs no id", () => {
    render(<Picture />);
    const names =
      /^(none|var\(--glowyx-art-((line|accent|warning),#71717a|surface,Canvas|soft,#a1a1aa66)\))$/;
    for (const color of colors(svg())) expect(color).toMatch(names);
    expect(svg().querySelectorAll("[id], defs, text, image")).toHaveLength(0);
  });

  it("has the warning colour in one place, whatever its size and tone", () => {
    render(<Picture size="sm" tone="primary" />);
    for (const fine of svg().querySelectorAll("[data-detail]")) fine.remove();
    const marks = svg().querySelectorAll(
      '[fill^="var(--glowyx-art-warning"], [stroke^="var(--glowyx-art-warning"]',
    );
    expect(marks).toHaveLength(1);
    expect(svg()).toHaveAttribute("data-tone", "primary");
  });

  it("is grey and calm unless told otherwise, with a size of its own", () => {
    const { rerender } = render(<Picture />);
    expect(svg()).toHaveAttribute("data-tone", "neutral");
    expect(svg()).toHaveAttribute("width", "160");
    expect(svg()).toHaveAttribute("height", "120");
    rerender(<Picture size="lg" />);
    expect(svg()).toHaveAttribute("width", "240");
  });

  it("moves only when asked to, and is whole on the server", () => {
    const still = renderToString(<Picture />);
    expect(still).not.toContain("@keyframes");
    const moving = renderToString(<Picture animated />);
    expect(moving).toMatch(/data-(draw|pop)/);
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

it("lets a class change the warning colour", () => {
  render(<ForbiddenIllustration className="[--glowyx-art-warning:var(--destructive)]" />);
  expect(
    svg()
      .getAttribute("class")
      ?.match(/(?<!:)\[--glowyx-art-warning:/g),
  ).toHaveLength(1);
  expect(svg()).toHaveClass("[--glowyx-art-warning:var(--destructive)]");
});

it("has no axe violations", async () => {
  render(Object.entries(pictures).map(([name, Picture]) => <Picture key={name} label={name} />));
  await expectNoA11yViolations(document.body);
});
