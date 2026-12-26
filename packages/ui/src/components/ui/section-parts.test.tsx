import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { themes, wireframeTheme } from "../../../test/themes.js";
import { type AnyColor, contrastRatio, parseColor } from "../../lib/color-math.js";
import {
  Section,
  SectionActions,
  SectionDescription,
  SectionEyebrow,
  SectionHeader,
  SectionItemTitle,
  SectionPanel,
  SectionTitle,
} from "./section-parts.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);

describe("Section", () => {
  it("is a region named by its title", async () => {
    const { container } = render(
      <Section>
        <SectionHeader>
          <SectionEyebrow>Rotas</SectionEyebrow>
          <SectionTitle>Plan the week</SectionTitle>
          <SectionDescription>Write it once.</SectionDescription>
          <SectionActions>
            <a href="/start">Start</a>
          </SectionActions>
        </SectionHeader>
      </Section>,
    );
    expect(screen.getByRole("region", { name: "Plan the week" })).toBe(slot("section"));
    expect(slot("section-eyebrow")?.tagName).toBe("P");
    await expectNoA11yViolations(container);
  });

  it("has its name in the server's HTML", () => {
    const html = renderToString(
      <Section>
        <SectionTitle>Plan the week</SectionTitle>
      </Section>,
    );
    const [, name] = /aria-labelledby="([^"]+)"/.exec(html) ?? [];
    expect(name).toBeTruthy();
    expect(html).toContain(`<h2 data-slot="section-title" id="${name}"`);
  });

  it("is no region without a title, and becomes one when a title comes", () => {
    const { rerender } = render(<Section>Words</Section>);
    expect(screen.queryByRole("region")).toBeNull();
    expect(slot("section")?.hasAttribute("aria-labelledby")).toBe(false);
    rerender(
      <Section>
        <SectionTitle>Now</SectionTitle>
      </Section>,
    );
    expect(screen.getByRole("region", { name: "Now" })).toBeTruthy();
    rerender(<Section>Words</Section>);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("takes the title's own id, and a name of the caller's before the title", () => {
    const { rerender } = render(
      <Section>
        <SectionTitle id="plans">Plans</SectionTitle>
      </Section>,
    );
    expect(screen.getByRole("region", { name: "Plans" }).getAttribute("aria-labelledby")).toBe(
      "plans",
    );
    rerender(
      <Section aria-label="What it costs">
        <SectionTitle>Plans</SectionTitle>
      </Section>,
    );
    expect(screen.getByRole("region", { name: "What it costs" })).toBeTruthy();
  });

  it("hands on the ref, takes another element and puts className last", () => {
    const ref = createRef<HTMLElement>();
    render(<Section ref={ref} render={<aside />} id="more" tone="muted" className="bg-card" />);
    expect(ref.current?.tagName).toBe("ASIDE");
    expect(ref.current?.id).toBe("more");
    expect(ref.current?.className).toContain("bg-card");
    expect(ref.current?.className).not.toContain("bg-muted");
  });
});

describe("heading levels", () => {
  const levels = () => screen.getAllByRole("heading").map((each) => each.tagName);

  it("follow headingLevel, and names inside are one below", () => {
    const { rerender } = render(
      <Section>
        <SectionTitle>One</SectionTitle>
        <SectionItemTitle>Two</SectionItemTitle>
      </Section>,
    );
    expect(levels()).toEqual(["H2", "H3"]);
    rerender(
      <Section headingLevel={3}>
        <SectionTitle>One</SectionTitle>
        <SectionItemTitle>Two</SectionItemTitle>
      </Section>,
    );
    expect(levels()).toEqual(["H3", "H4"]);
  });

  it("go one down in a section inside a section, and never past h6", () => {
    render(
      <Section headingLevel={4}>
        <SectionTitle>One</SectionTitle>
        <Section>
          <SectionTitle>Two</SectionTitle>
          <SectionItemTitle>Three</SectionItemTitle>
          <Section>
            <SectionTitle>Four</SectionTitle>
            <SectionItemTitle>Five</SectionItemTitle>
          </Section>
        </Section>
      </Section>,
    );
    expect(levels()).toEqual(["H4", "H5", "H6", "H6", "H6"]);
  });

  it("are those of a section when the parts stand alone", () => {
    render(
      <>
        <SectionTitle>One</SectionTitle>
        <SectionItemTitle>Two</SectionItemTitle>
      </>,
    );
    expect(levels()).toEqual(["H2", "H3"]);
  });
});

