import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { AnimatedUnderline } from "./animated-underline.js";

testEffectContract({
  slug: "animated-underline",
  render: (props) => <AnimatedUnderline {...props}>Opening hours</AnimatedUnderline>,
});

const line = () => screen.getByText("Opening hours");
const variable = (name: string) =>
  line().style.getPropertyValue(`--glowyx-animated-underline-${name}`);

describe("Animated Underline", () => {
  it("draws a thin line in the text's colour by itself", () => {
    render(<AnimatedUnderline>Opening hours</AnimatedUnderline>);
    expect(line()).toHaveAttribute("data-variant", "draw");
    expect(line()).not.toHaveAttribute("data-active");
    expect(variable("color")).toBe("currentColor");
    expect(variable("thick")).toMatch(/^var\(--glowyx-animated-underline-line,max\(1px,/);
    expect(variable("time")).toBe("var(--glowyx-animated-underline-duration,0.3s)");
  });

  it("takes a colour, a thickness, a time and a line that stays", () => {
    render(
      <AnimatedUnderline active color="var(--primary)" thickness="thick" duration={0.5}>
        Opening hours
      </AnimatedUnderline>,
    );
    expect(line()).toHaveAttribute("data-active", "");
    expect(variable("color")).toBe("var(--primary)");
    expect(variable("thick")).toMatch(/^var\(--glowyx-animated-underline-line,max\(4px,/);
    expect(variable("time")).toBe("0.5s");
  });

  it("can be the link itself, with its own name", () => {
    render(<AnimatedUnderline render={<a href="/hours" />}>Opening hours</AnimatedUnderline>);
    const link = screen.getByRole("link", { name: "Opening hours" });
    expect(link).toHaveAttribute("href", "/hours");
    expect(link).toHaveAttribute("data-glowyx-animated-underline");
  });

  it("leaves the name of the link around it alone", () => {
    render(
      <a href="/hours">
        <AnimatedUnderline>Opening hours</AnimatedUnderline>
      </a>,
    );
    expect(screen.getByRole("link")).toHaveAccessibleName("Opening hours");
  });

  it("answers the control around it, or without one itself", () => {
    const css = /<style[^>]*>([^<]*)</.exec(
      renderToString(<AnimatedUnderline>Opening hours</AnimatedUnderline>),
    )?.[1];
    const root = "[data-glowyx-animated-underline][data-variant]";
    const control = ":is(a,button,summary,[role=button])";
    const able = ":not(:disabled,[aria-disabled=true])";
    for (const now of [":hover", ":focus-visible"]) {
      expect(css).toContain(
        `${root}:is(${control}${able}${now} *),${root}${able}${now}:not(${control} *){--glowyx-animated-underline-on:1}`,
      );
    }
  });
});
