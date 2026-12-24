import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { toneChip, toneChipOnSolid, toneSurfaces } from "../../lib/tone-styles.js";
import { Callout, CalloutActions, CalloutContent, CalloutTitle } from "./callout.js";

const tones = ["default", "brand", "info", "success", "warning", "error"] as const;
const variants = ["soft", "outline", "solid", "plain"] as const;
const slot = (name: string) => document.querySelector(`[data-slot=callout-${name}]`);

describe("Callout", () => {
  it.each(tones)("%s is a note, never a live region", (tone) => {
    render(<Callout tone={tone}>Back up your data first.</Callout>);
    expect(screen.getByRole("note")).toHaveAttribute("data-tone", tone);
    for (const role of ["alert", "status", "log"]) expect(screen.queryByRole(role)).toBeNull();
    expect(document.querySelector("[aria-live]")).toBeNull();
  });

  it("can be a landmark, and keeps its role when a wrapper passes an undefined one on", () => {
    const { rerender } = render(
      <Callout role="region" aria-labelledby="limits">
        <CalloutTitle id="limits">Limits</CalloutTitle>
      </Callout>,
    );
    expect(screen.getByRole("region", { name: "Limits" })).toBeInTheDocument();

    const passedOn = { role: undefined };
    rerender(<Callout {...passedOn}>Limits</Callout>);
    expect(screen.getByRole("note")).toBeInTheDocument();
  });

  it.each([
    ["warning", "Warning: Unsaved changes"],
    ["error", "Error: Unsaved changes"],
    ["info", "Unsaved changes"],
    ["default", "Unsaved changes"],
  ] as const)("says what the colour of %s says, before the title", (tone, text) => {
    render(
      <Callout tone={tone}>
        <CalloutTitle>Unsaved changes</CalloutTitle>
      </Callout>,
    );
    expect(screen.getByRole("note")).toHaveTextContent(text);
    expect(screen.getByRole("note").textContent).toBe(text);
  });

  it("takes a word of the caller's, for any tone, and none", () => {
    const { rerender } = render(
      <Callout tone="warning" toneLabel="Achtung:">
        Text
      </Callout>,
    );
    expect(screen.getByRole("note")).toHaveTextContent("Achtung: Text");
    rerender(
      <Callout tone="brand" toneLabel="Tip:">
        Text
      </Callout>,
    );
    expect(screen.getByRole("note")).toHaveTextContent("Tip: Text");
    rerender(
      <Callout tone="warning" toneLabel={null}>
        Text
      </Callout>,
    );
    expect(screen.getByRole("note").textContent).toBe("Text");
  });

  it("brings an icon with each tone but the default one, takes another, and none", () => {
    const { rerender } = render(<Callout>Text</Callout>);
    expect(slot("icon")).toBeNull();
    for (const tone of tones.slice(1)) {
      rerender(<Callout tone={tone}>Text</Callout>);
      expect(slot("icon")).toHaveAttribute("aria-hidden", "true");
      expect(slot("icon")?.querySelector("svg"), tone).not.toBeNull();
    }
    rerender(<Callout icon={<b data-testid="mark" />}>Text</Callout>);
    expect(slot("icon")).toContainElement(screen.getByTestId("mark"));
    // No box is left where the icon would be: it would push the text in.
    for (const none of [null, false]) {
      rerender(
        <Callout tone="info" icon={none}>
          Text
        </Callout>,
      );
      expect(screen.getByRole("note").children).toHaveLength(1);
    }
  });

  it.each(variants.flatMap((variant) => tones.map((tone) => [variant, tone] as const)))(
    "wears the %s %s surface, and a chip that shows on it",
    (variant, tone) => {
      render(
        <Callout variant={variant} tone={tone} icon={<b />}>
          Text
        </Callout>,
      );
      expect(screen.getByRole("note")).toHaveClass(...toneSurfaces[variant][tone].split(" "));
      const chip = variant === "solid" ? toneChipOnSolid : toneChip;
      expect(slot("icon")).toHaveClass(...chip[tone].split(" "));
    },
  );

  it("merges className last, forwards refs and renders another element", () => {
    const ref = createRef<HTMLDivElement>();
    const title = createRef<HTMLDivElement>();
    render(
      <Callout ref={ref} render={<aside />} className="p-8">
        <CalloutTitle ref={title} render={<h3 />}>
          Limits
        </CalloutTitle>
      </Callout>,
    );
    expect(ref.current?.tagName).toBe("ASIDE");
    expect(ref.current).toHaveClass("p-8");
    expect(ref.current).not.toHaveClass("p-4");
    expect(screen.getByRole("heading", { level: 3, name: "Limits" })).toBe(title.current);
  });

  it("server-renders", () => {
    const html = renderToString(
      <Callout tone="info">
        <CalloutContent>Text</CalloutContent>
      </Callout>,
    );
    expect(html).toContain('role="note"');
  });

  it.each(variants)("has no axe violations (%s)", async (variant) => {
    render(
      <Callout tone="warning" variant={variant}>
        <CalloutTitle render={<h2 />}>Moving to a new region</CalloutTitle>
        <CalloutContent>
          <p>
            It takes an hour. Read <a href="/moving">what to expect</a>.
          </p>
          <ul>
            <li>Uploads are paused.</li>
          </ul>
        </CalloutContent>
        <CalloutActions>
          <button type="button">Move</button>
        </CalloutActions>
      </Callout>,
    );
    await expectNoA11yViolations(document.body);
  });
});
