import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { Label } from "./label.js";

describe("Label", () => {
  it("names the control it points at or holds", () => {
    render(
      <>
        <Label htmlFor="name">Name</Label>
        <input id="name" />
        <Label>
          <input type="checkbox" /> Subscribe
        </Label>
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Subscribe" })).toBeInTheDocument();
  });

  it("renders as another element through the render prop", () => {
    render(
      // biome-ignore lint/a11y/noLabelWithoutControl: the test checks the rendered element only, and a span has no control
      <Label render={<span />} data-testid="label">
        Plain text
      </Label>,
    );
    const label = screen.getByTestId("label");
    expect(label.tagName).toBe("SPAN");
    expect(label).toHaveAttribute("data-slot", "label");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(
      <>
        <Label ref={ref} htmlFor="name" className="font-bold" data-testid="label">
          Name
        </Label>
        <input id="name" />
      </>,
    );
    const label = screen.getByTestId("label");
    expect(ref.current).toBe(label);
    expect(label).toHaveClass(holdHiddenInputs, "font-bold");
    expect(label.className).not.toMatch(/(^|\s)font-medium(\s|$)/);
  });

  it("puts data-slot on the label", () => {
    render(
      <>
        <Label htmlFor="name" data-testid="label">
          Name
        </Label>
        <input id="name" />
      </>,
    );
    expect(screen.getByTestId("label")).toHaveAttribute("data-slot", "label");
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <>
          <Label htmlFor="name">Name</Label>
          <input id="name" />
        </>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <Label htmlFor="a">Name</Label>
        <input id="a" />
        <Label>
          <input type="checkbox" disabled /> Disabled option
        </Label>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
