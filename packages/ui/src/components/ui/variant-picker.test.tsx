import { DirectionProvider } from "@base-ui/react/direction-provider";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { ChosenOptions, ProductOption, ProductVariant } from "../../lib/variant-options.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  VariantOption,
  VariantOptionLabel,
  VariantOptionValue,
  VariantOptionValues,
  VariantPicker,
} from "./variant-picker.js";

const options: ProductOption[] = [
  { name: "Colour", values: [{ value: "Red" }, { value: "Blue" }, { value: "Green" }] },
  { name: "Size", values: [{ value: "S" }, { value: "M" }, { value: "XL" }] },
];
const make = (Colour: string, Size: string, more: Partial<ProductVariant> = {}) => ({
  id: `${Colour}-${Size}`.toLowerCase(),
  options: { Colour, Size },
  price: 49,
  left: 2,
  ...more,
});
/** Blue isn't made in XL, and red M is sold out. */
const variants = [
  make("Red", "S"),
  make("Red", "M", { available: false }),
  make("Red", "XL"),
  make("Blue", "S"),
  make("Blue", "M"),
  make("Green", "S"),
  make("Green", "M"),
  make("Green", "XL"),
];

const radio = (name: string) => screen.getByRole("radio", { name });
const group = (name: string) => screen.getByRole("radiogroup", { name });
const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);
const sent = () => [...new FormData(document.querySelector("form") as HTMLFormElement).entries()];
const checked = () =>
  screen
    .queryAllByRole("radio", { checked: true })
    .map((each) => each.getAttribute("aria-label")?.split(",")[0]);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** An owner who takes everything but green. */
function Owner() {
  const [value, setValue] = useState<ChosenOptions>({ Colour: "Red", Size: "S" });
  return (
    <VariantPicker
      options={options}
      variants={variants}
      value={value}
      onValueChange={(next, details) =>
        next.Colour === "Green" ? details.cancel() : setValue(next)
      }
    />
  );
}

