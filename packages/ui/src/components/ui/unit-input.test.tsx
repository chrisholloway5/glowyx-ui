import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { unitSets } from "../../lib/unit-data.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { UnitInput, type UnitInputProps, type UnitInputValue } from "./unit-input.js";

const mass = unitSets.mass.filter(({ value }) => ["kg", "g", "lb"].includes(value));
const number = () => screen.getByRole("spinbutton");
const unit = () => screen.getByRole("combobox", { name: "Unit" });
const setup = (props?: Partial<UnitInputProps>) =>
  render(<UnitInput aria-label="Weight" locale="en-US" units={mass} {...props} />);
const inForm = (props?: Partial<UnitInputProps>, onFormSubmit?: (data: unknown) => void) =>
  render(
    <Form aria-label="Parcel" onFormSubmit={onFormSubmit}>
      <Field name="weight" validationMode="onBlur">
        <FieldLabel>Weight</FieldLabel>
        <UnitInput locale="en-US" units={mass} names={["amount", "weightUnit"]} {...props} />
        <FieldDescription>With the box.</FieldDescription>
        <FieldError />
      </Field>
      <button type="submit">Send</button>
      <button type="reset">Start again</button>
    </Form>,
  );
const data = () =>
  Object.fromEntries(new FormData(document.querySelector("form") as HTMLFormElement));
const error = () => document.querySelector("[data-slot=field-error]")?.textContent;
const choose = async (name: RegExp | string) => {
  await userEvent.click(unit());
  await userEvent.click(await screen.findByRole("option", { name }));
};

function Owner({ start, ...props }: Partial<UnitInputProps> & { start: UnitInputValue }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <UnitInput
        aria-label="Weight"
        locale="en-US"
        units={mass}
        {...props}
        value={value}
        onValueChange={setValue}
      />
      <button type="button" onClick={() => setValue({ amount: 7, unit: "lb" })}>
        Other
      </button>
      <output>{`${value.amount} ${value.unit}`}</output>
    </>
  );
}
const held = () => document.querySelector("output")?.textContent;

