import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form, type FormProps } from "./form.js";
import { Input } from "./input.js";

function Fields() {
  return (
    <>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input required />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" required />
        <FieldError match="valueMissing">Enter your email.</FieldError>
        <FieldError match="typeMismatch">Enter an email address, like you@example.com.</FieldError>
      </Field>
      <Field name="terms">
        <FieldLabel>
          <Checkbox required /> I agree to the terms
        </FieldLabel>
        <FieldError match="valueMissing">Agree to the terms to go on.</FieldError>
      </Field>
      <Button type="submit">Sign up</Button>
    </>
  );
}

/** A form whose server turns the email down. */
function SignUp() {
  const [errors, setErrors] = useState({});
  return (
    <Form
      errors={errors}
      onFormSubmit={async () => {
        await Promise.resolve();
        setErrors({ email: "This email has an account already." });
      }}
    >
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input />
        <FieldError />
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldError />
      </Field>
      <Button type="submit">Sign up</Button>
    </Form>
  );
}

const field = (name: string) => screen.getByRole("textbox", { name });
const submit = () => userEvent.click(screen.getByRole("button", { name: "Sign up" }));

describe("Form", () => {
  it("shows every failed constraint on submit, focuses the first and sends nothing", async () => {
    const onSubmit = vi.fn();
    const onFormSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit} onFormSubmit={onFormSubmit}>
        <Fields />
      </Form>,
    );
    await submit();
    expect(field("Name")).toHaveAttribute("aria-invalid", "true");
    expect(field("Name")).toHaveAccessibleDescription("Enter your name.");
    expect(field("Email")).toHaveAccessibleDescription("Enter your email.");
    expect(screen.getByRole("checkbox")).toHaveAccessibleDescription(
      "Agree to the terms to go on.",
    );
    expect(field("Name")).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onFormSubmit).not.toHaveBeenCalled();
  });

  it("gives onFormSubmit the values by field name, and checks again while the person types", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Fields />
      </Form>,
    );
    await userEvent.type(field("Name"), "Ada");
    await userEvent.type(field("Email"), "ada");
    await userEvent.click(screen.getByRole("checkbox"));
    await submit();
    expect(field("Email")).toHaveAccessibleDescription(
      "Enter an email address, like you@example.com.",
    );
    expect(field("Email")).toHaveFocus();
    await userEvent.clear(field("Email"));
    await userEvent.type(field("Email"), "ada@example.com");
    expect(field("Email")).not.toHaveAttribute("aria-invalid");
    await submit();
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({
      name: "Ada",
      email: "ada@example.com",
      terms: true,
    });
  });

  it("shows a server's errors in their fields, focuses the first, and drops one as it is edited", async () => {
    render(<SignUp />);
    await submit();
    expect(await screen.findByText("This email has an account already.")).toBeVisible();
    expect(field("Email")).toHaveFocus();
    expect(field("Email")).toHaveAttribute("aria-invalid", "true");
    expect(field("Email")).toHaveAccessibleDescription("This email has an account already.");
    expect(field("Name")).not.toHaveAttribute("aria-invalid");
    await userEvent.type(field("Email"), "x");
    expect(field("Email")).not.toHaveAttribute("aria-invalid");
    await waitFor(() =>
      expect(screen.queryByText("This email has an account already.")).toBeNull(),
    );
  });

  it("sets data-slot, merges className last, forwards ref and spreads the rest", () => {
    const ref = createRef<HTMLFormElement>();
    render(<Form ref={ref} className="gap-8" aria-label="Sign up" id="sign-up" />);
    const form = screen.getByRole("form", { name: "Sign up" });
    expect(ref.current).toBe(form);
    expect(form).toHaveAttribute("data-slot", "form");
    expect(form).toHaveAttribute("id", "sign-up");
    expect(form).toHaveClass("flex", "flex-col", "gap-8");
    expect(form).not.toHaveClass("gap-4");
  });

  it("types onFormSubmit's values as its caller says", () => {
    interface Values {
      email: string;
      guests: number | null;
    }
    render(
      <Form<Values>
        onFormSubmit={(values) => {
          expectTypeOf(values).toEqualTypeOf<Values>();
        }}
      />,
    );
    render(
      <Form
        onFormSubmit={(values: Values) => {
          expectTypeOf(values.guests).toEqualTypeOf<number | null>();
        }}
      />,
    );
    expectTypeOf<FormProps<Values>["onFormSubmit"]>()
      .extract<(...args: never[]) => void>()
      .parameter(0)
      .toEqualTypeOf<Values>();
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Form>
          <Fields />
        </Form>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations, before and after a failed submit", async () => {
    const { container } = render(
      <Form>
        <Fields />
      </Form>,
    );
    await expectNoA11yViolations(container);
    await submit();
    await expectNoA11yViolations(container);
  });
});
