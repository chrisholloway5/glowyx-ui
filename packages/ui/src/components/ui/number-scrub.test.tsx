import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { NumberField } from "./number-field.js";
import { NumberFieldCompact, type NumberFieldCompactProps, NumberScrub } from "./number-scrub.js";

const input = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Width" });
const handle = () => document.querySelector("[data-slot=number-scrub]") as HTMLElement;
const press = (at = 0, pointerType = "touch") =>
  fireEvent.pointerDown(handle(), {
    button: 0,
    buttons: 1,
    pointerId: 1,
    pointerType,
    clientX: at,
  });
const move = (at: number, keys = {}) =>
  fireEvent.pointerMove(window, { buttons: 1, pointerId: 1, clientX: at, ...keys });
const release = (at = 0) => fireEvent.pointerUp(window, { pointerId: 1, clientX: at });
const drag = (to: number, keys = {}) => {
  press();
  move(to, keys);
  release(to);
};

const compact = (props: NumberFieldCompactProps = {}) =>
  render(<NumberFieldCompact label="Width" handle="W" locale="en-US" {...props} />);
const labelled = (props: object = {}) =>
  render(
    <Field>
      <FieldLabel>
        <NumberScrub>Width</NumberScrub>
      </FieldLabel>
      <NumberField locale="en-US" {...props} />
    </Field>,
  );

function Selection({ onChange }: { onChange: (value: number | null) => void }) {
  const [widths, setWidths] = useState([120, 240]);
  return (
    <NumberFieldCompact
      label="Width"
      handle="W"
      locale="en-US"
      mixed={widths[0] !== widths[1]}
      value={widths[0]}
      onValueChange={(width) => {
        onChange(width);
        if (width !== null) setWidths([width, width]);
      }}
    />
  );
}

describe("NumberScrub", () => {
  it("changes the NumberField of its label, one step for so many pixels", () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    labelled({ defaultValue: 10, max: 30, onValueChange, onValueCommitted });
    press();
    move(10);
    expect(input()).toHaveValue("15");
    move(5);
    expect(input()).toHaveValue("13");
    // Beyond the limit it waits there, and turns back at once.
    move(105);
    move(103);
    expect(input()).toHaveValue("29");
    expect(onValueCommitted).not.toHaveBeenCalled();
    release();
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(onValueCommitted.mock.calls[0]?.[0]).toBe(29);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: "scrub" });
  });

  it("takes large steps with Shift and small ones with Alt", () => {
    labelled({ defaultValue: 10, smallStep: 0.5, largeStep: 20 });
    press();
    move(4, { shiftKey: true });
    expect(input()).toHaveValue("50");
    move(8, { altKey: true });
    expect(input()).toHaveValue("51");
    release();
  });

  it("goes up for more when it is vertical", () => {
    render(
      <Field>
        <FieldLabel>
          <NumberScrub direction="vertical" pixelsPerStep={5}>
            Width
          </NumberScrub>
        </FieldLabel>
        <NumberField defaultValue={0} />
      </Field>,
    );
    fireEvent.pointerDown(handle(), { button: 0, pointerId: 1, pointerType: "touch", clientY: 50 });
    fireEvent.pointerMove(window, { pointerId: 1, clientY: 30 });
    expect(input()).toHaveValue("4");
    release();
  });

  it("puts the focus in the field and selects the number on a press without a move", async () => {
    const onValueCommitted = vi.fn();
    labelled({ defaultValue: 120, onValueCommitted });
    await userEvent.click(handle());
    expect(input()).toHaveFocus();
    expect([input().selectionStart, input().selectionEnd]).toEqual([0, 3]);
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(document.body, { key: "Escape" })],
    ["a page that scrolls instead", () => fireEvent.pointerCancel(window, { pointerId: 1 })],
  ])("brings the number back on %s", (_, stop) => {
    const onValueCommitted = vi.fn();
    labelled({ defaultValue: 10, onValueCommitted });
    press();
    move(20);
    expect(input()).toHaveValue("20");
    stop();
    expect(input()).toHaveValue("10");
    move(40);
    release();
    expect(input()).toHaveValue("10");
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it("leaves a field alone that is disabled or read-only, or whose owner says no", () => {
    const { rerender } = render(<NumberFieldCompact label="Width" handle="W" value={5} disabled />);
    drag(20);
    expect(input()).toHaveValue("5");
    rerender(<NumberFieldCompact label="Width" handle="W" value={5} readOnly />);
    drag(20);
    expect(input()).toHaveValue("5");
    rerender(
      <NumberFieldCompact
        label="Width"
        handle="W"
        defaultValue={5}
        value={5}
        onValueChange={(_, details) => details.cancel()}
      />,
    );
    drag(20);
    expect(input()).toHaveValue("5");
  });

  it("starts from what was just typed", async () => {
    labelled({ defaultValue: 10 });
    await userEvent.clear(input());
    await userEvent.type(input(), "50");
    drag(10);
    expect(input()).toHaveValue("55");
  });

  it("starts at 0, or the nearest number that is allowed, in an empty field", () => {
    labelled({ min: 0 });
    drag(-10);
    expect(input()).toHaveValue("0");
  });
});

