import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { Input } from "./input.js";

describe("Input", () => {
  it("is labelled by its <label>", () => {
    render(
      <>
        <label htmlFor="email">Email</label>
        <Input id="email" />
      </>,
    );
    expect(screen.getByLabelText("Email")).toBeInstanceOf(HTMLInputElement);
  });

  it("accepts typing and forwards onValueChange", async () => {
    const onValueChange = vi.fn();
    render(<Input aria-label="Name" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByLabelText("Name"), "Ada");
    expect(onValueChange).toHaveBeenLastCalledWith("Ada", expect.anything());
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLInputElement>();
    render(<Input ref={ref} aria-label="Name" className="border-red-500" />);
    const input = screen.getByLabelText("Name");
    expect(ref.current).toBe(input);
    expect(input.className).toContain("border-red-500");
    expect(input.className).not.toMatch(/(^|\s)border-input(\s|$)/);
  });

  it("is as high as a button of the same size, and lets a height in className win", () => {
    render(
      <>
        <Input aria-label="Small" size="sm" />
        <Input aria-label="Middle" />
        <Input aria-label="Large" size="lg" />
        <Input aria-label="Tall" size="lg" className="h-14" />
      </>,
    );
    expect(defaultClasses(screen.getByLabelText("Small"))).toEqual(expect.arrayContaining(["h-8"]));
    expect(defaultClasses(screen.getByLabelText("Middle"))).toEqual(
      expect.arrayContaining(["h-10"]),
    );
    expect(defaultClasses(screen.getByLabelText("Large"))).toContain("h-11");
    expect(defaultClasses(screen.getByLabelText("Tall"))).toContain("h-14");
    expect(screen.getByLabelText("Tall")).not.toHaveClass("h-11");
    // HTML's size is a number of characters.
    expect(screen.getByLabelText("Small")).not.toHaveAttribute("size");
  });

  it("lets a text size and a background in className win, at every width and when read-only", () => {
    render(
      <>
        <Input aria-label="Size" className="text-lg" />
        <Input aria-label="Background" readOnly className="bg-transparent" />
        <Input aria-label="File" type="file" className="px-6" />
      </>,
    );
    const classes = (name: string, part: RegExp) =>
      screen
        .getByLabelText(name)
        .className.split(" ")
        .filter((one) => part.test(one) && !/file:|selection:|GrayText/.test(one));
    expect(classes("Size", /(^|:)text-(base|sm|lg|\[|\()/)).toEqual(["text-lg"]);
    expect(classes("Background", /(^|:)bg-/)).toEqual(["bg-transparent"]);
    expect(classes("File", /(^|:)p[xse]-/)).toEqual(["px-6"]);
  });

  // Its type check runs in npm run typecheck; Vitest itself does not check types.
  it("does not take HTML's size", () => {
    // @ts-expect-error size is "sm", "md" or "lg"
    const characters = <Input aria-label="Postcode" size={20} />;
    expect(characters.props).toHaveProperty("size", 20);
  });

  it("marks invalid state for assistive tech", () => {
    render(<Input aria-label="Email" aria-invalid="true" />);
    expect(screen.getByLabelText("Email")).toBeInvalid();
  });

  it("has no axe violations (normal, disabled, invalid)", async () => {
    const { container } = render(
      <div>
        <Input aria-label="Normal" />
        <Input aria-label="Disabled" disabled />
        <Input aria-label="Invalid" aria-invalid="true" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
