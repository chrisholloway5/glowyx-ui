import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ChangeEvent, createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldDescription, FieldLabel } from "./field.js";
import { Label } from "./label.js";
import { Textarea } from "./textarea.js";

describe("Textarea", () => {
  it("is a multi-line text field named by its label", () => {
    render(
      <>
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" rows={4} />
      </>,
    );
    const box = screen.getByRole("textbox", { name: "Bio" });
    expect(box).toBeInstanceOf(HTMLTextAreaElement);
    expect(box).toHaveAttribute("rows", "4");
  });

  it("accepts typing, new lines included, and calls onValueChange", async () => {
    const onValueChange = vi.fn();
    render(<Textarea aria-label="Bio" onValueChange={onValueChange} />);
    await userEvent.type(screen.getByLabelText("Bio"), "Hi{Enter}there");
    expect(onValueChange).toHaveBeenLastCalledWith("Hi\nthere", expect.anything());
  });

  it("grows with its content only when autoGrow is set", () => {
    render(
      <>
        <Textarea aria-label="A" autoGrow />
        <Textarea aria-label="B" />
      </>,
    );
    expect(screen.getByLabelText("A")).toHaveAttribute("data-auto-grow");
    expect(screen.getByLabelText("A").className).toContain("field-sizing-content");
    expect(screen.getByLabelText("B")).not.toHaveAttribute("data-auto-grow");
    expect(screen.getByLabelText("B").className).not.toContain("field-sizing-content");
  });

  // Its two type checks run in npm run typecheck; Vitest itself does not check types.
  it("types its props for a textarea, not an input", async () => {
    // A handler typed for a textarea compiles, and gets the textarea.
    const onChange = vi.fn((event: ChangeEvent<HTMLTextAreaElement>) => event.target.rows);
    render(<Textarea aria-label="Bio" rows={3} onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("Bio"), "a");
    expect(onChange).toHaveReturnedWith(3);
    // @ts-expect-error accept is an input attribute; a textarea has none
    const inputOnly = <Textarea aria-label="Photo" accept="image/*" />;
    expect(inputOnly.props).toHaveProperty("accept");
  });

  it("lets a caller's render replace the textarea", () => {
    render(<Textarea aria-label="Bio" render={<input />} />);
    expect(screen.getByLabelText("Bio")).toBeInstanceOf(HTMLInputElement);
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<Textarea ref={ref} aria-label="Bio" className="border-red-500" />);
    const box = screen.getByLabelText("Bio");
    expect(ref.current).toBe(box);
    expect(box.className).toContain("border-red-500");
    expect(box.className).not.toMatch(/(^|\s)border-input(\s|$)/);
  });

  it("puts data-slot on every part", () => {
    render(<Textarea aria-label="Bio" />);
    expect(screen.getByLabelText("Bio")).toHaveAttribute("data-slot", "textarea");
  });

  it("submits its value under its name in a native form", () => {
    const { container } = render(
      <form>
        <Textarea aria-label="Bio" name="bio" defaultValue="Hello" />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("bio")).toBe("Hello");
  });

  it("is named and described inside a Field", () => {
    render(
      <Field>
        <FieldLabel>Bio</FieldLabel>
        <Textarea />
        <FieldDescription>Two or three sentences.</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Bio" })).toHaveAccessibleDescription(
      "Two or three sentences.",
    );
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Field>
          <FieldLabel>Message</FieldLabel>
          <Textarea autoGrow />
        </Field>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations (normal, disabled, invalid)", async () => {
    const { container } = render(
      <div>
        <Textarea aria-label="Normal" />
        <Textarea aria-label="Disabled" disabled />
        <Textarea aria-label="Invalid" aria-invalid="true" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
