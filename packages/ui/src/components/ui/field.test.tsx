import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
} from "./field.js";
import { Input } from "./input.js";
import { Switch } from "./switch.js";

describe("Field", () => {
  it("names its control with FieldLabel and describes it with FieldDescription", () => {
    render(
      <Field>
        <FieldLabel>Email</FieldLabel>
        <Input type="email" />
        <FieldDescription>We send receipts here.</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
      "We send receipts here.",
    );
  });

  it("shows FieldError and marks the control invalid when the field is invalid", () => {
    render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldError>Enter an email address.</FieldError>
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(expect.stringContaining("Enter an email address."));
  });

  it("an explicit match wins over the Field's invalid", () => {
    render(
      <Field invalid>
        <FieldLabel>Name</FieldLabel>
        <Input />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>,
    );
    expect(screen.queryByText("Enter your name.")).toBeNull();
  });

  it("shows a constraint's FieldError once the control loses focus", async () => {
    render(
      <Field validationMode="onBlur">
        <FieldLabel>Name</FieldLabel>
        <Input required />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>,
    );
    expect(screen.queryByText("Enter your name.")).toBeNull();
    // Base UI reports valueMissing only once the value has changed, so type and clear it.
    const input = screen.getByRole("textbox", { name: "Name" });
    await userEvent.type(input, "a");
    await userEvent.clear(input);
    await userEvent.tab();
    expect(await screen.findByText("Enter your name.")).toBeVisible();
  });

  it("disables its control and marks its label when disabled", () => {
    render(
      <Field disabled>
        <FieldLabel>Name</FieldLabel>
        <Input />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
    expect(screen.getByText("Name")).toHaveAttribute("data-disabled");
  });

  it("names a Fieldset by its FieldsetLegend", () => {
    render(
      <Fieldset>
        <FieldsetLegend>Shipping address</FieldsetLegend>
        <Input aria-label="Street" />
      </Fieldset>,
    );
    expect(screen.getByRole("group", { name: "Shipping address" })).toBeInTheDocument();
  });

  it("merges className last and forwards ref on Field and Fieldset", () => {
    const fieldRef = createRef<HTMLDivElement>();
    const fieldsetRef = createRef<HTMLFieldSetElement>();
    render(
      <>
        <Field ref={fieldRef} className="gap-4" data-testid="field">
          <FieldLabel>Name</FieldLabel>
          <Input />
        </Field>
        <Fieldset ref={fieldsetRef} className="gap-6" data-testid="fieldset">
          <FieldsetLegend>Group</FieldsetLegend>
        </Fieldset>
      </>,
    );
    const field = screen.getByTestId("field");
    const fieldset = screen.getByTestId("fieldset");
    expect(fieldRef.current).toBe(field);
    expect(fieldsetRef.current).toBe(fieldset);
    expect(field).toHaveClass(holdHiddenInputs, "gap-4");
    expect(field.className).not.toMatch(/(^|\s)gap-1\.5(\s|$)/);
    expect(fieldset).toHaveClass(holdHiddenInputs, "gap-6");
    expect(fieldset.className).not.toMatch(/(^|\s)gap-3(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(
      <Fieldset data-testid="fieldset">
        <FieldsetLegend data-testid="legend">Details</FieldsetLegend>
        <Field invalid data-testid="field">
          <FieldLabel data-testid="label">Name</FieldLabel>
          <Input />
          <FieldDescription data-testid="description">Shown on your profile.</FieldDescription>
          <FieldError match data-testid="error">
            Enter your name.
          </FieldError>
        </Field>
        <Field>
          <FieldItem data-testid="item">
            <FieldLabel>
              <input type="checkbox" /> Daily
            </FieldLabel>
          </FieldItem>
        </Field>
      </Fieldset>,
    );
    for (const [id, slot] of [
      ["fieldset", "fieldset"],
      ["legend", "fieldset-legend"],
      ["field", "field"],
      ["label", "field-label"],
      ["description", "field-description"],
      ["error", "field-error"],
      ["item", "field-item"],
    ] as const) {
      expect(screen.getByTestId(id), id).toHaveAttribute("data-slot", slot);
    }
  });

  it("lets a padding on a FieldItem's description win over its indent", () => {
    render(
      <Field>
        <FieldItem>
          <FieldLabel>
            <input type="checkbox" /> Daily
          </FieldLabel>
          <FieldDescription className="ps-2">At eight.</FieldDescription>
        </FieldItem>
      </Field>,
    );
    expect(screen.getByText("At eight.").className.match(/(^|\s)ps-\S+/g)).toEqual([" ps-2"]);
  });

  it("reads a FieldItem's description after a Switch that names it, together with the error", () => {
    render(
      <Field invalid>
        <FieldItem>
          <FieldLabel>
            <Switch aria-describedby="wifi-hint" /> Wi-Fi
          </FieldLabel>
          <FieldDescription id="wifi-hint">Joins known networks.</FieldDescription>
        </FieldItem>
        <FieldError>Turn it on first.</FieldError>
      </Field>,
    );
    expect(screen.getByRole("switch", { name: "Wi-Fi" })).toHaveAccessibleDescription(
      "Joins known networks. Turn it on first.",
    );
  });

  it("takes a list in a FieldDescription rendered as a div", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Field>
        <FieldLabel>Password</FieldLabel>
        <Input />
        <FieldDescription render={<div />}>
          <ul>
            <li>Eight characters</li>
          </ul>
        </FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Eight characters");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input type="email" />
          <FieldDescription>We send receipts here.</FieldDescription>
        </Field>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations (valid, invalid, disabled, fieldset)", async () => {
    const { container } = render(
      <div>
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input type="email" />
          <FieldDescription>We send receipts here.</FieldDescription>
        </Field>
        <Field invalid>
          <FieldLabel>Username</FieldLabel>
          <Input />
          <FieldError match>Use letters only.</FieldError>
        </Field>
        <Field disabled>
          <FieldLabel>Nickname</FieldLabel>
          <Input />
        </Field>
        <Fieldset>
          <FieldsetLegend>Shipping address</FieldsetLegend>
          <Input aria-label="Street" />
        </Fieldset>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