describe("VariantPicker", () => {
  it("is a radio group for each option, with nothing chosen", async () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <VariantPicker ref={ref} className="mine" options={options} variants={variants} />,
    );
    expect(within(group("Colour")).getAllByRole("radio")).toHaveLength(3);
    expect(within(group("Size")).getAllByRole("radio")).toHaveLength(3);
    expect(checked()).toEqual([]);
    expect(ref.current).toHaveClass("mine");
    await expectNoA11yViolations(container);
  });

  it("gives back the choice and the variant with its own type", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <VariantPicker
        options={options}
        variants={variants}
        onValueChange={(value, details) => {
          expectTypeOf(details.variant).toEqualTypeOf<(typeof variants)[number] | undefined>();
          onValueChange(value, details.variant?.id, details.changed);
        }}
      />,
    );
    await user.click(radio("Red"));
    expect(onValueChange).toHaveBeenLastCalledWith({ Colour: "Red" }, undefined, ["Colour"]);
    await user.click(radio("XL"));
    expect(onValueChange).toHaveBeenLastCalledWith({ Colour: "Red", Size: "XL" }, "red-xl", [
      "Size",
    ]);
    expect(checked()).toEqual(["Red", "XL"]);
  });

  it("says what is sold out or not made, and lets people choose it", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <VariantPicker
        options={options}
        variants={variants}
        defaultValue={{ Colour: "Red", Size: "XL" }}
        onValueChange={(value) => onValueChange(value)}
      />,
    );
    expect(radio("Blue, not made in XL")).not.toHaveAttribute("aria-disabled", "true");
    await user.click(radio("M, sold out"));
    expect(onValueChange).toHaveBeenLastCalledWith({ Colour: "Red", Size: "M" });
    expect(radio("M, sold out")).toBeChecked();
    expect(slot("variant-option-label")).toHaveTextContent("Colour");
  });

  it("keeps the pressed value and moves the other one to what is made", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <VariantPicker
        options={options}
        variants={variants}
        defaultValue={{ Colour: "Red", Size: "XL" }}
        onValueChange={(value, { variant, changed }) => onValueChange(value, variant?.id, changed)}
      />,
    );
    await user.click(radio("Blue, not made in XL"));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith({ Colour: "Blue", Size: "S" }, "blue-s", [
      "Colour",
      "Size",
    ]);
    expect(checked()).toEqual(["Blue", "S"]);
    await user.unhover(radio("Blue"));
    expect(screen.getAllByText(/^changed from/).map((each) => each.textContent)).toEqual([
      "changed from XL",
    ]);
  });

  it("gives the size back to whoever goes on through the colours", async () => {
    const user = userEvent.setup();
    render(
      <VariantPicker
        options={options}
        variants={variants}
        defaultValue={{ Colour: "Red", Size: "XL" }}
      />,
    );
    await user.click(radio("Blue, not made in XL"));
    await user.click(radio("Green"));
    expect(checked()).toEqual(["Green", "XL"]);
    expect(slot("variant-option-before")).toBeNull();
    // A size that somebody chose since is the one to keep.
    await user.click(radio("Blue, not made in XL"));
    await user.click(radio("M"));
    await user.click(radio("Green"));
    expect(checked()).toEqual(["Green", "M"]);
  });

  it("leaves an option open that nobody has chosen", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const more = [...options, { name: "Fit", values: [{ value: "Slim" }, { value: "Wide" }] }];
    render(
      <VariantPicker
        options={more}
        variants={[
          { id: "1", options: { Colour: "Red", Size: "XL", Fit: "Slim" } },
          { id: "2", options: { Colour: "Blue", Size: "S", Fit: "Wide" } },
        ]}
        defaultValue={{ Colour: "Red", Size: "XL" }}
        onValueChange={(value) => onValueChange(value)}
      />,
    );
    await user.click(radio("Blue, not made in XL"));
    expect(onValueChange).toHaveBeenCalledWith({ Colour: "Blue", Size: "S" });
  });

  it("says the variant, its price and its stock in one message", () => {
    vi.useFakeTimers();
    render(
      <VariantPicker
        options={options}
        variants={variants}
        currency="EUR"
        locale="en-US"
        defaultValue={{ Colour: "Red", Size: "XL" }}
        stockText={({ left }) => `only ${left} left`}
      />,
    );
    const said = () => act(() => vi.advanceTimersByTime(600));
    fireEvent.click(radio("Blue, not made in XL"));
    said();
    expect(screen.getByRole("status")).toHaveTextContent(
      /^Size changed to S\. Blue, S: €49\.00, only 2 left$/,
    );
    fireEvent.click(radio("M"));
    said();
    expect(screen.getByRole("status")).toHaveTextContent(/^Blue, M: €49\.00, only 2 left$/);
  });

  it("says nothing before there is a variant, and no price without a currency", () => {
    vi.useFakeTimers();
    render(<VariantPicker options={options} variants={variants} />);
    fireEvent.click(radio("Red"));
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    fireEvent.click(radio("M, sold out"));
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent(/^Red, M: sold out$/);
  });

  it("says nothing about a press that its owner didn't take", () => {
    vi.useFakeTimers();
    render(
      <VariantPicker
        options={options}
        variants={variants}
        value={{ Colour: "Red", Size: "S" }}
        onValueChange={() => {}}
      />,
    );
    fireEvent.click(radio("Green"));
    act(() => vi.advanceTimersByTime(600));
    expect(checked()).toEqual(["Red", "S"]);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("doesn't blame the only value for a pair that was never made", () => {
    render(
      <VariantPicker
        options={[...options, { name: "Cloth", values: [{ value: "Linen" }] }]}
        variants={variants.map((each) => ({
          ...each,
          options: { ...each.options, Cloth: "Linen" },
        }))}
        defaultValue={{ Colour: "Blue", Size: "XL" }}
      />,
    );
    expect(screen.getByText("Linen")).toBeVisible();
    expect(screen.queryByText(/^Linen,/)).toBeNull();
  });

  it("writes an option with a single value as text, and counts it as chosen", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <VariantPicker
        options={[
          { name: "Cloth", values: [{ value: "linen", label: "Linen" }] },
          { name: "Size", values: [{ value: "S" }, { value: "M" }] },
        ]}
        variants={[{ id: "a", options: { Cloth: "linen", Size: "S" } }]}
        onValueChange={(value, { variant }) => onValueChange(value, variant?.id)}
      />,
    );
    expect(screen.queryByRole("radiogroup", { name: "Cloth" })).toBeNull();
    expect(screen.getByText("Linen")).toBeVisible();
    await user.click(radio("S"));
    expect(onValueChange).toHaveBeenCalledWith({ Cloth: "linen", Size: "S" }, "a");
  });

  it("folds what is too much, but never the chosen value", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 12 }, (_, i) => ({ value: `No ${i + 1}` }));
    render(
      <VariantPicker
        options={[{ name: "Colour", values: many }]}
        variants={[]}
        maxVisible={3}
        defaultValue={{ Colour: "No 9" }}
      />,
    );
    const names = () => screen.getAllByRole("radio").map((each) => each.textContent);
    expect(names()).toEqual(["No 1", "No 2", "No 3", "No 9"]);
    await user.click(radio("No 1"));
    expect(names()).toEqual(["No 1", "No 2", "No 3", "No 9"]);
    // Or a page from right to left writes "8+".
    expect(screen.getByText("+8")).toHaveAttribute("dir", "auto");
    await user.click(screen.getByRole("button", { name: "+8 more, Colour" }));
    expect(names()).toHaveLength(12);
    expect(radio("No 4")).toHaveFocus();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("follows the reading direction with the arrow keys", async () => {
    const user = userEvent.setup();
    render(
      <DirectionProvider direction="rtl">
        <VariantPicker options={options} variants={variants} defaultValue={{ Colour: "Red" }} />
      </DirectionProvider>,
    );
    await user.tab();
    expect(radio("Red")).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(radio("Blue")).toBeChecked();
    await user.tab();
    expect(group("Size")).toContainElement(document.activeElement as HTMLElement);
  });

  it("stays calm with a controlled pair that was never made", () => {
    const onValueChange = vi.fn();
    render(
      <VariantPicker
        name="variant"
        options={options}
        variants={variants}
        value={{ Colour: "Blue", Size: "XL" }}
        onValueChange={onValueChange}
      />,
      { wrapper: ({ children }) => <form>{children}</form> },
    );
    expect(checked()).toEqual(["Blue", "XL"]);
    expect(radio("Blue, not made in XL")).toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(sent()).toEqual([]);
  });

  it("leaves everything as it was when the owner cancels", async () => {
    const user = userEvent.setup();
    render(<Owner />);
    await user.click(radio("Green"));
    expect(checked()).toEqual(["Red", "S"]);
    await user.click(radio("Blue"));
    expect(checked()).toEqual(["Blue", "S"]);
  });

  it("leaves out only what can't be bought at all with unavailable='hide'", () => {
    const dead = variants.map((each) =>
      each.options.Size === "M" ? { ...each, available: false } : each,
    );
    render(
      <VariantPicker
        options={options}
        variants={dead}
        unavailable="hide"
        defaultValue={{ Colour: "Blue" }}
      />,
    );
    expect(within(group("Size")).queryByRole("radio", { name: /^M/ })).toBeNull();
    expect(radio("XL, not made in Blue")).toBeVisible();
  });

  it("picks a look by what the values have", () => {
    render(
      <VariantPicker
        options={[
          {
            name: "Colour",
            values: [
              { value: "Rust", color: "#b7410e" },
              { value: "Two", color: ["red", "blue"] },
            ],
          },
          { name: "Cloth", values: [{ value: "Dots", image: "/dots.png" }, { value: "Plain" }] },
          { name: "Size", values: [{ value: "S" }, { value: "M" }] },
        ]}
        variants={[]}
      />,
    );
    expect(radio("Rust")).toHaveAttribute("data-variant", "swatch");
    expect(radio("Dots")).toHaveAttribute("data-variant", "picture");
    expect(radio("Plain")).toHaveTextContent("Plain");
    expect(radio("S")).toHaveAttribute("data-variant", "chip");
    const picture = radio("Dots").querySelector("img") as HTMLElement;
    fireEvent.error(picture);
    expect(radio("Dots")).toHaveTextContent("Dots");
  });

  it("chooses from a list with look='select'", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <VariantPicker
        options={options}
        variants={variants}
        defaultValue={{ Colour: "Red" }}
        onValueChange={(value) => onValueChange(value)}
      >
        <VariantOption name="Size" look="select" />
      </VariantPicker>,
    );
    const list = screen.getByRole("combobox", { name: "Size" });
    expect(list).toHaveTextContent("Choose");
    await user.click(list);
    await user.click(await screen.findByRole("option", { name: "M, sold out" }));
    expect(onValueChange).toHaveBeenCalledWith({ Colour: "Red", Size: "M" });
  });

  it("sends the variant's id, asks for it, and starts again with its form", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <Form onSubmit={onSubmit}>
        <Field name="variant">
          <FieldLabel>Your shirt</FieldLabel>
          <VariantPicker
            required
            options={options}
            variants={variants}
            defaultValue={{ Colour: "Red" }}
          />
          <FieldError>Choose a size.</FieldError>
        </Field>
        <button type="submit">Add</button>
        <button type="reset">Again</button>
      </Form>,
    );
    expect(screen.getByRole("group", { name: "Your shirt" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(group("Size")).toHaveAttribute("aria-invalid", "true"));
    expect(group("Colour")).not.toHaveAttribute("aria-invalid");
    await waitFor(() => expect(radio("S")).toHaveFocus());
    await user.click(radio("XL"));
    expect(sent()).toEqual([["variant", "red-xl"]]);
    await user.click(screen.getByRole("button", { name: "Again" }));
    await waitFor(() => expect(checked()).toEqual(["Red"]));
    expect(sent()).toEqual([]);
  });

  it("is out of use when it or its Field is disabled", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <VariantPicker
        disabled
        options={options}
        variants={variants}
        onValueChange={onValueChange}
      />,
    );
    await user.click(radio("Red"));
    rerender(
      <Field disabled>
        <VariantPicker options={options} variants={variants} onValueChange={onValueChange} />
      </Field>,
    );
    await user.click(radio("Red"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("can be arranged by hand, in other words", () => {
    render(
      <VariantPicker
        options={[{ name: "size", label: "Größe", values: [{ value: "S" }, { value: "M" }] }]}
        variants={[{ id: "s", options: { size: "S" }, available: false }]}
        labels={{
          soldOut: (value) => `${value}, ausverkauft`,
          notMade: (value) => `${value}, nicht lieferbar`,
        }}
      >
        <VariantOption name="size" action={<a href="#guide">Maße</a>}>
          <VariantOptionLabel />
          <VariantOptionValues>
            <VariantOptionValue value="M" />
            <VariantOptionValue value="S" />
          </VariantOptionValues>
        </VariantOption>
        <VariantOption name="nothing" />
      </VariantPicker>,
    );
    expect(
      within(group("Größe"))
        .getAllByRole("radio")
        .map((each) => each.getAttribute("aria-label")),
    ).toEqual(["M, nicht lieferbar", "S, ausverkauft"]);
    expect(screen.getByRole("link", { name: "Maße" })).toBeVisible();
    expect(document.querySelectorAll("[data-slot=variant-option]")).toHaveLength(1);
  });
});
