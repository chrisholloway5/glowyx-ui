import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { NativeSelect, NativeSelectGroup, NativeSelectOption } from "./native-select.js";

const options = (
  <>
    <NativeSelectOption value="pt">Portugal</NativeSelectOption>
    <NativeSelectOption value="es">Spain</NativeSelectOption>
    <NativeSelectOption value="fr">France</NativeSelectOption>
  </>
);
const select = () => screen.getByRole<HTMLSelectElement>("combobox");
const list = () => screen.getByRole<HTMLSelectElement>("listbox");
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 5)));

function Controlled() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <NativeSelect
      aria-label="To"
      placeholder="Anywhere"
      value={value}
      onValueChange={(next) => setValue(next)}
    >
      {options}
    </NativeSelect>
  );
}

describe("NativeSelect", () => {
  it("gives the chosen value as a string", async () => {
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    render(
      <NativeSelect aria-label="Country" onValueChange={onValueChange} onChange={onChange}>
        {options}
      </NativeSelect>,
    );
    await userEvent.selectOptions(select(), "es");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("es", expect.objectContaining({ reason: "none" }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("gives the chosen values as a list with multiple, in the order of the options", async () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Trip">
        <NativeSelect
          multiple
          aria-label="Countries"
          name="to"
          defaultValue={["fr"]}
          onValueChange={onValueChange}
        >
          {options}
        </NativeSelect>
      </form>,
    );
    expect(list().size).toBe(4);
    await userEvent.selectOptions(list(), "pt");
    expect(onValueChange).toHaveBeenCalledWith(["pt", "fr"], expect.anything());
    expect(new FormData(screen.getByRole("form")).getAll("to")).toEqual(["pt", "fr"]);
    await userEvent.deselectOptions(list(), ["pt", "fr"]);
    expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
  });

  it("shows its placeholder, which is no answer for required", async () => {
    render(
      <Form aria-label="Order">
        <Field name="country">
          <FieldLabel>Country</FieldLabel>
          <NativeSelect required placeholder="Choose a country">
            {options}
          </NativeSelect>
          <FieldError>Choose where we should send it.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(select()).toHaveAccessibleName("Country");
    expect(select()).toHaveDisplayValue("Choose a country");
    expect(select()).toHaveValue("");
    await userEvent.click(screen.getByRole("button"));
    expect(select()).toBeInvalid();
    expect(select()).toHaveFocus();
    expect(select()).toHaveAccessibleDescription("Choose where we should send it.");
    await userEvent.selectOptions(select(), "pt");
    expect(select()).toBeValid();
  });

  it("chooses the first option without a placeholder, as the browser does", () => {
    render(<NativeSelect aria-label="Country">{options}</NativeSelect>);
    expect(select()).toHaveValue("pt");
  });

  it("goes back to its default when the form resets, without a word", async () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Order">
        <NativeSelect aria-label="Country" defaultValue="es" onValueChange={onValueChange}>
          {options}
        </NativeSelect>
      </form>,
    );
    await userEvent.selectOptions(select(), "fr");
    screen.getByRole<HTMLFormElement>("form").reset();
    await settle();
    expect(select()).toHaveValue("es");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("goes back to the placeholder, and keeps a controlled value, when the form resets", async () => {
    render(
      <form aria-label="Trip">
        <NativeSelect aria-label="From" placeholder="Anywhere">
          {options}
        </NativeSelect>
        <Controlled />
      </form>,
    );
    const [from, to] = screen.getAllByRole("combobox") as [HTMLElement, HTMLElement];
    expect(to).toHaveDisplayValue("Anywhere");
    await userEvent.selectOptions(from, "fr");
    await userEvent.selectOptions(to, "fr");
    screen.getByRole<HTMLFormElement>("form").reset();
    await settle();
    expect(from).toHaveDisplayValue("Anywhere");
    expect(to).toHaveValue("fr");
  });

  it("still shows a disabled option that is the value", () => {
    render(
      <NativeSelect aria-label="Plan" defaultValue="old">
        <NativeSelectOption value="new">New plan</NativeSelectOption>
        <NativeSelectOption value="old" disabled>
          Old plan
        </NativeSelectOption>
      </NativeSelect>,
    );
    expect(select()).toHaveDisplayValue("Old plan");
  });

  it("gives ref the select, className the frame, and a Field's disabled state to the control", () => {
    const ref = createRef<HTMLSelectElement>();
    render(
      <Field disabled>
        <NativeSelect ref={ref} aria-label="Country" className="w-40">
          {options}
        </NativeSelect>
      </Field>,
    );
    expect(ref.current).toBe(select());
    expect(select()).toBeDisabled();
    expect(select().parentElement).toHaveClass("w-40");
  });

  it("has its choice in the server's HTML, and passes axe", async () => {
    const grouped = (
      <NativeSelect aria-label="Time zone" defaultValue="lisbon">
        <NativeSelectGroup label="America">
          <NativeSelectOption value="lima">Lima</NativeSelectOption>
        </NativeSelectGroup>
        <NativeSelectGroup label="Europe">
          <NativeSelectOption value="lisbon">Lisbon</NativeSelectOption>
        </NativeSelectGroup>
      </NativeSelect>
    );
    expect(renderToString(grouped)).toMatch(/<option[^>]*value="lisbon"[^>]*selected=""/);
    const { container } = render(grouped);
    expect(screen.getByRole("group", { name: "Europe" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
