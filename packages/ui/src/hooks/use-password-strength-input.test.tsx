import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { Field, FieldLabel } from "../components/ui/field.js";
import { PasswordField } from "../components/ui/password-field.js";
import { usePasswordStrengthInput } from "./use-password-strength-input.js";

/** Shows what it reads, and how often it was drawn. */
function Reader({ value }: { value?: string | undefined }) {
  const ref = useRef<HTMLDivElement>(null);
  const { password, field } = usePasswordStrengthInput(ref, value);
  return (
    <div ref={ref} data-testid="reader" data-field={field?.getAttribute("data-slot")}>
      {password}
    </div>
  );
}

function InAField({
  input = <PasswordField />,
  value,
}: {
  input?: ReactNode;
  value?: string | undefined;
}) {
  return (
    <form>
      <Field name="password">
        <FieldLabel>New password</FieldLabel>
        {input}
        <Reader value={value} />
      </Field>
      <button type="reset">Reset</button>
    </form>
  );
}

const reader = () => screen.getByTestId("reader");
const input = () => screen.getByLabelText("New password");

/** Keeps the password itself, away from the reader. */
function Kept() {
  const [value, setValue] = useState("first");
  return (
    <>
      <PasswordField value={value} onValueChange={setValue} />
      <button type="button" onClick={() => setValue("made up")}>
        Make one up
      </button>
    </>
  );
}

describe("usePasswordStrengthInput", () => {
  it("reads the input of its Field, also while the password is shown", async () => {
    render(<InAField />);
    expect(reader()).toBeEmptyDOMElement();
    expect(reader()).toHaveAttribute("data-field", "field");
    await userEvent.type(input(), "abc");
    expect(reader()).toHaveTextContent("abc");
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    await userEvent.type(input(), "d");
    expect(reader()).toHaveTextContent("abcd");
    await userEvent.clear(input());
    expect(reader()).toBeEmptyDOMElement();
  });

  it("knows what stands there from the start, and what a reset leaves", async () => {
    render(<InAField input={<PasswordField defaultValue="first" />} />);
    expect(reader()).toHaveTextContent("first");
    await userEvent.type(input(), " and more");
    expect(reader()).toHaveTextContent("first and more");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await expect.poll(() => reader().textContent).toBe("first");
  });

  it("notices a password that nobody typed", async () => {
    render(<InAField input={<Kept />} />);
    expect(reader()).toHaveTextContent("first");
    await userEvent.click(screen.getByRole("button", { name: "Make one up" }));
    await expect.poll(() => reader().textContent).toBe("made up");
  });

  it("takes yours before that of the Field, and needs none around it then", async () => {
    const { unmount } = render(<InAField value="mine" />);
    await userEvent.type(input(), "abc");
    expect(reader()).toHaveTextContent("mine");
    unmount();
    render(<Reader value="alone" />);
    expect(reader()).toHaveTextContent("alone");
    expect(reader()).not.toHaveAttribute("data-field");
  });

  it("is quiet without a Field and without a value", () => {
    render(<Reader />);
    expect(reader()).toBeEmptyDOMElement();
    act(() => {
      document.body.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(reader()).toBeEmptyDOMElement();
  });
});