describe("NumberFieldCompact", () => {
  it("shows a letter, has the full name and reads its unit", async () => {
    const { container } = compact({ defaultValue: 320, unit: "px" });
    expect(input()).toHaveValue("320");
    expect(input()).toHaveAccessibleDescription("px");
    expect(handle()).toHaveTextContent("W");
    expect(handle()).toHaveAttribute("title", "Width");
    expect(handle()).not.toHaveAttribute("tabindex");
    drag(8);
    expect(input()).toHaveValue("324");
    await userEvent.type(input(), "{ArrowUp}");
    expect(input()).toHaveValue("325");
    await expectNoA11yViolations(container);
  });

  it("is mixed until the first change, which begins at the value beside it", async () => {
    const onChange = vi.fn();
    const { unmount } = render(<Selection onChange={onChange} />);
    expect(input()).toHaveValue("");
    expect(input()).toHaveAttribute("placeholder", "Mixed");
    press();
    move(8);
    expect(input()).toHaveValue("124");
    release();
    expect(onChange).toHaveBeenLastCalledWith(124);
    unmount();

    render(<Selection onChange={onChange} />);
    await userEvent.type(input(), "{ArrowUp}");
    expect(input()).toHaveValue("121");
  });

  it("is mixed again after Escape in the drag", () => {
    compact({ mixed: true, defaultValue: 10 });
    press();
    move(8);
    expect(input()).toHaveValue("14");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(input()).toHaveValue("");
    expect(input()).toHaveAttribute("placeholder", "Mixed");
  });

  it.each([
    ["120/2+8", "68"],
    ["(1+2) x 3", "9"],
    ["-4 * -2", "8"],
    ["0.1+0.2", "0.3"],
    ["1,000-1", "999"],
    ["1 000 / 4", "250"],
    ["2*(3+4", "10"],
    ["8/0", "10"],
    ["50*50", "1,000"],
  ])("works out %s as %s", async (typed, shown) => {
    const onValueCommitted = vi.fn();
    compact({ expression: true, defaultValue: 10, max: 1000, onValueCommitted });
    await userEvent.clear(input());
    await userEvent.type(input(), typed);
    expect(input()).toHaveValue(typed);
    await userEvent.tab();
    expect(input()).toHaveValue(shown);
    expect(onValueCommitted).toHaveBeenCalledTimes(shown === "10" ? 0 : 1);
  });

  it("works a sum out on Enter, and takes Escape and a paste", async () => {
    const onValueChange = vi.fn();
    compact({ expression: true, defaultValue: 10, min: 0, onValueChange });
    await userEvent.type(input(), "-4{Enter}", { initialSelectionStart: 2 });
    expect(input()).toHaveValue("6");
    expect(input()).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith(6, expect.anything());
    await userEvent.type(input(), "*2{Escape}", { initialSelectionStart: 1 });
    expect(input()).toHaveValue("6");
    input().select();
    await userEvent.paste("3*3");
    await userEvent.keyboard("{Enter}");
    expect(input()).toHaveValue("9");
  });

  it("reads a sum as its language writes numbers", async () => {
    compact({ expression: true, locale: "de-DE", format: { maximumFractionDigits: 2 } });
    await userEvent.type(input(), "1,5*3");
    await userEvent.tab();
    expect(input()).toHaveValue("4,5");
  });

  it.each([
    ["px", "120px", "120"],
    ["px", "120 PX", "120"],
    ["px", "100px+20px", "120"],
    ["%", "50%", "50"],
    ["x", "2x", "2"],
    ["x", "2x3", "6"],
  ])("takes the unit %s along: %s is %s", async (unit, typed, shown) => {
    compact({ expression: true, unit, defaultValue: 10 });
    await userEvent.clear(input());
    await userEvent.type(input(), typed);
    expect(input()).toHaveValue(typed);
    await userEvent.tab();
    expect(input()).toHaveValue(shown);
  });

  it("takes a paste with its unit, also without sums", async () => {
    compact({ unit: "%", defaultValue: 10 });
    await userEvent.clear(input());
    await userEvent.paste("50%");
    await userEvent.tab();
    expect(input()).toHaveValue("50");
  });

  it("takes no sums unless asked", async () => {
    compact({ defaultValue: 1 });
    await userEvent.type(input(), "/2");
    expect(input()).toHaveValue("12");
  });

  it("belongs to a Form: name, required, reset", async () => {
    render(
      <Form aria-label="Frame">
        <Field name="width">
          <FieldLabel>Width</FieldLabel>
          <NumberFieldCompact handle="W" defaultValue={10} required locale="en-US" />
          <FieldError match="valueMissing">Enter a width.</FieldError>
        </Field>
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    const form = document.querySelector("form") as HTMLFormElement;
    drag(10);
    expect(new FormData(form).get("width")).toBe("15");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(input()).toHaveValue("10"));
    drag(10);
    expect(input()).toHaveValue("15");
    await userEvent.clear(input());
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter a width.")).toBeInTheDocument();
  });

  it("has minus and plus when asked", async () => {
    compact({ steppers: true, defaultValue: 1, decrementLabel: "Weniger" });
    await userEvent.click(screen.getByRole("button", { name: "Weniger" }));
    expect(input()).toHaveValue("0");
  });

  it("draws the number on a server", () => {
    expect(
      renderToString(<NumberFieldCompact label="Width" defaultValue={320} locale="en-US" />),
    ).toContain('value="320"');
  });
});
