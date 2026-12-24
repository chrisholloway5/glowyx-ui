import { DirectionProvider } from "@base-ui/react/direction-provider";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { contrastRatio, parseColor } from "../../lib/color-math.js";
import {
  ColorSwatch,
  ColorSwatchPicker,
  type ColorSwatchPickerColor,
} from "./color-swatch-picker.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const colors: ColorSwatchPickerColor[] = [
  { value: "#1d4ed8", name: "Blue" },
  { value: "#dc2626", name: "Red" },
  { value: "#ffffff", name: "White" },
  { value: "#111111", name: "Black" },
  { value: "#facc15", name: "Yellow" },
];

const radio = (name: string) => screen.getByRole("radio", { name });
const box = (name: string) => screen.getByRole("checkbox", { name });
const face = (control: HTMLElement) =>
  control.querySelector("[data-slot=color-swatch-picker-face]") as HTMLElement;
const shownName = () =>
  document.querySelector("[data-slot=color-swatch-picker-value]")?.textContent ?? null;
const sent = (form: HTMLElement) => [...new FormData(form as HTMLFormElement).entries()];

afterEach(() => vi.restoreAllMocks());

function Controlled() {
  const [value, setValue] = useState("#1d4ed8");
  return (
    <ColorSwatchPicker
      colors={colors}
      value={value}
      onValueChange={(next, details) => {
        if (next === "#ffffff") details.cancel();
        else setValue(next);
      }}
    />
  );
}