describe("UnitInput", () => {
  it("converts, and there and back gives the first number", async () => {
    render(<Owner start={{ amount: 5, unit: "ft" }} units={unitSets.length} />);
    await choose("meters");
    expect(held()).toBe("1.524 m");
    await choose("yards");
    expect(held()).toBe("1.67 yd");
    await choose("feet");
    expect(held()).toBe("5 ft");
    expect(number()).toHaveValue("5");
  });

  it("begins anew from what is typed or comes from outside", async () => {
    render(<Owner start={{ amount: 5, unit: "kg" }} />);
    await choose("grams");
    await userEvent.clear(number());
    await userEvent.type(number(), "4999");
    await choose("kilograms");
    expect(held()).toBe("4.999 kg");
    await userEvent.click(screen.getByRole("button", { name: "Other" }));
    expect(number()).toHaveValue("7");
    await choose("kilograms");
    expect(held()).toBe("3.175 kg");
  });

  it("keeps the number with unitChange=keep, and an empty amount keeps its unit", async () => {
    const onValueChange = vi.fn();
    setup({ defaultValue: { amount: 2, unit: "kg" }, unitChange: "keep", onValueChange });
    await choose("grams");
    expect(onValueChange.mock.calls).toEqual([
      [
        { amount: 2, unit: "g" },
        { reason: "unit-change", event: expect.any(Event) },
      ],
    ]);
    await userEvent.clear(number());
    expect(onValueChange).toHaveBeenLastCalledWith(
      { amount: null, unit: "g" },
      { reason: "input-change", event: expect.any(Event) },
    );
    await choose("pounds");
    expect(number()).toHaveValue("");
  });

  it.each([
    ["2.5 lb", "2.5 lb", "2.5"],
    ["180cm", "180 cm", "180"],
    ["6 feet", "6 ft", "6"],
    ["6 FT.", "6 ft", "6"],
    ['27"', "27 in", "27"],
    ["3 yds", "3 yd", "3"],
    ["1,234.5 mm", "1234.5 mm", "1234.5"],
    [".5km", "0.5 km", "0.5"],
    ["-3", "-3 m", "-3"],
  ])("understands %s", async (text, value, shown) => {
    render(
      <Owner start={{ amount: null, unit: "m" }} units={[...unitSets.length, ...unitSets.mass]} />,
    );
    await userEvent.type(number(), text);
    expect(number()).toHaveValue(text);
    expect(held()).toBe(value);
    await userEvent.tab();
    expect(number()).toHaveValue(shown);
    expect(held()).toBe(value);
  });

  it("reads and writes the language's numbers and units", async () => {
    render(<Owner start={{ amount: 1.5, unit: "kg" }} locale="de" units={unitSets.mass} />);
    expect(number()).toHaveValue("1,5");
    await userEvent.clear(number());
    await userEvent.type(number(), "1.250,5 Gramm");
    expect(held()).toBe("1250.5 g");
    await userEvent.tab();
    expect(number()).toHaveValue("1250,5");
    expect(number()).toHaveAccessibleDescription("Gramm");
  });

  it("reads the minus and the apostrophe that it writes itself, or a language does", async () => {
    const { unmount } = render(
      <Owner start={{ amount: -5, unit: "C" }} locale="sv" units={unitSets.temperature} />,
    );
    expect(number()).toHaveValue("\u22125");
    await userEvent.type(number(), "0");
    expect(held()).toBe("-50 C");
    unmount();
    render(<Owner start={{ amount: null, unit: "kg" }} locale="de-CH" />);
    await userEvent.type(number(), "1'000");
    expect(held()).toBe("1000 kg");
    await userEvent.type(number(), " lb");
    expect(held()).toBe("1000 lb");
  });

  it.each(["$5", "5 usd", "5'11", "5'11\"", "5 lb 3 oz", "5 %"])(
    "doesn't guess at %s",
    async (text) => {
      render(<Owner start={{ amount: null, unit: "m" }} units={unitSets.length} />);
      await userEvent.type(number(), text);
      await userEvent.tab();
      expect(held()).toMatch(/^null /);
      expect(number()).toHaveValue(text);
    },
  );

  it("takes units whose names have digits", async () => {
    render(<Owner start={{ amount: null, unit: "m2" }} units={unitSets.area} />);
    await userEvent.type(number(), "25 km2");
    expect(held()).toBe("25 km2");
    await userEvent.clear(number());
    await userEvent.type(number(), "9 ft²");
    expect(held()).toBe("9 ft2");
  });

  it("holds the amount while a text can't be read, and drops it on leaving", async () => {
    inForm({ defaultValue: { amount: 3, unit: "kg" } });
    await userEvent.type(number(), "x");
    expect(number()).toBeValid();
    await userEvent.tab();
    expect(number()).toHaveValue("3x");
    // The unit is a part of the field, so only now has it been left.
    await userEvent.tab();
    await waitFor(() => expect(error()).toBe("Enter a number, such as 5 kg."));
    expect(number()).toBeInvalid();
    await userEvent.type(number(), "{Backspace}");
    await waitFor(() => expect(number()).toBeValid());
    expect(data()).toEqual({ weight: "3", weightUnit: "kg" });
  });

  it("takes limits along to another unit, and names them there", async () => {
    inForm({ min: 1, max: 30, defaultValue: { amount: 31, unit: "kg" } });
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(error()).toBe("Enter at most 30\u00a0kg.".replace("\u00a0", " "));
    expect(number()).toHaveFocus();
    await choose("pounds");
    expect(number()).toHaveValue("68.34");
    expect(number()).toHaveAttribute("aria-valuemax", "66.14");
    await userEvent.clear(number());
    await userEvent.type(number(), "0.5");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(error()).toBe("Enter at least 2.2 lb."));
  });

  it("isn't wrong at the most, once it is converted", async () => {
    const onSubmit = vi.fn();
    inForm({ max: 30, defaultValue: { amount: 30, unit: "kg" } }, onSubmit);
    // 30 kg are 66.1387 lb, and 66.14 lb a little more than 30 kg.
    await choose("pounds");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("submits both values, with a point in every language", async () => {
    const onSubmit = vi.fn();
    inForm({ locale: "de", defaultValue: { amount: 1.5, unit: "g" } }, onSubmit);
    expect(data()).toEqual({ weight: "1.5", weightUnit: "g" });
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ weight: "1.5", weightUnit: "g" });
  });

  it("submits a unit that nobody chooses, and none without a name", () => {
    const only = [{ value: "h", intl: "hour" }];
    const { unmount } = inForm({ units: only, defaultValue: { amount: 1e-7, unit: "h" } });
    expect(data()).toEqual({ weight: "0.0000001", weightUnit: "h" });
    unmount();
    inForm({ units: only, names: undefined, disabled: true });
    expect(data()).toEqual({});
  });

  it("goes back to its default on a reset", async () => {
    inForm({ defaultValue: { amount: 2, unit: "kg" } });
    await userEvent.clear(number());
    await userEvent.type(number(), "5 lb");
    await userEvent.click(screen.getByRole("button", { name: "Start again" }));
    await waitFor(() => expect(number()).toHaveValue("2"));
    expect(data()).toEqual({ weight: "2", weightUnit: "kg" });
  });

  it("refuses an empty required amount", async () => {
    const onSubmit = vi.fn();
    inForm({ required: true }, onSubmit);
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(number()).toHaveFocus();
    expect(number()).toBeInvalid();
  });

  it("moves with the arrow keys, by the unit's own step and within the limits", async () => {
    render(
      <Owner
        start={{ amount: 0.1, unit: "kg" }}
        step={{ kg: 0.1, g: 50 }}
        min={0}
        max={1.25}
        steppers
      />,
    );
    await userEvent.click(number());
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(held()).toBe("0.3 kg");
    await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(held()).toBe("1.25 kg");
    expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
    await userEvent.keyboard("{PageDown}{ArrowDown}");
    expect(held()).toBe("0.15 kg");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(held()).toBe("0 kg");
    expect(screen.getByRole("button", { name: "Decrease" })).toBeDisabled();
    await choose("grams");
    await userEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(held()).toBe("50 g");
  });

  it("begins at the least when it is empty", async () => {
    render(<Owner start={{ amount: null, unit: "kg" }} min={5} />);
    await userEvent.type(number(), "{ArrowUp}");
    expect(held()).toBe("5 kg");
  });

  it("rounds what is typed to decimals once it is finished", async () => {
    render(<Owner start={{ amount: null, unit: "kg" }} decimals={1} />);
    await userEvent.type(number(), "2.25");
    expect(held()).toBe("2.25 kg");
    await userEvent.keyboard("{Enter}");
    expect(held()).toBe("2.3 kg");
    expect(number()).toHaveValue("2.3");
  });

  it("names both controls, and says the unit with the number", async () => {
    const { unmount, container } = inForm({ defaultValue: { amount: 1, unit: "kg" } });
    const group = screen.getByRole("group", { name: "Weight" });
    expect(within(group).getByRole("spinbutton", { name: "Weight" })).toHaveAccessibleDescription(
      "kilogram With the box.",
    );
    expect(unit()).toHaveTextContent("kilogram");
    await expectNoA11yViolations(container);
    unmount();
    setup({ units: [{ value: "h", intl: "hour" }] });
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(number()).toHaveAccessibleName("Weight");
    expect(number()).toHaveAccessibleDescription("hours");
  });

  it("says a conversion aloud", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      setup({ defaultValue: { amount: 1, unit: "kg" } });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(unit());
      await user.click(await screen.findByRole("option", { name: "grams" }));
      act(() => void vi.advanceTimersByTime(600));
      expect(document.querySelector("[data-slot=announcer]")).toHaveTextContent("1,000 grams");
    } finally {
      vi.useRealTimers();
    }
  });

  it("can be read and not changed", async () => {
    const onValueChange = vi.fn();
    setup({
      readOnly: true,
      steppers: true,
      defaultValue: { amount: 1, unit: "kg" },
      onValueChange,
    });
    await userEvent.click(number());
    await userEvent.keyboard("5{ArrowUp}");
    await choose("grams");
    expect(screen.queryByRole("button", { name: "Increase" })).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("offers a minus where there may be one", () => {
    const { unmount } = setup();
    expect(number()).toHaveAttribute("inputmode", "decimal");
    unmount();
    setup({ units: unitSets.temperature });
    expect(number()).toHaveAttribute("inputmode", "text");
  });

  it("leaves half a composed word alone", () => {
    render(<Owner start={{ amount: null, unit: "kg" }} />);
    fireEvent.compositionStart(number());
    fireEvent.input(number(), { target: { value: "５" }, isComposing: true });
    expect(held()).toBe("null kg");
    fireEvent.compositionEnd(number());
    expect(held()).toBe("5 kg");
  });

  it("shows a unit that it doesn't know, and gives its ref the input", () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <UnitInput
        ref={ref}
        aria-label="Goods"
        units={mass}
        defaultValue={{ amount: 3, unit: "crate" }}
      />,
    );
    expect(ref.current).toBe(number());
    expect(number()).toHaveAccessibleDescription("crate");
    const shown = [...document.querySelectorAll("[data-slot=unit-input-unit-short]")].filter(
      (each) => !each.classList.contains("invisible"),
    );
    expect(shown.map((each) => each.textContent)).toEqual(["crate"]);
  });

  it("renders on a server", () => {
    const html = renderToString(
      <UnitInput aria-label="Weight" units={mass} defaultValue={{ amount: 2.5, unit: "kg" }} />,
    );
    expect(html).toContain('value="2.5"');
    expect(html).toContain("kilograms");
  });
});