describe("the parts", () => {
  it("print a dark ground, since paper would leave it out and keep the pale words", () => {
    for (const tone of ["inverse", "primary"] as const) {
      const { container, unmount } = render(
        <Section tone={tone}>
          <SectionPanel tone={tone} />
        </Section>,
      );
      for (const slot of ["section", "section-panel"])
        expect(container.querySelector(`[data-slot=${slot}]`)).toHaveClass(
          "[print-color-adjust:exact]",
        );
      unmount();
    }
  });

  it("say what they are in data attributes", () => {
    render(
      <Section tone="inverse" spacing="lg" separate>
        <SectionHeader layout="split">
          <SectionTitle size="lg">One</SectionTitle>
        </SectionHeader>
        <SectionPanel tone="primary" size="sm" bleed />
      </Section>,
    );
    expect(slot("section")?.dataset).toMatchObject({ tone: "inverse", spacing: "lg" });
    expect(slot("section")?.hasAttribute("data-separate")).toBe(true);
    expect(slot("section")?.classList).toContain("dark");
    expect(slot("section-header")?.dataset).toMatchObject({ align: "start", layout: "split" });
    expect(slot("section-title")?.dataset.size).toBe("lg");
    expect(slot("section-panel")?.dataset).toMatchObject({ tone: "primary", size: "sm" });
  });

  it("doesn't split a header whose words stand in the middle", () => {
    render(<SectionHeader align="center" layout="split" />);
    expect(slot("section-header")?.dataset.layout).toBe("stack");
  });
});

describe("the brand's colour as a ground", () => {
  const color = (value: string): AnyColor => {
    const found = parseColor(value);
    if (!found) throw new Error(`${value} is no colour`);
    return found;
  };
  /** As `color-mix(in oklab, one share, other)` does it. */
  const mix = (one: string, share: number, other: string) => {
    const [a, b] = [one, other].map((value) => {
      const [, l = "", c = "", h = ""] = /oklch\(([\d.]+) ([\d.]+) ([\d.]+)/.exec(value) ?? [];
      const angle = (Number(h) * Math.PI) / 180;
      return [Number(l), Number(c) * Math.cos(angle), Number(c) * Math.sin(angle)] as const;
    });
    if (!a || !b) throw new Error("two colours");
    const at = (i: 0 | 1 | 2) => a[i] * share + b[i] * (1 - share);
    const hue = ((Math.atan2(at(2), at(1)) * 180) / Math.PI + 360) % 360;
    return color(`oklch(${at(0)} ${Math.hypot(at(1), at(2))} ${hue})`);
  };
  const all = [...themes, { name: "wireframe", ...wireframeTheme }].flatMap(
    ({ name, light, dark }) => [
      { name: `${name}, light`, tokens: light },
      { name: `${name}, dark`, tokens: dark },
    ],
  );

  it("keeps words at 4.5:1 and the edge of a field at 3:1 in every theme", () => {
    const faint = all.flatMap(({ name, tokens: { primary = "", ...tokens } }) => {
      const ink = tokens["primary-foreground"] ?? "";
      const words = contrastRatio(color(ink), color(primary));
      const onFill = contrastRatio(color(ink), mix(ink, 0.1, primary));
      const edge = contrastRatio(mix(ink, 0.6, primary), color(primary));
      return words >= 4.5 && onFill >= 4.5 && edge >= 3 ? [] : [`${name}: ${words} ${onFill}`];
    });
    expect(faint).toEqual([]);
  });

  it("gives what is inside every token that a button, a field or a link reads", () => {
    render(<SectionPanel tone="primary" />);
    const classes = slot("section-panel")?.className ?? "";
    for (const token of ["background", "foreground", "primary", "primary-foreground", "ring"]) {
      expect(classes).toContain(`*:[--${token}:`);
    }
    expect(classes).toContain("_10%,var(--glowyx-section-brand))");
    expect(classes).toContain("*:[--input:color-mix(in_oklab,var(--glowyx-section-ink)_60%");
  });
});
