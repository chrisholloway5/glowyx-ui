import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "./input-group.js";
import { Select, SelectTrigger, SelectValue } from "./select.js";

const input = () => screen.getByRole<HTMLInputElement>("textbox");
const frame = () => document.querySelector("[data-slot=input-group]") as HTMLElement;
const button = (name: string) => screen.getByRole("button", { name });

describe("InputGroup", () => {
  it("takes the focus to the input when an addon is pressed, with the caret at the near end", async () => {
    render(
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Address" defaultValue="glowyx" />
        <InputGroupAddon align="end">
          <InputGroupText>.example</InputGroupText>
        </InputGroupAddon>
      </InputGroup>,
    );
    await userEvent.click(screen.getByText("https://"));
    expect(input()).toHaveFocus();
    expect(input().selectionStart).toBe(0);
    input().blur();
    await userEvent.click(screen.getByText(".example"));
    expect(input().selectionStart).toBe(6);
    // Somebody who is typing keeps their place.
    input().setSelectionRange(2, 2);
    await userEvent.click(screen.getByText("https://"));
    expect(input()).toHaveFocus();
    expect(input().selectionStart).toBe(2);
  });

  it("leaves a press on a button to the button", async () => {
    const onClick = vi.fn();
    render(
      <InputGroup>
        <InputGroupInput aria-label="Address" />
        <InputGroupAddon align="end">
          <InputGroupButton onClick={onClick}>Copy</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>,
    );
    await userEvent.click(button("Copy"));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(input()).not.toHaveFocus();
  });

  it("focuses an input whose caret can't be moved", () => {
    render(
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>@</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Email" type="email" />
      </InputGroup>,
    );
    fireEvent.mouseDown(screen.getByText("@"));
    expect(input()).toHaveFocus();
  });

  it("describes the input with its texts, the Field's hint and the caller's own", () => {
    const { rerender } = render(
      <Field>
        <FieldLabel>Weight</FieldLabel>
        <InputGroup>
          <InputGroupInput aria-describedby="own" />
          <InputGroupAddon align="end">
            <InputGroupText>kg</InputGroupText>
            <InputGroupText decorative>~</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
        <FieldDescription>With its box.</FieldDescription>
        <p id="own">As on the scales.</p>
      </Field>,
    );
    expect(input()).toHaveAccessibleName("Weight");
    expect(input()).toHaveAccessibleDescription("kg As on the scales. With its box.");
    expect(screen.getByText("~")).toHaveAttribute("aria-hidden", "true");
    rerender(
      <InputGroup>
        <InputGroupInput aria-label="Weight" />
      </InputGroup>,
    );
    expect(input()).not.toHaveAttribute("aria-describedby");
  });

  it("gives the label and the name of the Field to the input, and not to a select beside it", () => {
    render(
      <Field name="amount">
        <FieldLabel>Amount</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <Select name="currency" defaultValue="EUR">
              <SelectTrigger aria-label="Currency">
                <SelectValue />
              </SelectTrigger>
            </Select>
          </InputGroupAddon>
          <InputGroupInput />
        </InputGroup>
      </Field>,
    );
    expect(screen.getByLabelText("Amount")).toBe(input());
    expect(input()).toHaveAttribute("name", "amount");
    expect(document.querySelector("input[name=currency]")).toHaveValue("EUR");
  });

  it("disables its buttons and selects with the group, the input or the Field", () => {
    const parts = (own?: { disabled: boolean }) => (
      <>
        <InputGroupInput aria-label="Amount" {...own} />
        <InputGroupAddon align="end">
          <InputGroupButton keepEnabled>Copy</InputGroupButton>
          <Select>
            <SelectTrigger aria-label="Currency" />
          </Select>
        </InputGroupAddon>
      </>
    );
    const expectOff = () => {
      expect(input()).toBeDisabled();
      expect(button("Copy")).toBeDisabled();
      expect(screen.getByRole("combobox")).toBeDisabled();
      expect(frame()).toHaveAttribute("data-disabled");
    };
    const { rerender } = render(<InputGroup disabled>{parts()}</InputGroup>);
    expectOff();
    rerender(<InputGroup>{parts()}</InputGroup>);
    expect(input()).toBeEnabled();
    expect(button("Copy")).toBeEnabled();
    rerender(<InputGroup>{parts({ disabled: true })}</InputGroup>);
    expectOff();
    rerender(
      <Field disabled>
        <InputGroup>{parts()}</InputGroup>
      </Field>,
    );
    expectOff();
  });

  it("leaves a read-only group the buttons that only copy", () => {
    render(
      <InputGroup readOnly>
        <InputGroupInput aria-label="Key" defaultValue="k-1" />
        <InputGroupAddon align="end">
          <InputGroupButton>Clear</InputGroupButton>
          <InputGroupButton keepEnabled>Copy</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>,
    );
    expect(input()).toHaveAttribute("readonly");
    expect(frame()).toHaveAttribute("data-readonly");
    expect(button("Clear")).toBeDisabled();
    expect(button("Copy")).toBeEnabled();
  });

  it("shows a Field's error, and marks the input as wrong", () => {
    render(
      <Field invalid>
        <FieldLabel>Shop</FieldLabel>
        <InputGroup>
          <InputGroupInput />
        </InputGroup>
        <FieldError>That name is taken.</FieldError>
      </Field>,
    );
    expect(input()).toBeInvalid();
    expect(input()).toHaveAccessibleDescription("That name is taken.");
  });

  it("holds a textarea, which grows when it is told to", async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLTextAreaElement>();
    render(
      <InputGroup size="sm" variant="soft">
        <InputGroupTextarea ref={ref} aria-label="Message" autoGrow onValueChange={onValueChange} />
        <InputGroupAddon align="bottom">
          <InputGroupText>Markdown</InputGroupText>
        </InputGroupAddon>
      </InputGroup>,
    );
    expect(ref.current?.tagName).toBe("TEXTAREA");
    expect(ref.current).toHaveAttribute("data-auto-grow");
    await userEvent.type(input(), "H");
    expect(onValueChange).toHaveBeenCalledWith("H", expect.anything());
    expect(frame()).toHaveAttribute("data-size", "sm");
    expect(frame()).toHaveAttribute("data-variant", "soft");
  });

  it("takes render, ref and className like Input", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <InputGroup className="w-40">
        <InputGroupInput
          ref={ref}
          aria-label="Key"
          className="uppercase"
          render={<input data-own="" />}
        />
      </InputGroup>,
    );
    expect(ref.current).toBe(input());
    expect(input()).toHaveAttribute("data-own");
    expect(input()).toHaveClass("uppercase");
    expect(frame()).toHaveClass("w-40");
    expect(frame()).not.toHaveClass("w-full");
  });

  it("renders on a server, and passes axe", async () => {
    const group = (
      <InputGroup>
        <InputGroupAddon>
          <InputGroupText>€</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput aria-label="Price" />
        <InputGroupAddon align="end">
          <InputGroupButton iconOnly aria-label="Clear">
            <svg aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    );
    expect(renderToString(group)).toContain("€");
    const { container } = render(group);
    await expectNoA11yViolations(container);
  });
});
