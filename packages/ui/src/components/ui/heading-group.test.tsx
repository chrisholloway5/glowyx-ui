import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Heading } from "./heading.js";
import {
  HeadingEyebrow,
  HeadingGroup,
  type HeadingGroupProps,
  HeadingLead,
} from "./heading-group.js";

const Prices = (props: HeadingGroupProps) => (
  <HeadingGroup data-testid="group" {...props}>
    <HeadingEyebrow>Pricing</HeadingEyebrow>
    <Heading>One price for all</Heading>
    <HeadingLead>No fee for a seat.</HeadingLead>
  </HeadingGroup>
);
const group = () => screen.getByTestId("group");
const lead = () => screen.getByText("No fee for a seat.");

describe("HeadingGroup", () => {
  it("is an hgroup with one heading and paragraphs", async () => {
    render(<Prices />);
    expect(group().localName).toBe("hgroup");
    expect([...group().children].map(({ localName }) => localName)).toEqual(["p", "h2", "p"]);
    // The small line is no heading.
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    await expectNoA11yViolations(document.body);
  });

  it.each([
    ["sm", "title-lg", "body"],
    ["md", "title-xl", "body-lg"],
    ["lg", "display-sm", "lead"],
  ] as const)("gives both the size %s", (size, heading, text) => {
    render(<Prices size={size} />);
    expect(screen.getByRole("heading")).toHaveAttribute("data-size", heading);
    expect(lead()).toHaveAttribute("data-size", text);
  });

  it("leaves a size of their own alone, and whatever else stands in it", () => {
    render(
      <HeadingGroup size="lg">
        {false}
        <Heading level={3} size="title-lg">
          One price
        </Heading>
        <HeadingLead size="body-sm">Small</HeadingLead>
        <p data-testid="other">Other</p>
      </HeadingGroup>,
    );
    expect(screen.getByRole("heading", { level: 3 })).toHaveAttribute("data-size", "title-lg");
    expect(screen.getByText("Small")).toHaveAttribute("data-size", "body-sm");
    expect(screen.getByTestId("other").outerHTML).toBe('<p data-testid="other">Other</p>');
  });

  it("gives refs, classes and attributes on, and renders on a server", () => {
    const refs = [createRef<HTMLElement>(), createRef<HTMLElement>(), createRef<HTMLElement>()];
    render(
      <HeadingGroup ref={refs[0]} render={<header />} align="center" className="mb-8">
        <HeadingEyebrow ref={refs[1]} render={<a href="/prices">x</a>} className="mb-4">
          Pricing
        </HeadingEyebrow>
        <HeadingLead ref={refs[2]} id="lead" measure="narrow">
          Text
        </HeadingLead>
      </HeadingGroup>,
    );
    expect(refs[0]?.current).toHaveClass("mb-8", "text-center");
    expect(refs[0]?.current?.localName).toBe("header");
    expect(refs[1]?.current).toHaveAttribute("href", "/prices");
    expect(refs[2]?.current).toHaveAttribute("id", "lead");
    expect(refs[2]?.current).toHaveClass("max-w-[45ch]");
    expect(renderToString(<Prices size="lg" />)).toContain('data-size="display-sm"');
  });
});

describe("HeadingEyebrow", () => {
  it("leaves its icon out for screen readers", () => {
    render(
      <HeadingEyebrow icon={<svg data-testid="icon" />} variant="pill" tone="muted">
        New
      </HeadingEyebrow>,
    );
    expect(screen.getByTestId("icon").parentElement).toHaveAttribute("aria-hidden", "true");
    const eyebrow = screen.getByText("New").parentElement;
    expect(eyebrow).toHaveAttribute("data-variant", "pill");
    expect(eyebrow).toHaveAttribute("data-tone", "muted");
  });
});
