import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Hero,
  HeroActions,
  HeroCopy,
  HeroEyebrow,
  HeroMedia,
  HeroNote,
  HeroText,
  HeroTitle,
} from "./hero-parts.js";

function FullHero() {
  return (
    <Hero aria-labelledby="title">
      <HeroCopy>
        <HeroEyebrow>New in spring</HeroEyebrow>
        <HeroTitle id="title">Plan the week in one place</HeroTitle>
        <HeroText>Tasks, notes and dates for small teams.</HeroText>
        <HeroActions>
          <a href="/start">Start</a>
        </HeroActions>
        <HeroNote>Free for three people.</HeroNote>
      </HeroCopy>
      <HeroMedia>A picture</HeroMedia>
    </Hero>
  );
}

const slot = (container: Element, name: string) =>
  container.querySelector<HTMLElement>(`[data-slot=${name}]`);

describe("Hero", () => {
  it("is a region named by its title, with one h1", async () => {
    const { container } = render(<FullHero />);
    const region = screen.getByRole("region", { name: "Plan the week in one place" });
    expect(region.getAttribute("data-slot")).toBe("hero");
    expect(screen.getByRole("heading", { level: 1 }).id).toBe("title");
    expect(slot(container, "hero-eyebrow")?.tagName).toBe("P");
    await expectNoA11yViolations(container);
  });

  it("prints a dark ground, since paper would leave it out and keep the pale words", () => {
    for (const tone of ["inverse", "over-media"] as const) {
      const { container, unmount } = render(<Hero tone={tone} />);
      expect(container.firstChild).toHaveClass("dark", "[print-color-adjust:exact]");
      unmount();
    }
  });

  it("says align, size, height and tone in data attributes, which its parts read", () => {
    const { container, rerender } = render(<Hero />);
    expect(slot(container, "hero")?.dataset).toMatchObject({
      align: "center",
      size: "md",
      height: "auto",
      tone: "default",
    });
    rerender(<Hero align="start" size="lg" height="screen" tone="inverse" />);
    expect(slot(container, "hero")?.dataset).toMatchObject({
      align: "start",
      size: "lg",
      height: "screen",
      tone: "inverse",
    });
  });

  it("turns inverse and over-media dark, and lays a veil over a picture only", () => {
    const { container, rerender } = render(<Hero tone="inverse" />);
    expect(slot(container, "hero")?.classList).toContain("dark");
    expect(slot(container, "hero-veil")).toBeNull();
    rerender(
      <Hero tone="over-media">
        <img src="data:," alt="" />
      </Hero>,
    );
    // The ground shows until the picture is there, and when it never comes.
    expect(slot(container, "hero")?.classList).toContain("dark");
    expect(slot(container, "hero")?.classList).toContain("bg-background");
    const veil = slot(container, "hero-veil");
    expect(veil?.getAttribute("aria-hidden")).toBe("true");
    // Both have the same z-index: what comes later in the page is drawn on top.
    const picture = container.querySelector("img");
    expect(veil && picture?.compareDocumentPosition(veil)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("puts className last, hands on the ref and takes another element", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Hero ref={ref} render={<header />} className="bg-secondary" tone="muted" id="top">
        Words
      </Hero>,
    );
    expect(ref.current?.tagName).toBe("HEADER");
    expect(ref.current?.id).toBe("top");
    expect(ref.current?.className).toContain("bg-secondary");
    expect(ref.current?.className).not.toContain("bg-muted");
    expect(ref.current?.textContent).toBe("Words");
  });
});

describe("HeroTitle", () => {
  it("is an h2 of the same look with headingLevel 2", () => {
    render(
      <>
        <HeroTitle>One</HeroTitle>
        <HeroTitle headingLevel={2}>Two</HeroTitle>
      </>,
    );
    const [one, two] = screen.getAllByRole("heading");
    expect([one?.tagName, two?.tagName]).toEqual(["H1", "H2"]);
    expect(two?.className).toBe(one?.className);
  });

  it("has rem in the middle of every size, so that it follows the reader's text size", () => {
    render(<HeroTitle>One</HeroTitle>);
    const middles = Array.from(
      screen.getByRole("heading").className.matchAll(/clamp\([^,]+,([^,]+),/g),
      ([, middle]) => middle,
    );
    expect(middles).toHaveLength(3);
    for (const middle of middles) expect(middle).toMatch(/^[\d.]+rem_\+_[\d.]+cqi$/);
  });
});

describe("HeroEyebrow", () => {
  it("can be a link", () => {
    render(<HeroEyebrow render={<a href="/news" />}>What is new</HeroEyebrow>);
    const link = screen.getByRole("link", { name: "What is new" });
    expect(link.getAttribute("data-slot")).toBe("hero-eyebrow");
  });
});

describe("HeroMedia", () => {
  it("says which edge it runs to", () => {
    const { container, rerender } = render(<HeroMedia />);
    expect(slot(container, "hero-media")?.dataset.bleed).toBe("none");
    rerender(<HeroMedia bleed="end" />);
    expect(slot(container, "hero-media")?.dataset.bleed).toBe("end");
  });
});

it("renders on a server", () => {
  expect(renderToString(<FullHero />)).toMatch(/<h1 [^>]*id="title"/);
});
