import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DirectionProvider } from "../../lib/direction-provider.js";
import { Field, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Slider, SliderLabel, type SliderProps, SliderValue } from "./slider.js";
import { SliderBubble, SliderInput, SliderMark, SliderMarks } from "./slider-scale.js";

const thumb = (name: string | RegExp) => screen.findByRole<HTMLInputElement>("slider", { name });
const part = (slot: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot=${slot}]`)];
const stops = [10, 100, 1_000, 10_000, 100_000];

function Budget(props: Partial<SliderProps<number>>) {
  return (
    <Slider defaultValue={200} min={50} max={500} step={10} locale="en-US" {...props}>
      <SliderLabel>Budget</SliderLabel>
      <SliderInput />
    </Slider>
  );
}

function Controlled() {
  const [value, setValue] = useState([20, 60]);
  return (
    <Slider value={value} onValueChange={setValue} thumbLabels={["Lowest", "Highest"]}>
      <SliderLabel>Age</SliderLabel>
      <SliderValue />
      <SliderInput index={0} />
      <SliderInput index={1} />
      <SliderMarks values={[0, 50, 100]} labels />
      <SliderBubble show="always" />
    </Slider>
  );
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 220, 20),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Presses the track at `x`. jsdom's box is 220px wide with a thumb of 220, so the test gives it one of 20. */
function pressAt(x: number) {
  const control = part("slider-control")[0] as HTMLElement;
  for (const one of part("slider-thumb")) {
    one.getBoundingClientRect = () => new DOMRect(0, 0, 20, 20);
  }
  fireEvent.pointerDown(control, { clientX: x, button: 0, buttons: 1, pointerId: 0 });
  fireEvent.pointerUp(document, { clientX: x, pointerId: 0 });
}

describe("SliderMarks", () => {
  const sizes = ["XS", "S", "M", "L", "XL"];

  it("says the label for the value, and the number where there is none", async () => {
    render(
      <Slider defaultValue={2} max={4} aria-label="Size">
        <SliderMarks values={[0, 1, 2, 3]} labels={sizes} />
      </Slider>,
    );
    const size = await thumb("Size");
    expect(size).toHaveAttribute("aria-valuetext", "M");
    size.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(size).toHaveAttribute("aria-valuetext", "L");
    await userEvent.keyboard("{ArrowRight}");
    expect(size).toHaveAttribute("aria-valuetext", "4");
  });

  it("leaves the words to getAriaValueText when it is there", async () => {
    render(
      <Slider
        defaultValue={2}
        max={4}
        aria-label="Size"
        getAriaValueText={(_, value) => `Size ${value} of 4`}
      >
        <SliderMarks values={[0, 1, 2]} labels={sizes} />
      </Slider>,
    );
    expect(await thumb("Size")).toHaveAttribute("aria-valuetext", "Size 2 of 4");
  });

  it("marks what lies in the range, and the value itself", () => {
    render(
      <Slider defaultValue={[25, 75]} thumbLabels={["From", "To"]}>
        <SliderMarks values={[0, 25, 50, 75, 100]} labels />
      </Slider>,
    );
    const marks = part("slider-mark");
    expect(marks.map((mark) => mark.dataset.filled)).toEqual([undefined, "", "", "", undefined]);
    expect(marks.map((mark) => mark.dataset.current)).toEqual([
      undefined,
      "",
      undefined,
      "",
      undefined,
    ]);
    expect(marks.map((mark) => mark.textContent)).toEqual(["0", "25", "50", "75", "100"]);
  });

  it("draws every step, but no more than about fifty", () => {
    const { unmount } = render(
      <Slider defaultValue={1} min={0} max={1} step={0.1} aria-label="Share">
        <SliderMarks values="steps" />
      </Slider>,
    );
    expect(part("slider-mark")).toHaveLength(11);
    unmount();
    render(
      <Slider defaultValue={1} max={1_000} aria-label="Many">
        <SliderMarks values="steps" />
      </Slider>,
    );
    expect(part("slider-mark")).toHaveLength(51);
  });

  it("stops at its marks only with snap, for keys and for a press on the track", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(
      <Slider
        defaultValue={128}
        max={1_024}
        aria-label="Storage"
        name="storage"
        onValueChange={onValueChange}
        onValueCommitted={onValueCommitted}
      >
        <SliderMarks values={[128, 256, 512, 1_024]} snap />
      </Slider>,
    );
    const storage = await thumb("Storage");
    storage.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(storage).toHaveValue("256");
    await userEvent.keyboard("{End}");
    expect(storage).toHaveValue("1024");
    await userEvent.keyboard("{Home}");
    expect(storage).toHaveValue("128");
    onValueChange.mockClear();
    onValueCommitted.mockClear();
    pressAt(110);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([512]);
    expect(onValueCommitted.mock.calls.map(([value]) => value)).toEqual([512]);
    expect(storage).toHaveValue("512");
  });

  it("keeps to its marks with snap when the thumbs have to stay apart", () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Slider
        defaultValue={[10, 40]}
        minStepsBetweenValues={5}
        thumbLabels={["From", "To"]}
        onValueChange={(value) => onValueChange(value)}
      >
        <SliderMarks values={[0, 10, 12, 25, 40]} snap />
      </Slider>,
    );
    const to = container.querySelectorAll<HTMLInputElement>("input[type=range]")[1];
    if (!to) throw new Error("no second thumb");
    act(() => to.focus());
    fireEvent.keyDown(to, { key: "ArrowLeft" });
    // 12 is too near, and 15 is no mark.
    fireEvent.keyDown(to, { key: "ArrowLeft" });
    expect(onValueChange.mock.calls).toEqual([[[10, 25]]]);
  });

  it("moves the nearest thumb when a label is pressed, and not a disabled one", async () => {
    const onValueCommitted = vi.fn();
    const slider = (disabled: boolean) => (
      <Slider
        defaultValue={[25, 75]}
        thumbLabels={["From", "To"]}
        onValueCommitted={onValueCommitted}
        disabled={disabled}
      >
        <SliderMarks>
          <SliderMark value={10}>Low</SliderMark>
          <SliderMark value={90}>High</SliderMark>
          <SliderMark value={300}>Outside</SliderMark>
        </SliderMarks>
      </Slider>
    );
    const { rerender } = render(slider(false));
    fireEvent.click(screen.getByText("High"));
    expect((await thumb("To")).value).toBe("90");
    expect((await thumb("From")).value).toBe("25");
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Outside")).toBeNull();
    rerender(slider(true));
    fireEvent.click(screen.getByText("Low"));
    expect((await thumb("From")).value).toBe("25");
  });

  it("is there on a server, each at its place", () => {
    const html = renderToString(
      <Slider defaultValue={2} max={4} aria-label="Size">
        <SliderMarks values={[0, 1, 2, 3, 4]} labels={sizes} />
        <SliderBubble show="always" />
      </Slider>,
    );
    for (const size of sizes) expect(html).toContain(`>${size}</span>`);
    expect(html).toContain("* 0.25)");
  });
});

describe("an uneven scale", () => {
  const price = (props?: Partial<SliderProps<number>>) => (
    <Slider
      defaultValue={1_000}
      min={10}
      max={100_000}
      step={10}
      scale={stops}
      aria-label="Price"
      name="price"
      {...props}
    />
  );

  it("submits and says the value, not the place", async () => {
    const { container } = render(<form>{price()}</form>);
    const slider = await thumb("Price");
    expect(slider).toHaveAttribute("aria-valuenow", "1000");
    expect(new FormData(container.querySelector("form") as HTMLFormElement).get("price")).toBe(
      "1000",
    );
    expect(part("slider-thumb")[0]?.getAttribute("style")).toContain("* 0.5)");
  });

  it("moves by round values with the keys", async () => {
    const onValueChange = vi.fn();
    render(price({ onValueChange }));
    (await thumb("Price")).focus();
    await userEvent.keyboard("{ArrowRight}{PageUp}{End}{ArrowLeft}{Home}");
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      1_500, 5_000, 100_000, 95_000, 10,
    ]);
  });

  it("gives the value under the pointer", async () => {
    const onValueCommitted = vi.fn();
    render(price({ onValueCommitted }));
    await thumb("Price");
    // 60 of 220px, less half a thumb at each end: a quarter of the way.
    pressAt(60);
    expect(onValueCommitted.mock.calls.map(([value]) => value)).toEqual([100]);
  });

  it("lets its owner say no, and keeps a controlled value", async () => {
    const onValueCommitted = vi.fn();
    render(
      price({
        onValueChange: (_, details) => details.cancel(),
        onValueCommitted,
      }),
    );
    const slider = await thumb("Price");
    slider.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(slider).toHaveValue("1000");
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it("runs from right to left with the page", async () => {
    render(<DirectionProvider direction="rtl">{price()}</DirectionProvider>);
    const slider = await thumb("Price");
    slider.focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(slider).toHaveValue("1500");
  });
});

describe("startPoint", () => {
  it("fills from there to the value, on either side", () => {
    const { rerender } = render(
      <Slider value={25} min={-50} max={50} startPoint={0} aria-label="Balance" />,
    );
    const fill = () => part("slider-range")[0]?.style;
    expect(fill()?.insetInlineStart ?? fill()?.cssText).toContain("0.5)");
    rerender(<Slider value={-25} min={-50} max={50} startPoint={0} aria-label="Balance" />);
    expect(fill()?.insetInlineStart ?? fill()?.cssText).toContain("0.25)");
  });
});

describe("SliderInput", () => {
  const input = () => screen.getByRole<HTMLInputElement>("textbox");

  it("is named after the thumb it belongs to", async () => {
    render(
      <>
        <Budget />
        <Slider defaultValue={[20, 80]} thumbLabels={["Price from", "Price to"]}>
          <SliderInput index={0} />
          <SliderInput index={1} label={(name) => `${name} in euros`} />
        </Slider>
      </>,
    );
    expect(await screen.findByRole("textbox", { name: "Budget, exact value" })).toHaveValue("200");
    expect(screen.getByRole("textbox", { name: "Price from, exact value" })).toHaveValue("20");
    expect(screen.getByRole("textbox", { name: "Price to in euros" })).toHaveValue("80");
  });

  it("waits for a complete number before the thumb follows", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(<Budget onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);
    const budget = await thumb("Budget");
    await userEvent.clear(input());
    await userEvent.type(input(), "1");
    expect(budget).toHaveValue("200");
    await userEvent.type(input(), "23");
    expect(budget).toHaveValue("120");
    expect(input()).toHaveValue("123");
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([120]);
    expect(onValueCommitted).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(input()).toHaveValue("120");
    expect(onValueCommitted.mock.calls.map(([value]) => value)).toEqual([120]);
  });

  it("takes over on Enter what might have gone on, and keeps the focus", async () => {
    render(<Budget min={0} />);
    await userEvent.clear(input());
    await userEvent.type(input(), "5{Enter}");
    expect(await thumb("Budget")).toHaveValue("10");
    expect(input()).toHaveValue("10");
    expect(input()).toHaveFocus();
  });

  it("goes back to the slider's value when it is left empty, and stays inside the limits", async () => {
    render(<Budget />);
    await userEvent.clear(input());
    await userEvent.tab();
    expect(input()).toHaveValue("200");
    await userEvent.clear(input());
    await userEvent.type(input(), "9999");
    await userEvent.tab();
    expect(input()).toHaveValue("500");
    expect(await thumb("Budget")).toHaveValue("500");
  });

  it("follows the thumb and steps with it", async () => {
    render(<Budget />);
    (await thumb("Budget")).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(input()).toHaveValue("210");
    await userEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(await thumb("Budget")).toHaveValue("220");
  });

  it("doesn't pass the other thumb", async () => {
    render(
      <Slider defaultValue={[20, 80]} thumbLabels={["From", "To"]}>
        <SliderInput index={0} />
      </Slider>,
    );
    await userEvent.clear(input());
    await userEvent.type(input(), "95");
    await userEvent.tab();
    expect(
      (await screen.findAllByRole<HTMLInputElement>("slider")).map((one) => one.value),
    ).toEqual(["80", "80"]);
  });

  it("leaves the field's name, label and value to the slider", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="budget" disabled={false}>
          <FieldLabel>Budget</FieldLabel>
          <Slider defaultValue={200} max={500} step={10}>
            <SliderInput label="Budget as a number" />
          </Slider>
        </Field>
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    expect(await thumb("Budget")).toHaveValue("200");
    await userEvent.clear(input());
    await userEvent.type(input(), "300");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({ budget: 300 });
    const form = document.querySelector("form") as HTMLFormElement;
    expect(new FormData(form).getAll("budget")).toEqual(["300"]);
    await act(async () => form.reset());
    expect(input()).toHaveValue("200");
    expect(await thumb("Budget")).toHaveValue("200");
  });

  it("is disabled with the slider's Field", () => {
    render(
      <Field disabled>
        <Budget />
      </Field>,
    );
    expect(input()).toBeDisabled();
  });
});

describe("SliderBubble", () => {
  it("says the value, or the label of its mark, and both in one for a range", () => {
    render(
      <>
        <Slider defaultValue={1} max={2} aria-label="Size">
          <SliderMarks values={[0, 1, 2]} labels={["Small", "Medium", "Large"]} />
          <SliderBubble />
        </Slider>
        <Slider defaultValue={[20, 24]} thumbLabels={["From", "To"]}>
          <SliderBubble show="always" rangeLabel={(from, to) => `${from} bis ${to}`} />
        </Slider>
        <Slider defaultValue={5} aria-label="Weight">
          <SliderBubble format={(value) => `${value} kg`} />
        </Slider>
      </>,
    );
    expect(part("slider-bubble-text").map((bubble) => bubble.textContent)).toEqual([
      "Medium",
      "20",
      "24",
      "20 bis 24",
      "5 kg",
    ]);
  });
});

it("has no axe violations", async () => {
  const { container } = render(<Controlled />);
  expect(await screen.findAllByRole("slider")).toHaveLength(2);
  await expectNoA11yViolations(container);
});

it("says which part stands outside of a Slider", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<SliderMarks values={[1]} />)).toThrow(
    /SliderMarks must stand inside a Slider/,
  );
});
