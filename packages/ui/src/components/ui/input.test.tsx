import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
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
