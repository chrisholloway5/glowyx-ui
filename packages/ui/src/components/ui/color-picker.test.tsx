import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { FieldVariantProvider } from "../../hooks/field-variant-provider.js";
import { Button } from "./button.js";
import {
  ColorField,
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerContrast,
  ColorPickerEyeDropper,
  ColorPickerHue,
  ColorPickerInput,
  type ColorPickerProps,
  ColorPickerSwatches,
  ColorPickerTrigger,
} from "./color-picker.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const slider = (name: string) => screen.getByRole<HTMLInputElement>("slider", { name });
const code = () => screen.getByRole("textbox", { name: "Colour code" });
const press = (name: string, key: string, more = {}) => {
  fireEvent.keyDown(slider(name), { key, ...more });
  fireEvent.keyUp(slider(name), { key, ...more });
};
const spoken = (text: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((region) => region.textContent)).toContain(text),
  );

/** Every box is 200 by 100, from 0, 0. */
const layOut = () =>
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 100));
const pointer = (type: "down" | "move" | "up", target: Element, x: number, y: number) =>
  fireEvent(
    target,
    new PointerEvent(`pointer${type}`, {
      ...{ bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "mouse" },
      ...{ button: type === "move" ? -1 : 0, buttons: type === "up" ? 0 : 1 },
      ...{ clientX: x, clientY: y },
    }),
  );
const area = () => document.querySelector("[data-slot=color-picker-area]") as Element;

/** Keeps the value itself, as most pages do. */
function Owned({ value: initial, onValueChange, ...props }: ColorPickerProps) {
  const [value, setValue] = useState(initial);
  return (
    <ColorPicker
      aria-label="Accent"
      value={value}
      onValueChange={(next, details) => {
        setValue(next);
        onValueChange?.(next, details);
      }}
      {...props}
    />
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, "EyeDropper");
});

