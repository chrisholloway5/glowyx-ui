import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Label } from "./label.js";
import { NumberField, type NumberFieldProps } from "./number-field.js";

/** Its owner keeps undefined for no number. */
function Guests() {
  const [guests, setGuests] = useState<number | undefined>(2);
  return (
    <>
      <NumberField
        aria-label="Guests"
        value={guests}
        onValueChange={(next) => setGuests(next ?? undefined)}
      />
      <button type="button" onClick={() => setGuests(undefined)}>
        Clear
      </button>
    </>
  );
}

describe("NumberField", () => {
  it("steps with its buttons and the arrow keys", async () => {
    render(<NumberField aria-label="Guests" defaultValue={2} />);
    const input = screen.getByRole("textbox", { name: "Guests" });
    await userEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(input).toHaveValue("3");
    input.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(input).toHaveValue("2");
  });

  it("steps by ten with Shift and jumps to the limits with Home and End", async () => {
    render(<NumberField aria-label="Guests" defaultValue={20} min={1} max={50} />);
    const input = screen.getByRole("textbox", { name: "Guests" });
    input.focus();
    await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(input).toHaveValue("30");
    await userEvent.keyboard("{End}");
    expect(input).toHaveValue("50");
    await userEvent.keyboard("{Home}");
    expect(input).toHaveValue("1");
  });

  it("stops at min and max", () => {
    const atMin = render(<NumberField aria-label="Guests" min={1} defaultValue={1} />);
    expect(screen.getByRole("button", { name: "Decrease" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Increase" })).toBeEnabled();
    atMin.unmount();
    render(<NumberField aria-label="Guests" max={3} defaultValue={3} />);
    expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
  });

  it("formats its value with Intl options", () => {
    render(
      <NumberField
        aria-label="Price"
        locale="en-US"
        format={{ style: "currency", currency: "USD" }}
        defaultValue={5}
      />,
    );
    expect(screen.getByRole("textbox", { name: "Price" })).toHaveValue("$5.00");
  });

  it("names its buttons with decrementLabel and incrementLabel", () => {
    render(
      <NumberField
        aria-label="Guests"
        defaultValue={2}
        decrementLabel="Moins"
        incrementLabel="Plus"
      />,
    );
    expect(screen.getByRole("button", { name: "Moins" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Plus" })).toBeInTheDocument();
  });

  it("shows its placeholder on the input while empty", () => {
    render(<NumberField aria-label="Guests" placeholder="e.g. 2" />);
    expect(screen.getByRole("textbox", { name: "Guests" })).toHaveAttribute(
      "placeholder",
      "e.g. 2",
    );
  });

  it("is controlled through value and onValueChange", async () => {
    const onValueChange = vi.fn();
    render(<NumberField aria-label="Guests" value={2} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(onValueChange).toHaveBeenCalledWith(3, expect.anything());
    expect(screen.getByRole("textbox", { name: "Guests" })).toHaveValue("2");
  });

  it("is empty when its owner takes the number back, also after typing", async () => {
    render(<Guests />);
    const input = screen.getByRole("textbox", { name: "Guests" });
    await userEvent.clear(input);
    await userEvent.type(input, "7");
    expect(input).toHaveValue("7");
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(input).toHaveValue("");
  });

  it("submits its value under its name in a native form", () => {
    const { container } = render(
      <form>
        <NumberField aria-label="Guests" name="guests" defaultValue={4} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).get("guests")).toBe("4");
  });

  it("is named and described inside a Field", () => {
    render(
      <Field>
        <FieldLabel>Guests</FieldLabel>
        <NumberField defaultValue={2} />
        <FieldDescription>Up to ten.</FieldDescription>
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Guests" })).toHaveAccessibleDescription(
      "Up to ten.",
    );
  });

  it("is named by a Label whose htmlFor matches the id prop", () => {
    render(
      <>
        <Label htmlFor="guests">Guests</Label>
        <NumberField id="guests" defaultValue={2} />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Guests" })).toHaveAttribute("id", "guests");
  });

  it("is named by a Label around it", () => {
    render(
      <Label>
        Guests <NumberField defaultValue={2} />
      </Label>,
    );
    expect(screen.getByRole("textbox", { name: /^Guests/ })).toHaveValue("2");
  });

  it("sends aria-describedby to the input and every other prop to the root", () => {
    const { container } = render(
      <>
        <span id="hint">A hint</span>
        <NumberField aria-label="Guests" aria-describedby="hint" data-testid="root" />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Guests" })).toHaveAccessibleDescription("A hint");
    expect(container.querySelector("[data-slot=number-field]")).toHaveAttribute(
      "data-testid",
      "root",
    );
  });

  it("sends aria-invalid, aria-required and aria-errormessage to the input, not the root", () => {
    const { container } = render(
      <>
        <NumberField
          aria-label="Guests"
          aria-invalid
          aria-required
          aria-errormessage="guests-error"
        />
        <span id="guests-error">Enter a number of guests.</span>
      </>,
    );
    const input = screen.getByRole("textbox", { name: "Guests" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-required", "true");
    expect(input).toHaveAttribute("aria-errormessage", "guests-error");
    const root = container.querySelector("[data-slot=number-field]");
    for (const name of ["aria-invalid", "aria-required", "aria-errormessage"]) {
      expect(root, name).not.toHaveAttribute(name);
    }
  });

  it("sends the attributes that only an input can use to its input, not the root", () => {
    const { container } = render(
      <NumberField
        aria-label="Guests"
        autoComplete="on"
        inputMode="decimal"
        enterKeyHint="next"
        maxLength={3}
        tabIndex={-1}
      />,
    );
    const input = screen.getByRole("textbox", { name: "Guests" });
    const root = container.querySelector("[data-slot=number-field]");
    for (const [name, value] of [
      ["autocomplete", "on"],
      ["inputmode", "decimal"],
      ["enterkeyhint", "next"],
      ["maxlength", "3"],
      ["tabindex", "-1"],
    ] as const) {
      expect.soft(input, name).toHaveAttribute(name, value);
      expect.soft(root, name).not.toHaveAttribute(name);
    }
  });

  it("holds a paste to maxLength, as typing is", async () => {
    render(<NumberField aria-label="Guests" name="guests" locale="en-US" maxLength={4} />);
    const input = screen.getByRole("textbox", { name: "Guests" });
    const submitted = () => document.querySelector("[name=guests]");
    await userEvent.click(input);
    await userEvent.paste("1234567");
    expect(input).toHaveValue("1234");
    expect(submitted()).toHaveValue(1234);
    // What a paste replaces makes room for it.
    input.focus();
    (input as HTMLInputElement).setSelectionRange(0, 3);
    await userEvent.paste("98");
    expect(input).toHaveValue("984");
    expect(submitted()).toHaveValue(984);
  });

  it("keeps the input's own attributes when it is given none, or undefined", () => {
    render(<NumberField aria-label="Guests" autoComplete={undefined} inputMode={undefined} />);
    const input = screen.getByRole("textbox", { name: "Guests" });
    expect(input).toHaveAttribute("autocomplete", "off");
    expect(input).toHaveAttribute("inputmode", "numeric");
  });

  it("takes the focus with autoFocus, and from code through inputRef", async () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <>
        <NumberField aria-label="Guests" autoFocus />
        <NumberField aria-label="Rooms" inputRef={ref} />
      </>,
    );
    expect(screen.getByRole("textbox", { name: "Guests" })).toHaveFocus();
    act(() => ref.current?.focus());
    expect(screen.getByRole("textbox", { name: "Rooms" })).toHaveFocus();
  });

  // Its type check runs in npm run typecheck; Vitest itself does not check types.
  it("does not take children, which it would drop", () => {
    // @ts-expect-error it draws its own parts
    const withChildren = <NumberField aria-label="Guests">Guests</NumberField>;
    expect(withChildren.props).toHaveProperty("children");
  });

  it("still takes its invalid state from an invalid Field", () => {
    render(
      <Field invalid>
        <FieldLabel>Guests</FieldLabel>
        <NumberField defaultValue={3} />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Guests" })).toHaveAttribute("aria-invalid", "true");
  });

  it("merges className last and forwards ref on the root", () => {
    const ref = createRef<HTMLDivElement>();
    render(<NumberField ref={ref} aria-label="Guests" className="w-48" />);
    expect(ref.current).toHaveAttribute("data-slot", "number-field");
    expect(ref.current?.className).toContain("w-48");
    expect(ref.current?.className.endsWith("w-48")).toBe(true);
  });

  it("takes its height from size, and lets a height in className win", () => {
    const ref = createRef<HTMLDivElement>();
    const { rerender } = render(<NumberField ref={ref} aria-label="Guests" />);
    expect(defaultClasses(ref.current)).toEqual(expect.arrayContaining(["h-10"]));
    rerender(<NumberField ref={ref} aria-label="Guests" size="sm" />);
    expect(defaultClasses(ref.current)).toEqual(expect.arrayContaining(["h-8"]));
    rerender(<NumberField ref={ref} aria-label="Guests" size="lg" />);
    expect(defaultClasses(ref.current)).toContain("h-11");
    rerender(<NumberField ref={ref} aria-label="Guests" size="lg" className="h-14" />);
    expect(ref.current).toHaveClass("h-14");
    expect(ref.current).not.toHaveClass("h-11");
  });

  it("starts again from its default when its form resets, and keeps the focus", async () => {
    const { container } = render(
      <form>
        <NumberField aria-label="Guests" name="guests" defaultValue={2} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    const input = () => screen.getByRole("textbox", { name: "Guests" });
    await userEvent.clear(input());
    await userEvent.type(input(), "7");
    expect(new FormData(form).get("guests")).toBe("7");
    await act(async () => form.reset());
    expect(input()).toHaveValue("2");
    expect(new FormData(form).get("guests")).toBe("2");
    expect(input()).toHaveFocus();
  });

  it("keeps a controlled number when its form resets", async () => {
    const { container } = render(
      <form>
        <NumberField aria-label="Guests" name="guests" value={4} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await act(async () => form.reset());
    expect(screen.getByRole("textbox", { name: "Guests" })).toHaveValue("4");
    expect(new FormData(form).get("guests")).toBe("4");
  });

  it("does not take the focus back with autoFocus when its form resets", async () => {
    render(
      <form>
        <Field>
          <NumberField aria-label="Guests" defaultValue={2} autoFocus />
        </Field>
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("button", { name: "Reset" })).toHaveFocus();
  });

  it("puts data-slot on every part", () => {
    render(<NumberField aria-label="Guests" />);
    for (const slot of [
      "number-field",
      "number-field-group",
      "number-field-decrement",
      "number-field-input",
      "number-field-increment",
    ]) {
      expect(document.querySelector(`[data-slot=${slot}]`), slot).not.toBeNull();
    }
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(<NumberField aria-label="Guests" defaultValue={2} locale="en-US" />),
    ).not.toThrow();
  });

  describe("with a number that was typed before React woke the page", () => {
    async function wake(typed: string, props: NumberFieldProps, isThere: boolean) {
      const onValueChange = vi.fn();
      const page = (
        <StrictMode>
          <NumberField
            aria-label="Guests"
            locale="en-US"
            onValueChange={(value) => onValueChange(value)}
            {...props}
          />
        </StrictMode>
      );
      const root = document.createElement("div");
      root.innerHTML = renderToString(page);
      document.body.append(root);
      onTestFinished(() => root.remove());
      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Guests" });
      if (isThere) input.focus();
      input.value = typed;
      await act(async () => void hydrateRoot(root, page));
      return { input, values: () => onValueChange.mock.calls.map(([value]) => value) };
    }

    it("keeps it, and tells the app", async () => {
      const { input, values } = await wake("13", { defaultValue: 1 }, true);
      expect(input).toHaveValue("13");
      expect(values()).toEqual([13]);
      await userEvent.keyboard("4");
      expect(input).toHaveValue("134");
      expect(values()).toEqual([13, 134]);
    });

    it("reads it as the format writes it", async () => {
      const { input, values } = await wake("35%", { format: { style: "percent" } }, true);
      expect(input).toHaveValue("35%");
      expect(values()).toEqual([0.35]);
    });

    it("brings it to the limits when they have left the field", async () => {
      const { input, values } = await wake("1300", { defaultValue: 1, max: 1200 }, false);
      expect(input).toHaveValue("1,200");
      expect(values().at(-1)).toBe(1200);
    });

    it("forgets what is no number", async () => {
      const { input, values } = await wake("some", { defaultValue: 2 }, true);
      expect(input).toHaveValue("2");
      expect(values()).toEqual([]);
    });

    it("says nothing when nobody has typed", async () => {
      const { input, values } = await wake("2", { defaultValue: 2 }, false);
      expect(input).toHaveValue("2");
      expect(values()).toEqual([]);
    });
  });

  it("has no axe violations", async () => {
    const { unmount } = render(<NumberField aria-label="Guests" />);
    await expectNoA11yViolations(document.body);
    unmount();

    const filled = render(<NumberField aria-label="Guests" defaultValue={3} min={1} max={10} />);
    await expectNoA11yViolations(document.body);
    filled.unmount();

    const disabled = render(<NumberField aria-label="Guests" defaultValue={3} disabled />);
    await expectNoA11yViolations(document.body);
    disabled.unmount();

    render(
      <Field invalid>
        <FieldLabel>Guests</FieldLabel>
        <NumberField defaultValue={3} />
        <FieldError>Enter a number of guests.</FieldError>
      </Field>,
    );
    await expectNoA11yViolations(document.body);
  });
});