describe("ColorSwatchPicker", () => {
  it("is a radio group whose swatches have names", async () => {
    const onValueChange = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(
      <ColorSwatchPicker
        ref={ref}
        aria-label="Label"
        className="mine"
        colors={colors}
        defaultValue="#dc2626"
        onValueChange={onValueChange}
      />,
    );
    expect(ref.current).toBe(screen.getByRole("radiogroup", { name: "Label" }));
    expect(ref.current).toHaveClass("mine");
    expect(screen.getAllByRole("radio").map((one) => one.getAttribute("aria-label"))).toEqual(
      colors.map(({ name }) => name),
    );
    expect(radio("Red")).toBeChecked();
    expect(shownName()).toBe("Red");
    await userEvent.click(radio("Blue"));
    expect(radio("Blue")).toBeChecked();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("#1d4ed8", expect.anything());
  });

  it("is controlled with a value, and a change can be called off", async () => {
    render(<Controlled />);
    await userEvent.click(radio("Red"));
    expect(radio("Red")).toBeChecked();
    await userEvent.click(radio("White"));
    expect(radio("Red")).toBeChecked();
  });

  it("starts with none chosen", () => {
    render(<ColorSwatchPicker colors={colors} />);
    for (const one of screen.getAllByRole("radio")) expect(one).not.toBeChecked();
    expect(shownName()).toBe("");
  });

  it("gives a colour without a name plain words, and warns", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<ColorSwatchPicker colors={[{ value: "#00008b" }]} />);
    expect(screen.getByRole("radio")).toHaveAccessibleName(/blue/);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("#00008b"));
    rerender(<ColorSwatchPicker colors={[{ value: "#00008b" }]} size="lg" />);
    expect(warn).toHaveBeenCalledOnce();
  });

  it("says the name of a swatch before it is chosen, with a mouse and with the keys", async () => {
    render(<ColorSwatchPicker colors={colors} defaultValue="#dc2626" />);
    fireEvent.pointerEnter(radio("Blue"), { pointerType: "mouse" });
    expect(shownName()).toBe("Blue");
    fireEvent.pointerLeave(radio("Blue"), { pointerType: "mouse" });
    expect(shownName()).toBe("Red");
    fireEvent.pointerEnter(radio("Blue"), { pointerType: "touch" });
    expect(shownName()).toBe("Red");
  });

  it("writes a name at each swatch with showName, and none below", () => {
    render(<ColorSwatchPicker colors={colors} showName />);
    expect(within(radio("Yellow")).getByText("Yellow")).toBeInTheDocument();
    expect(shownName()).toBeNull();
  });

  it("goes through all with the arrows, past one that is disabled, and round", async () => {
    const some = colors.map((one) => ({ ...one, disabled: one.name === "Red" }));
    render(<ColorSwatchPicker colors={some} defaultValue="#1d4ed8" />);
    await userEvent.tab();
    expect(radio("Blue")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("White")).toHaveFocus();
    expect(radio("White")).toBeChecked();
    await userEvent.keyboard("{ArrowUp}");
    expect(radio("Blue")).toBeChecked();
    await userEvent.keyboard("{ArrowLeft}");
    expect(radio("Yellow")).toBeChecked();
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("moves by row with columns, down and up in one column", async () => {
    render(<ColorSwatchPicker colors={colors} columns={2} defaultValue="#dc2626" />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(radio("Black")).toBeChecked();
    // The last row has one only.
    await userEvent.keyboard("{ArrowDown}");
    expect(radio("Yellow")).toBeChecked();
    await userEvent.keyboard("{ArrowDown}");
    expect(radio("Blue")).toBeChecked();
    await userEvent.keyboard("{ArrowUp}");
    expect(radio("Yellow")).toBeChecked();
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("Blue")).toBeChecked();
  });

  it("begins a new row for each group", async () => {
    render(
      <ColorSwatchPicker
        aria-label="Accent"
        columns={2}
        defaultValue="#ffffff"
        colors={[
          { label: "Neutral", colors: colors.slice(2, 5) },
          { label: "Bright", colors: colors.slice(0, 2) },
        ]}
      />,
    );
    const bright = screen.getByRole("group", { name: "Bright" });
    expect(within(bright).getAllByRole("radio")).toHaveLength(2);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(radio("Blue")).toBeChecked();
  });

  it("turns left and right round where people read from the right", async () => {
    render(
      <DirectionProvider direction="rtl">
        <div dir="rtl" style={{ direction: "rtl" }}>
          <ColorSwatchPicker colors={colors} defaultValue="#1d4ed8" />
        </div>
      </DirectionProvider>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}");
    expect(radio("Red")).toBeChecked();
  });

  it("leaves the arrows to a handler that has dealt with them", async () => {
    render(
      <ColorSwatchPicker
        colors={colors}
        defaultValue="#1d4ed8"
        onKeyDown={(event) => event.preventDefault()}
      />,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("Blue")).toHaveFocus();
  });

  it("lets an unavailable colour be chosen, and says that it is", async () => {
    const some = colors.map((one) => ({ ...one, unavailable: one.name === "Red" }));
    render(<ColorSwatchPicker colors={some} unavailableLabel="sold out" />);
    const red = radio("Red (sold out)");
    expect(face(red).querySelector("[data-slot=color-swatch-picker-line]")).toBeInTheDocument();
    await userEvent.click(red);
    expect(red).toBeChecked();
    expect(shownName()).toBe("Red (sold out)");
  });

  it("doesn't let a disabled colour be chosen", async () => {
    const some = colors.map((one) => ({ ...one, disabled: one.name === "Red" }));
    render(<ColorSwatchPicker colors={some} />);
    await userEvent.click(radio("Red"));
    expect(radio("Red")).not.toBeChecked();
    expect(radio("Red")).toHaveAttribute("aria-disabled", "true");
  });

  it("changes nothing while it is disabled or read-only", async () => {
    const onValueChange = vi.fn();
    const props = { colors, defaultValue: "#dc2626", onValueChange };
    const { rerender } = render(<ColorSwatchPicker {...props} disabled />);
    await userEvent.click(radio("Blue"));
    rerender(<ColorSwatchPicker {...props} readOnly />);
    await userEvent.click(radio("Blue"));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(radio("Red")).toBeChecked();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("has no colour as a choice with allowNone", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorSwatchPicker
        colors={colors}
        allowNone
        noneLabel="No label"
        onValueChange={onValueChange}
      />,
    );
    expect(radio("No label")).toBeChecked();
    expect(shownName()).toBe("No label");
    await userEvent.click(radio("Red"));
    await userEvent.click(radio("No label"));
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["#dc2626", null]);
    expect(radio("No label")).toBeChecked();
  });

  it("puts the tick in black or white, whichever is seen better", () => {
    for (const { value, name } of colors) {
      const { unmount } = render(<ColorSwatchPicker colors={colors} defaultValue={value} />);
      const chosen = face(radio(name as string));
      expect(chosen.querySelector("svg")).toBeInTheDocument();
      const ink = parseColor(chosen.style.getPropertyValue("--swatch-ink"));
      const ground = parseColor(value);
      if (!ink || !ground) throw new Error("no colour");
      expect(contrastRatio(ink, ground)).toBeGreaterThan(4.5);
      unmount();
    }
  });

  it("gives white a dark edge and black a light one, and a middle colour a hairline", () => {
    render(<ColorSwatchPicker colors={colors} />);
    const line = (name: string) => face(radio(name)).style.getPropertyValue("--swatch-line");
    expect(line("White")).toMatch(/^rgb\(0 0 0 \/ [45]\d%\)$/);
    expect(line("Black")).toMatch(/^rgb\(255 255 255 \/ [3-5]\d%\)$/);
    expect(line("Red")).toBe("rgb(255 255 255 / 15%)");
  });

  it("chooses several with multiple", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorSwatchPicker
        aria-label="Colours"
        multiple
        colors={colors}
        defaultValue={["#ffffff"]}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole("group", { name: "Colours" })).toBeInTheDocument();
    await userEvent.click(box("Blue"));
    expect(onValueChange).toHaveBeenLastCalledWith(["#ffffff", "#1d4ed8"], expect.anything());
    fireEvent.pointerLeave(box("Blue"));
    expect(shownName()).toBe("Blue, White");
    await userEvent.click(box("White"));
    expect(onValueChange).toHaveBeenLastCalledWith(["#1d4ed8"], expect.anything());
  });

  it("moves with the arrows in several too, and Space chooses", async () => {
    render(<ColorSwatchPicker multiple colors={colors} columns={2} />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    expect(box("White")).toHaveFocus();
    expect(box("White")).not.toBeChecked();
    await userEvent.keyboard(" ");
    expect(box("White")).toBeChecked();
    await userEvent.tab();
    expect(box("Black")).toHaveFocus();
  });

  it("submits its value, and goes back to the start on a reset", async () => {
    render(
      <form data-testid="form">
        <ColorSwatchPicker name="one" colors={colors} defaultValue="#dc2626" />
        <ColorSwatchPicker name="some" multiple colors={colors} defaultValue={["#facc15"]} />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByTestId("form");
    await userEvent.click(radio("Blue"));
    await userEvent.click(box("White"));
    expect(sent(form)).toEqual([
      ["one", "#1d4ed8"],
      ["some", "#ffffff"],
      ["some", "#facc15"],
    ]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(radio("Red")).toBeChecked());
    expect(sent(form)).toEqual([
      ["one", "#dc2626"],
      ["some", "#facc15"],
    ]);
  });

  it("holds the form back while required, one or several", () => {
    const { rerender } = render(
      <form data-testid="form">
        <ColorSwatchPicker name="c" required colors={colors} />
      </form>,
    );
    const form = screen.getByTestId("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    rerender(
      <form data-testid="form">
        <ColorSwatchPicker key="2" name="c" required multiple colors={colors} />
      </form>,
    );
    expect(form.checkValidity()).toBe(false);
    fireEvent.click(box("Red"));
    expect(form.checkValidity()).toBe(true);
    const groups = [
      { label: "Dark", colors: colors.slice(0, 2) },
      { label: "Light", colors: colors.slice(2) },
    ];
    rerender(
      <form data-testid="form">
        <ColorSwatchPicker key="3" name="c" required multiple colors={groups} />
      </form>,
    );
    // One asks for all of them, not one in each group.
    expect(form.querySelectorAll("input:invalid")).toHaveLength(1);
  });

  it("gives inputRef an input that can be chosen, one or several", () => {
    const some = colors.map((one) => ({ ...one, disabled: one.name === "Blue" }));
    for (const multiple of [false, true] as const) {
      const inputRef = createRef<HTMLInputElement>();
      const look = { colors: some, inputRef };
      const { unmount } = render(
        multiple ? <ColorSwatchPicker {...look} multiple /> : <ColorSwatchPicker {...look} />,
      );
      expect(inputRef.current).toBeInstanceOf(HTMLInputElement);
      expect(inputRef.current).toBeEnabled();
      unmount();
    }
  });

  it("takes its name and its error from a Field, and gives its value to the Form", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="color">
          <FieldLabel>Colour</FieldLabel>
          <ColorSwatchPicker required colors={colors} />
          <FieldError match="valueMissing">Choose a colour.</FieldError>
        </Field>
        <Field name="also">
          <FieldLabel>Also in</FieldLabel>
          <ColorSwatchPicker multiple colors={colors} />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    const group = screen.getByRole("radiogroup", { name: "Colour" });
    expect(screen.getByRole("group", { name: "Also in" })).toBeInTheDocument();
    expect(radio("Blue")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Choose a colour.")).toBeInTheDocument();
    expect(group).toHaveAttribute("data-invalid");
    await userEvent.click(radio("Blue"));
    await userEvent.click(box("Red"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ color: "#1d4ed8", also: ["#dc2626"] });
  });

  it("has a value of the right type", () => {
    <ColorSwatchPicker
      colors={colors}
      onValueChange={(value) => expectTypeOf(value).toEqualTypeOf<string>()}
    />;
    <ColorSwatchPicker
      allowNone
      colors={colors}
      onValueChange={(value) => expectTypeOf(value).toEqualTypeOf<string | null>()}
    />;
    <ColorSwatchPicker
      multiple
      colors={colors}
      onValueChange={(value) => expectTypeOf(value).toEqualTypeOf<string[]>()}
    />;
    // @ts-expect-error several have an array
    <ColorSwatchPicker multiple colors={colors} defaultValue="#ffffff" />;
  });
});

describe("ColorSwatch", () => {
  it("is a picture with the colour's name", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<ColorSwatch ref={ref} color="#1d4ed8" name="Royal blue" className="mine" />);
    expect(ref.current).toBe(screen.getByRole("img", { name: "Royal blue" }));
    expect(ref.current).toHaveClass("mine");
  });

  it("finds words by itself, for two tones as well", () => {
    render(
      <>
        <ColorSwatch color="#1d4ed8" />
        <ColorSwatch split={["#000000", "#ffffff"]} />
      </>,
    );
    expect(screen.getByRole("img", { name: /blue/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "black, white" })).toBeInTheDocument();
  });

  it("is silent beside a text that says it", () => {
    const { container } = render(<ColorSwatch color="#1d4ed8" name="" />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