describe("ColorPicker", () => {
  it("has an area, a hue and a text, and an opacity only when asked", async () => {
    const { container, rerender } = render(
      <ColorPicker aria-label="Accent" defaultValue="#1d4ed8" />,
    );
    expect(screen.getByRole("group", { name: "Accent" })).toBeVisible();
    expect(slider("Saturation")).toHaveAttribute("aria-valuetext", "87%, dark vivid blue");
    expect(slider("Brightness")).toHaveAttribute("aria-valuetext", "85%, dark vivid blue");
    expect(slider("Hue")).toHaveAttribute("aria-valuetext", "224°, vivid blue");
    expect(code()).toHaveValue("#1d4ed8");
    expect(screen.queryByRole("slider", { name: "Opacity" })).toBeNull();
    await expectNoA11yViolations(container);
    rerender(<ColorPicker aria-label="Accent" defaultValue="#1d4ed8" alpha />);
    expect(slider("Opacity")).toHaveValue("100");
  });

  it("changes with the arrow keys, and is saved once the key is up", () => {
    const [onValueChange, onValueCommitted] = [vi.fn(), vi.fn()];
    render(
      <Owned value="#804040" onValueChange={onValueChange} onValueCommitted={onValueCommitted} />,
    );
    act(() => slider("Saturation").focus());
    press("Saturation", "ArrowRight");
    expect(slider("Saturation")).toHaveValue("51");
    press("Saturation", "ArrowRight", { shiftKey: true });
    expect(slider("Saturation")).toHaveValue("61");
    // Up is brighter, and the slider that changes is the one that is read.
    press("Saturation", "ArrowUp");
    expect(slider("Brightness")).toHaveValue("51");
    expect(slider("Brightness")).toHaveFocus();
    expect(slider("Saturation")).toHaveAttribute("tabindex", "-1");
    press("Brightness", "End");
    expect(slider("Brightness")).toHaveValue("100");

    onValueCommitted.mockClear();
    onValueChange.mockClear();
    for (let i = 0; i < 5; i += 1) fireEvent.keyDown(slider("Hue"), { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenCalledTimes(5);
    expect(onValueCommitted).not.toHaveBeenCalled();
    fireEvent.keyUp(slider("Hue"), { key: "ArrowRight" });
    expect(onValueCommitted.mock.calls).toEqual([[onValueChange.mock.lastCall?.[0]]]);
    expect(slider("Hue")).toHaveValue("5");
  });

  it("keeps the hue through black and grey, when the page has only the text", () => {
    render(<Owned value="#1d4ed8" />);
    press("Brightness", "Home");
    expect(code()).toHaveValue("#000000");
    expect(slider("Hue")).toHaveValue("224");
    press("Brightness", "End");
    press("Saturation", "Home");
    expect(code()).toHaveValue("#ffffff");
    press("Saturation", "End");
    expect(code()).toHaveValue("#0043ff");
    fireEvent.change(code(), { target: { value: "#808080" } });
    expect(slider("Hue")).toHaveValue("224");
    // Red is at both ends, and the thumb stays where it was taken.
    press("Hue", "End");
    expect(slider("Hue")).toHaveValue("360");
  });

  it("follows a drag, and saves once at its end", () => {
    layOut();
    const [onValueChange, onValueCommitted] = [vi.fn(), vi.fn()];
    render(
      <Owned value="#ff0000" onValueChange={onValueChange} onValueCommitted={onValueCommitted} />,
    );
    pointer("down", area(), 100, 0);
    expect(code()).toHaveValue("#ff8080");
    expect(slider("Saturation")).toHaveFocus();
    pointer("move", area(), 200, 50);
    pointer("move", area(), 900, 50);
    expect(code()).toHaveValue("#800000");
    expect(onValueCommitted).not.toHaveBeenCalled();
    pointer("up", area(), 900, 50);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["#ff8080", "#800000"]);
    expect(onValueCommitted.mock.calls).toEqual([["#800000"]]);
    // Without a drag, a press is enough.
    pointer("down", area(), 0, 0);
    pointer("up", area(), 0, 0);
    expect(onValueCommitted.mock.lastCall).toEqual(["#ffffff"]);
  });

  it("puts the colour back when a drag is called off", () => {
    layOut();
    const [onValueChange, onValueCommitted] = [vi.fn(), vi.fn()];
    render(
      <Owned value="#ff0000" onValueChange={onValueChange} onValueCommitted={onValueCommitted} />,
    );
    pointer("down", area(), 100, 0);
    fireEvent.keyDown(slider("Saturation"), { key: "Escape" });
    expect(onValueChange.mock.lastCall).toEqual([
      "#ff0000",
      expect.objectContaining({ reason: "cancel" }),
    ]);
    expect(code()).toHaveValue("#ff0000");
    fireEvent.blur(slider("Saturation"));
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it("reads each format, a name and a hex without its sign", async () => {
    const onValueCommitted = vi.fn();
    render(
      <ColorPicker
        aria-label="Accent"
        defaultValue="#000000"
        onValueCommitted={onValueCommitted}
      />,
    );
    for (const [typed, written] of [
      ["1d4ed8", "#1d4ed8"],
      ["#f00", "#ff0000"],
      ["rgb(0 128 0)", "#008000"],
      ["hsl(240 100% 50%)", "#0000ff"],
      ["oklch(1 0 0)", "#ffffff"],
      ["Tomato", "#ff6347"],
      // Its opacity goes, as nobody asked for one.
      ["#1d4ed880", "#1d4ed8"],
    ] as const) {
      await userEvent.clear(code());
      await userEvent.type(code(), `${typed}{Enter}`);
      expect(code()).toHaveValue(written);
      expect(onValueCommitted.mock.lastCall).toEqual([written]);
    }
    expect(onValueCommitted).toHaveBeenCalledTimes(7);
  });

  it("leaves the colour alone while a text is unfinished, and takes back a wrong one", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker aria-label="Accent" defaultValue="#1d4ed8" onValueChange={onValueChange} />,
    );
    await userEvent.clear(code());
    await userEvent.type(code(), "#15803");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.type(code(), "d");
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["#15803d"]);
    await userEvent.clear(code());
    await userEvent.type(code(), "blau");
    await userEvent.tab();
    expect(code()).toHaveValue("#15803d");
    expect(screen.getByText("“blau” is no colour. It is still #15803d.")).toBeVisible();
    await spoken("“blau” is no colour. It is still #15803d.");
    press("Hue", "ArrowRight");
    expect(document.querySelector("[data-slot=color-picker-message]")).toBeNull();
  });

  it("shows another format, and keeps writing its own", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker aria-label="Accent" defaultValue="#1d4ed8" onValueChange={onValueChange}>
        <ColorPickerInput channels />
      </ColorPicker>,
    );
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Format" }), "rgb");
    const numbers = () =>
      ["Red", "Green", "Blue"].map(
        (name) => screen.getByRole<HTMLInputElement>("textbox", { name }).value,
      );
    expect(numbers()).toEqual(["29", "78", "216"]);
    await userEvent.clear(screen.getByRole("textbox", { name: "Red" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Red" }), "999{Enter}");
    expect(numbers()).toEqual(["255", "78", "216"]);
    expect(onValueChange.mock.lastCall?.[0]).toBe("#ff4ed8");
    await userEvent.keyboard("{ArrowDown}");
    expect(numbers()).toEqual(["254", "78", "216"]);
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Format" }), "oklch");
    expect(screen.getByRole("textbox", { name: "Chroma" })).toBeVisible();
  });

  it("writes the value in the format it was asked for", () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        aria-label="Accent"
        alpha
        format="rgb"
        defaultValue="#ff000080"
        onValueChange={onValueChange}
      />,
    );
    press("Opacity", "ArrowRight");
    expect(onValueChange.mock.lastCall?.[0]).toBe("rgb(255 0 0 / 0.51)");
  });

  it("chooses a swatch, and marks the one that is the colour", async () => {
    const onValueCommitted = vi.fn();
    render(
      <ColorPicker aria-label="Accent" defaultValue="#ff0000" onValueCommitted={onValueCommitted}>
        <ColorPickerSwatches
          colors={[
            { value: "red", name: "Red" },
            { value: "#15803d", name: "Green" },
          ]}
        />
        <ColorPickerHue />
      </ColorPicker>,
    );
    expect(screen.getByRole("radio", { name: "Red" })).toBeChecked();
    await userEvent.click(screen.getByRole("radio", { name: "Green" }));
    expect(onValueCommitted.mock.calls).toEqual([["#15803d"]]);
    press("Hue", "ArrowRight");
    expect(screen.getByRole("radio", { name: "Green" })).not.toBeChecked();
  });

  it("has a dropper only where the browser has one, and can be called off", async () => {
    const { unmount } = render(<ColorPicker aria-label="Accent" defaultValue="#ff0000" />);
    expect(screen.queryByRole("button", { name: "Pick a colour from the screen" })).toBeNull();
    unmount();

    const open = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("Called off", "AbortError"))
      .mockResolvedValueOnce({ sRGBHex: "#15803d" });
    Object.assign(window, {
      EyeDropper: class {
        open = open;
      },
    });
    const onValueCommitted = vi.fn();
    render(
      <ColorPicker aria-label="Accent" defaultValue="#ff0000" onValueCommitted={onValueCommitted}>
        <ColorPickerEyeDropper />
      </ColorPicker>,
    );
    const dropper = screen.getByRole("button", { name: "Pick a colour from the screen" });
    await userEvent.click(dropper);
    expect(onValueCommitted).not.toHaveBeenCalled();
    await userEvent.click(dropper);
    expect(onValueCommitted.mock.calls).toEqual([["#15803d"]]);
  });

  it("says how well a text can be read, never better than it is", async () => {
    const { rerender } = render(
      <ColorPicker aria-label="Text" value="#777777">
        <ColorPickerContrast locale="en-US" />
      </ColorPicker>,
    );
    // 4.478, which many write as 4.5.
    expect(screen.getByText("4.47:1")).toBeVisible();
    expect(screen.getByText("For large text only")).toBeVisible();
    rerender(
      <ColorPicker aria-label="Text" value="#1d4ed8">
        <ColorPickerContrast locale="en-US" />
      </ColorPicker>,
    );
    expect(screen.getByText("Good to read (AA)")).toBeVisible();
    await spoken("Good to read (AA)");
  });

  it("opens from a trigger that is named with the colour", async () => {
    const onOpenChange = vi.fn();
    render(
      <ColorPicker aria-label="Accent" defaultValue="#1d4ed8" onOpenChange={onOpenChange}>
        <ColorPickerTrigger />
        <ColorPickerContent />
      </ColorPicker>,
    );
    expect(screen.queryByRole("group", { name: "Accent" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Accent, dark vivid blue, #1d4ed8" }));
    expect(await screen.findByRole("dialog", { name: "Accent" })).toBeVisible();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    press("Hue", "ArrowRight");
    expect(screen.getByRole("button", { name: /^Accent, .*#1d4cd8$/, hidden: true })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("is saved after each step of a screen reader on a phone, which presses no key", () => {
    const onValueCommitted = vi.fn();
    render(<Owned value="#804040" onValueCommitted={onValueCommitted} />);
    fireEvent.change(slider("Brightness"), { target: { value: "60" } });
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    fireEvent.change(slider("Hue"), { target: { value: "120" } });
    expect(onValueCommitted).toHaveBeenCalledTimes(2);
  });

  it("follows a format that changes, until somebody chooses one", async () => {
    const { rerender } = render(<ColorPicker aria-label="Accent" value="#ff0000" />);
    rerender(<ColorPicker aria-label="Accent" value="#ff0000" format="rgb" />);
    expect(code()).toHaveValue("rgb(255 0 0)");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Format" }), "hsl");
    rerender(<ColorPicker aria-label="Accent" value="#ff0000" format="hex" />);
    expect(code()).toHaveValue("hsl(0 100% 50%)");
  });

  it("steps on from the number that was just typed", async () => {
    render(
      <ColorPicker aria-label="Accent" defaultValue="#1d4ed8" format="rgb">
        <ColorPickerInput channels />
      </ColorPicker>,
    );
    const red = screen.getByRole("textbox", { name: "Red" });
    await userEvent.clear(red);
    await userEvent.type(red, "100{ArrowUp}");
    expect(red).toHaveValue("101");
  });

  it("keeps the hue when the swatch is a grey, and marks one that is see-through", async () => {
    render(
      <ColorPicker aria-label="Accent" defaultValue="#1d4ed8">
        <ColorPickerHue />
        <ColorPickerSwatches
          colors={[
            { value: "#808080", name: "Grey" },
            { value: "#15803d80", name: "Glass" },
          ]}
        />
      </ColorPicker>,
    );
    await userEvent.click(screen.getByRole("radio", { name: "Grey" }));
    expect(slider("Hue")).toHaveValue("224");
    // Without `alpha` its opacity goes, and it is still the one that was chosen.
    await userEvent.click(screen.getByRole("radio", { name: "Glass" }));
    expect(screen.getByRole("radio", { name: "Glass" })).toBeChecked();
  });

  it("doesn't judge a colour that only the page knows", () => {
    const { container } = render(
      <ColorPicker aria-label="Text" value="var(--primary)">
        <ColorPickerTrigger />
        <ColorPickerContrast />
      </ColorPicker>,
    );
    expect(container.querySelector("[data-slot=color-picker-contrast]")).toBeNull();
    expect(screen.getByRole("button", { name: "Text, var(--primary)" })).toBeVisible();
  });

  it("has a trigger in the look of the fields around it, with its code from left to right", () => {
    render(
      <FieldVariantProvider variant="soft">
        <ColorPicker aria-label="Accent" defaultValue="#ff0000">
          <ColorPickerTrigger />
        </ColorPicker>
      </FieldVariantProvider>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", "soft");
    expect(screen.getByText("#ff0000")).toHaveAttribute("dir", "ltr");
  });

  it("changes nothing when it is read-only", async () => {
    layOut();
    const onValueChange = vi.fn();
    const { container } = render(
      <ColorPicker
        aria-label="Accent"
        name="accent"
        readOnly
        defaultValue="#1d4ed8"
        onValueChange={onValueChange}
      >
        <ColorPickerArea />
        <ColorPickerHue />
        <ColorPickerInput />
        <ColorPickerSwatches colors={[{ value: "#15803d", name: "Green" }]} />
      </ColorPicker>,
    );
    press("Saturation", "ArrowRight");
    press("Hue", "ArrowRight");
    fireEvent.change(slider("Hue"), { target: { value: "10" } });
    pointer("down", area(), 10, 10);
    pointer("up", area(), 10, 10);
    await userEvent.type(code(), "red{Enter}");
    await userEvent.click(screen.getByRole("radio", { name: "Green" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(container.querySelector("input[name=accent]:enabled")).toHaveValue("#1d4ed8");
  });

  it("is whole on a server", () => {
    const html = renderToString(<ColorPicker aria-label="Accent" defaultValue="#1d4ed8" alpha />);
    expect(html).toContain("dark vivid blue");
    expect(html).toContain("#1d4ed8");
  });
});

/** A form with one colour in it. */
const FormPage = ({
  onSubmit,
  ...props
}: ColorPickerProps & { onSubmit?: (value: unknown) => void }) => (
  <Form
    aria-label="Look"
    onSubmit={(event) => {
      event.preventDefault();
      onSubmit?.((new FormData(event.currentTarget) as FormData).get("accent"));
    }}
  >
    <Field name="accent">
      <FieldLabel>Accent colour</FieldLabel>
      <ColorField {...props} />
      <FieldDescription>For buttons and links.</FieldDescription>
      <FieldError match="valueMissing">Choose a colour.</FieldError>
    </Field>
    <Button type="submit">Save</Button>
    <Button type="reset">Undo</Button>
  </Form>
);

describe("ColorField", () => {
  const input = () => screen.getByRole("textbox", { name: "Accent colour" });

  it("is the control of its Field, and sends its colour", async () => {
    const onSubmit = vi.fn();
    const { container } = render(<FormPage required onSubmit={onSubmit} />);
    expect(input()).toHaveAccessibleDescription("For buttons and links.");
    expect(input()).toBeRequired();
    expect(screen.getByRole("button", { name: "Accent colour No colour" })).toBeVisible();
    await expectNoA11yViolations(container);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText("Choose a colour.")).toBeVisible();
    expect(input()).toBeInvalid();
    await waitFor(() => expect(input()).toHaveFocus());

    // Enter takes the text and sends it with the form.
    await userEvent.keyboard("tomato{Enter}");
    expect(onSubmit).toHaveBeenLastCalledWith("#ff6347");
    // It leaves with a transition.
    await waitFor(() => expect(screen.queryByText("Choose a colour.")).toBeNull());
    await userEvent.click(screen.getByText("Accent colour"));
    expect(input()).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(input()).toHaveValue(""));
  });

  it("doesn't send a text that is no colour", async () => {
    const onSubmit = vi.fn();
    render(<FormPage defaultValue="#1d4ed8" onSubmit={onSubmit} />);
    await userEvent.clear(input());
    await userEvent.type(input(), "blau{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input()).toHaveValue("#1d4ed8");
  });

  it("says of a wrong text only that, while there is no colour", async () => {
    render(<FormPage />);
    await userEvent.type(input(), "blau");
    await userEvent.tab();
    expect(screen.getByText("“blau” is no colour.")).toBeVisible();
  });

  it("has no colour when it is emptied", async () => {
    const onValueChange = vi.fn();
    render(<FormPage defaultValue="#1d4ed8" onValueChange={onValueChange} />);
    await userEvent.clear(input());
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onValueChange).toHaveBeenCalledWith(null, expect.anything());
  });

  it("opens the picker with the swatches it was given", async () => {
    render(
      <ColorField
        aria-label="Accent"
        defaultValue="#1d4ed8"
        swatches={[{ value: "#15803d", name: "Forest" }]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Accent, dark vivid blue, #1d4ed8" }));
    await userEvent.click(await screen.findByRole("radio", { name: "Forest" }));
    expect(screen.getByRole("textbox", { name: "Accent", hidden: true })).toHaveValue("#15803d");
  });

  it("is out of use when it is disabled", () => {
    const { container } = render(<FormPage disabled defaultValue="#1d4ed8" />);
    expect(input()).toBeDisabled();
    expect(screen.getByRole("button", { name: /^Accent colour/ })).toBeDisabled();
    expect(container.querySelector("input[name=accent]:enabled")).toBeNull();
  });
});
