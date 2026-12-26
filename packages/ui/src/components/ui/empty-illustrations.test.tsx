import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  EmptyCartIllustration,
  EmptyInboxIllustration,
  EmptyListIllustration,
  NoDataIllustration,
  NoEventsIllustration,
  NoFavoritesIllustration,
  NoFilesIllustration,
  NoImagesIllustration,
  NoMembersIllustration,
  NoMessagesIllustration,
  NoNotificationsIllustration,
  NoOrdersIllustration,
  NoResultsIllustration,
} from "./empty-illustrations.js";

const pictures = {
  EmptyListIllustration,
  NoResultsIllustration,
  EmptyInboxIllustration,
  NoNotificationsIllustration,
  NoMessagesIllustration,
  NoFilesIllustration,
  NoDataIllustration,
  EmptyCartIllustration,
  NoFavoritesIllustration,
  NoEventsIllustration,
  NoMembersIllustration,
  NoImagesIllustration,
  NoOrdersIllustration,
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
    const names = /^(none|var\(--glowyx-art-(line|surface|soft|accent|glow)\))$/;
    for (const color of colors(svg())) expect(color).toMatch(names);
    expect(svg().querySelectorAll("[id], defs, text, image")).toHaveLength(0);
  });

  it("says with a dashed outline that something could be there, when small too", () => {
    render(<Picture size="sm" />);
    for (const fine of svg().querySelectorAll("[data-detail]")) fine.remove();
    const outlines = svg().querySelectorAll(
      '[stroke-dasharray][stroke="var(--glowyx-art-accent)"]',
    );
    expect(outlines).toHaveLength(1);
    // And the thing itself.
    expect(svg().querySelectorAll('[fill="var(--glowyx-art-surface)"]').length).toBeGreaterThan(0);
  });

  it("moves only when asked to, and is whole on the server", () => {
    const still = renderToString(<Picture />);
    expect(still).not.toContain("@keyframes");
    const moving = renderToString(<Picture animated />);
    expect(moving).toContain("data-draw");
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

it("has no axe violations", async () => {
  render(Object.entries(pictures).map(([name, Picture]) => <Picture key={name} label={name} />));
  await expectNoA11yViolations(document.body);
});
