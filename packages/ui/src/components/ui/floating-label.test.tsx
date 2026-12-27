import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { FieldVariantProvider } from "../../hooks/field-variant-provider.js";
import { Field, FieldError } from "./field.js";
import { FloatingField, FloatingLabel } from "./floating-label.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { PasswordField } from "./password-field.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Textarea } from "./textarea.js";

const frame = () => document.querySelector("[data-slot=floating-label]") as HTMLElement;

describe("FloatingField", () => {
  it("names its control, and says the hint and the error after it", () => {
    render(
      <FloatingField name="email" label="Email" description="We never share it." error="Taken.">
        <Input type="email" />
      </FloatingField>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAccessibleDescription("We never share it. Taken.");
    expect(input).toHaveAttribute("name", "email");
    expect(input).toBeInvalid();
  });

  it.runIf(hasServerComponents)(
    "knows that an input from a server component is empty",
    async () => {
      const input = await fromServer(<Input type="email" />);
      render(<FloatingField label="Email">{input}</FloatingField>);
      // The label rests in the input as long as this shows.
      expect(screen.getByRole("textbox", { name: "Email" })).toHaveAttribute("placeholder", " ");
    },
  );

  it("is no error with an empty one, such as state that isn't filled yet", () => {
    render(
      <FloatingField label="Email" error="">
        <Input />
      </FloatingField>,
    );
    expect(screen.getByRole("textbox")).toBeValid();
    expect(document.querySelector("[data-slot=field-error]")).toBeNull();
  });

  it("shows the browser's message and a server's error, as every Field does", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Form>
        <FloatingField name="email" label="Email">
          <Input required />
        </FloatingField>
        <button type="submit">Send</button>
      </Form>,
    );
    await user.click(screen.getByRole("button"));
    expect(screen.getByRole("textbox")).toHaveFocus();
    expect(document.querySelector("[data-slot=field-error]")?.textContent).toBeTruthy();
    rerender(
      <Form errors={{ email: "This address is taken." }}>
        <FloatingField name="email" label="Email">
          <Input required />
        </FloatingField>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(screen.getByText("This address is taken.")).toBeInTheDocument();
  });

  it("disables its control", () => {
    render(
      <FloatingField label="Email" disabled>
        <Input />
      </FloatingField>,
    );
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("holds each of the controls it says it takes", () => {
    render(
      <>
        <FloatingField label="Password">
          <PasswordField />
        </FloatingField>
        <FloatingField label="Note">
          <Textarea />
        </FloatingField>
        <FloatingField label="Nights">
          <NativeSelect placeholder="Choose">
            <NativeSelectOption value="1">1 night</NativeSelectOption>
          </NativeSelect>
        </FloatingField>
        <FloatingField label="Room">
          <Select items={{ attic: "Attic" }}>
            <SelectTrigger>
              <SelectValue placeholder="Choose" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="attic">Attic</SelectItem>
            </SelectContent>
          </Select>
        </FloatingField>
      </>,
    );
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByRole("textbox", { name: "Note" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Nights" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Room" })).toBeInTheDocument();
  });

  it("hands its ref, its class and what else a Field takes to the Field", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <FloatingField ref={ref} label="Email" className="mt-8" id="email-field">
        <Input />
      </FloatingField>,
    );
    expect(ref.current).toHaveAttribute("data-slot", "floating-field");
    expect(ref.current).toHaveClass("mt-8");
    expect(ref.current).toHaveAttribute("id", "email-field");
  });
});

describe("FloatingLabel", () => {
  it("gives an input without a placeholder a space, by which CSS knows that it is empty", () => {
    const { rerender } = render(
      <FloatingField label="Email">
        <Input />
      </FloatingField>,
    );
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", " ");
    rerender(
      <FloatingField label="Email">
        <Input placeholder="you@example.com" />
      </FloatingField>,
    );
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "you@example.com");
  });

  it("keeps the ref and the handlers of its control", async () => {
    const ref = createRef<HTMLInputElement>();
    const onChange = vi.fn();
    render(
      <FloatingField label="Email">
        <Input ref={ref} onChange={onChange} />
      </FloatingField>,
    );
    await userEvent.type(screen.getByRole("textbox"), "a");
    expect(onChange).toHaveBeenCalledOnce();
    expect(ref.current).toBe(screen.getByRole("textbox"));
  });

  it("stands in a Field of your own", async () => {
    render(
      <Field name="handle" validationMode="onBlur">
        <FloatingLabel label="Handle">
          <Input required />
        </FloatingLabel>
        <FieldError match="valueMissing">Choose a handle.</FieldError>
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Handle" });
    await userEvent.type(input, "a{Backspace}");
    await userEvent.tab();
    expect(input).toHaveAccessibleDescription("Choose a handle.");
  });

  it.each(["Subject", <b key="b">Subject</b>])(
    "says a label in the line once, though the gap holds it again",
    (label) => {
      render(
        <FloatingField variant="border" label={label}>
          <Input />
        </FloatingField>,
      );
      expect(screen.getByRole("textbox", { name: "Subject" })).toBeInTheDocument();
      // The gap is a fieldset for the browser's sake, and no group for anybody else.
      expect(screen.queryByRole("group")).toBeNull();
      if (typeof label === "string") expect(screen.getAllByText("Subject")).toHaveLength(1);
    },
  );

  it("takes the soft fill from a provider around it, and its own before that", () => {
    const { rerender } = render(
      <FloatingField label="Email" fill="outline">
        <Input />
      </FloatingField>,
    );
    const outline = frame().className;
    rerender(
      <FieldVariantProvider variant="soft">
        <FloatingField label="Email">
          <Input />
        </FloatingField>
      </FieldVariantProvider>,
    );
    expect(frame().className).not.toBe(outline);
    // Without a frame nobody would see where the label belongs.
    rerender(
      <FieldVariantProvider variant="plain">
        <FloatingField label="Email">
          <Input />
        </FloatingField>
      </FieldVariantProvider>,
    );
    expect(frame().className).toBe(outline);
    rerender(
      <FieldVariantProvider variant="soft">
        <FloatingField label="Email" fill="outline">
          <Input />
        </FloatingField>
      </FieldVariantProvider>,
    );
    expect(frame().className).toBe(outline);
  });

  it("draws the same on the server, with nothing to put right afterwards", () => {
    const html = renderToString(
      <FloatingField label="Email">
        <Input defaultValue="ines@example.com" />
      </FloatingField>,
    );
    expect(html).toContain('placeholder=" "');
    expect(html).toContain("ines@example.com");
  });

  it("has no accessibility problems", async () => {
    const { container } = render(
      <>
        <FloatingField label="Email" description="We never share it.">
          <Input />
        </FloatingField>
        <FloatingField variant="border" label="Note" error="Too short.">
          <Textarea />
        </FloatingField>
      </>,
    );
    await expectNoA11yViolations(container);
  });
});
