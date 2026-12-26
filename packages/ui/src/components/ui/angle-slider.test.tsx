import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactElement, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AngleSlider,
  AngleSliderMark,
  type AngleSliderProps,
  AngleSliderValue,
} from "./angle-slider.js";
import { Field, FieldDescription, FieldError, FieldLabel, Fieldset } from "./field.js";
import { Form } from "./form.js";

const slider = () => screen.getByRole("slider");
const now = () => Number(slider().getAttribute("aria-valuenow"));
const area = () => document.querySelector("[data-slot=angle-slider-area]") as HTMLElement;

/** A pointer at an angle, 45px from the middle of a circle that is 100px across. */
function pointer(type: string, angle: number, more: PointerEventInit = {}, radius = 45) {
  const turn = (angle * Math.PI) / 180;
  const target = type === "pointerDown" ? area() : window;
  const init = {
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
    buttons: type === "pointerUp" ? 0 : 1,
    clientX: 50 + radius * Math.sin(turn),
    clientY: 50 - radius * Math.cos(turn),
    ...more,
  };
  fireEvent[type as "pointerDown"](target, init);
}
const drag = (...angles: number[]) => {
  const [first = 0, ...rest] = angles;
  pointer("pointerDown", first);
  for (const angle of rest) pointer("pointerMove", angle);
  pointer("pointerUp", angles.at(-1) ?? 0);
};

function draw(props: AngleSliderProps = {}) {
  const onValueChange = vi.fn();
  const onValueCommitted = vi.fn();
  render(
    <AngleSlider
      aria-label="Direction"
      locale="en-US"
      onValueChange={onValueChange}
      onValueCommitted={onValueCommitted}
      {...props}
    />,
  );
  return { changed: () => onValueChange.mock.calls.map(([value]) => value), onValueCommitted };
}

function Owned({ refuse = false }: { refuse?: boolean }) {
  const [value, setValue] = useState(90);
  return (
    <AngleSlider
      aria-label="Direction"
      value={value}
      onValueChange={(next) => refuse || setValue(next)}
    />
  );
}

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 100, 100),
  );
});
afterEach(() => vi.restoreAllMocks());

describe("AngleSlider with the pointer", () => {
  it("follows the angle around the middle, clockwise from the top", () => {
    const { changed } = draw();
    drag(90, 135, 181);
    expect(changed()).toEqual([90, 135, 181]);
  });

  it("goes on past the end of a circle to its start, and back", () => {
    const { changed } = draw({ defaultValue: 350 });
    drag(350, 358, 4, 355);
    expect(changed()).toEqual([358, 4, 355]);
  });

  it("stops at both ends of a circle that doesn't wrap", () => {
    draw({ wrap: false });
    drag(300, 355, 20);
    expect(now()).toBe(360);
    drag(20, 5, 340);
    expect(now()).toBe(0);
  });

  it("never jumps across the gap of a knob", () => {
    // The knob goes from 225 over the top to 135, so 180 is in the middle of its gap.
    const { changed } = draw({ variant: "knob", max: 100, defaultValue: 50 });
    drag(100, 130, 160, 200, 230, 250);
    expect(now()).toBe(100);
    expect(changed().every((value, i, all) => i === 0 || value >= all[i - 1])).toBe(true);
    drag(240, 200, 160, 130);
    expect(now()).toBe(0);
  });

  it("takes a press in the gap for the nearer end", () => {
    draw({ variant: "knob", max: 100, defaultValue: 50 });
    drag(170);
    expect(now()).toBe(100);
    drag(190);
    expect(now()).toBe(0);
  });

  it("does nothing near the middle, where the angle is wild", () => {
    const { changed } = draw({ defaultValue: 30 });
    pointer("pointerDown", 30);
    pointer("pointerMove", 200, {}, 5);
    pointer("pointerUp", 30);
    expect(changed()).toEqual([]);
  });

  it("is caught by a snap value within 5 degrees, and not while Alt is held", () => {
    const { changed } = draw({ snap: [0, 45, 90] });
    pointer("pointerDown", 41);
    pointer("pointerMove", 39);
    pointer("pointerMove", 357);
    pointer("pointerMove", 86, { altKey: true });
    pointer("pointerMove", 86);
    expect(changed()).toEqual([45, 39, 0, 86, 90]);
  });

  it("commits once for each drag, and not when nothing changed", () => {
    const { onValueCommitted } = draw();
    drag(20, 40, 60, 80);
    expect(onValueCommitted.mock.calls.map(([value, { reason }]) => [value, reason])).toEqual([
      [80, "drag"],
    ]);
    drag(80);
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
  });

  it("goes back where it was when Escape breaks off the drag", () => {
    const { onValueCommitted } = draw({ defaultValue: 10 });
    pointer("pointerDown", 50);
    pointer("pointerMove", 70);
    fireEvent.keyDown(slider(), { key: "Escape" });
    expect(now()).toBe(10);
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it("grows the other way with counter", () => {
    draw({ direction: "counter", startAngle: 90 });
    drag(0);
    expect(now()).toBe(90);
    drag(180);
    expect(now()).toBe(270);
  });

  it("keeps the focus on the slider", () => {
    draw();
    drag(90);
    expect(slider()).toBe(document.activeElement);
  });
});

describe("AngleSlider with the keys", () => {
  it("steps, pages and goes to the limits", async () => {
    const { changed, onValueCommitted } = draw({ defaultValue: 20 });
    act(() => slider().focus());
    await userEvent.keyboard("{ArrowUp}{ArrowRight}{ArrowDown}{ArrowLeft}{PageUp}{PageDown}");
    expect(changed()).toEqual([21, 22, 21, 20, 30, 20]);
    expect(onValueCommitted).toHaveBeenCalledTimes(6);
    await userEvent.keyboard("{End}{ArrowUp}{ArrowDown}{Home}");
    // 360 is the place of 0, so a circle ends one step before it.
    expect(changed().slice(6)).toEqual([359, 0, 359, 0]);
  });

  it("stops at the ends of a knob, without a decimal's noise", async () => {
    const { changed } = draw({ variant: "knob", max: 1, step: 0.1, defaultValue: 0.2 });
    act(() => slider().focus());
    await userEvent.keyboard("{ArrowUp}{End}{ArrowUp}{Home}{ArrowDown}");
    expect(changed()).toEqual([0.3, 1, 0]);
  });

  it("goes by whole steps where they don't fit into the range", async () => {
    const { changed } = draw({ step: 7 });
    expect(slider().getAttribute("aria-valuemax")).toBe("357");
    act(() => slider().focus());
    await userEvent.keyboard("{End}{ArrowUp}{ArrowDown}");
    expect(changed()).toEqual([357, 0, 357]);
    // 357 is the nearest up to there, and 0 beyond it.
    drag(356, 359, 3);
    expect(changed().slice(3)).toEqual([0]);
  });

  it("goes to the next step from a value between two", async () => {
    const { changed } = draw({ wrap: false, max: 100, step: 30, defaultValue: 40 });
    act(() => slider().focus());
    await userEvent.keyboard("{ArrowDown}{End}{ArrowDown}{ArrowUp}");
    expect(changed()).toEqual([30, 100, 90, 100]);
  });

  it("starts at the value it shows after each key that its owner refuses", async () => {
    const onValueChange = vi.fn();
    render(<AngleSlider aria-label="Direction" value={90} onValueChange={onValueChange} />);
    act(() => slider().focus());
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}{ArrowDown}");
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([91, 91, 91, 89]);
  });

  it("stands still where there is nothing to choose", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { changed } = draw({ min: 5, max: 5 });
    act(() => slider().focus());
    await userEvent.keyboard("{ArrowUp}{End}");
    expect(changed()).toEqual([]);
    expect(slider().getAttribute("aria-valuenow")).toBe("5");
    expect(document.querySelectorAll("[data-slot=angle-slider-tick]")).toHaveLength(0);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("does nothing while read-only", async () => {
    const { changed } = draw({ readOnly: true });
    act(() => slider().focus());
    await userEvent.keyboard("{ArrowUp}");
    drag(90);
    expect(changed()).toEqual([]);
    expect(slider().getAttribute("aria-readonly")).toBe("true");
  });

  it("can't be reached while a fieldset disables it", async () => {
    render(
      <Fieldset disabled>
        <AngleSlider aria-label="Direction" />
      </Fieldset>,
    );
    await userEvent.tab();
    expect(document.body).toBe(document.activeElement);
    drag(90);
    expect(now()).toBe(0);
    expect(slider().getAttribute("aria-disabled")).toBe("true");
  });
});

describe("AngleSlider aloud", () => {
  const said = () => slider().getAttribute("aria-valuetext");
  const redraw = (element: ReactElement) => render(element).unmount;

  it("says degrees, a plain number, or what format writes", () => {
    let away = redraw(<AngleSlider aria-label="A" defaultValue={45} locale="en-US" />);
    expect(said()).toBe("45 degrees");
    expect(slider().getAttribute("aria-valuemax")).toBe("359");
    away();
    away = redraw(<AngleSlider aria-label="A" variant="knob" max={100} defaultValue={45} />);
    expect(said()).toBeNull();
    expect(slider().getAttribute("aria-valuemax")).toBe("100");
    away();
    redraw(<AngleSlider aria-label="A" defaultValue={90} format={(value) => `${value / 90} N`} />);
    expect(said()).toBe("1 N");
  });

  it("takes its name, its hint and its error from the Field", async () => {
    const { container } = render(
      <Field invalid>
        <FieldLabel>Direction</FieldLabel>
        <AngleSlider />
        <FieldDescription>Of the wind.</FieldDescription>
        <FieldError>Choose one.</FieldError>
      </Field>,
    );
    expect(screen.getByRole("slider", { name: "Direction" })).toBe(slider());
    expect(slider().getAttribute("aria-invalid")).toBe("true");
    const hints = (slider().getAttribute("aria-describedby") ?? "").split(" ");
    expect(hints.map((id) => document.getElementById(id)?.textContent)).toEqual([
      "Of the wind.",
      "Choose one.",
    ]);
    await expectNoA11yViolations(container);
  });
});

describe("AngleSlider's value", () => {
  it("brings any angle into the first turn", () => {
    draw({ value: -90 });
    expect(now()).toBe(270);
  });

  it("belongs to its owner, who can refuse a change", () => {
    const { rerender } = render(<Owned />);
    drag(120);
    expect(now()).toBe(120);
    rerender(<Owned refuse />);
    drag(200);
    expect(now()).toBe(120);
  });

  it("goes to the form, and back to its default with a reset", async () => {
    let sent: unknown;
    render(
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          sent = new FormData(event.currentTarget).getAll("angle");
        }}
      >
        <Field name="angle">
          <FieldLabel>Angle</FieldLabel>
          <AngleSlider defaultValue={30}>
            <AngleSliderValue input />
          </AngleSlider>
        </Field>
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    drag(120);
    await userEvent.click(screen.getByText("Send"));
    expect(sent).toEqual(["120"]);
    await userEvent.click(screen.getByText("Reset"));
    await vi.waitFor(() => expect(now()).toBe(30));
  });
});

describe("AngleSliderValue and AngleSliderMark", () => {
  it("writes the value in the middle, or lets you", () => {
    const middle = () => document.querySelector("[data-slot=angle-slider-value]")?.textContent;
    const { rerender } = render(
      <AngleSlider aria-label="A" defaultValue={45} locale="en-US">
        <AngleSliderValue />
      </AngleSlider>,
    );
    expect(middle()).toBe("45°");
    rerender(
      <AngleSlider aria-label="A" defaultValue={45}>
        <AngleSliderValue>
          {(text, value) => `${text} ${value > 0 ? "right" : "up"}`}
        </AngleSliderValue>
      </AngleSlider>,
    );
    expect(middle()).toBe("45° right");
  });

  it("takes a typed number, under the slider's name", async () => {
    const onValueCommitted = vi.fn();
    render(
      <AngleSlider
        aria-label="Direction"
        locale="en-US"
        defaultValue={45}
        onValueCommitted={onValueCommitted}
      >
        <AngleSliderValue input />
      </AngleSlider>,
    );
    const input = screen.getByRole("textbox", { name: "Direction" }) as HTMLInputElement;
    await userEvent.clear(input);
    expect(now()).toBe(45);
    await userEvent.type(input, "270");
    expect(now()).toBe(270);
    await userEvent.tab();
    expect(onValueCommitted.mock.calls.map(([value]) => value)).toEqual([270]);
    await userEvent.clear(input);
    await userEvent.tab();
    expect(now()).toBe(270);
    expect(input.value).toBe("270");
  });

  it("puts a tick at each mark, and a word where there is one", () => {
    render(
      <AngleSlider aria-label="A" marks={[0, 90]}>
        <AngleSliderMark value={180}>S</AngleSliderMark>
      </AngleSlider>,
    );
    const ticks = [...document.querySelectorAll<HTMLElement>("[data-slot=angle-slider-mark]")];
    expect(ticks.map((tick) => tick.style.transform)).toEqual([
      "rotate(0deg)",
      "rotate(90deg)",
      "rotate(180deg)",
    ]);
    expect(screen.getByText("S")).toBeTruthy();
  });

  it("hands what a mark is given to its word, or to a tick without one", () => {
    render(
      <AngleSlider aria-label="A" marks={[]}>
        <AngleSliderMark value={0} className="text-primary" data-testid="word">
          N
        </AngleSliderMark>
        <AngleSliderMark value={90} className="bg-primary" data-testid="tick" />
      </AngleSlider>,
    );
    expect(screen.getByTestId("word").textContent).toBe("N");
    expect(screen.getByTestId("tick").dataset.slot).toBe("angle-slider-tick");
    expect(screen.getByTestId("tick").classList.contains("bg-primary")).toBe(true);
  });

  it("is drawn whole on a server", () => {
    const html = renderToString(
      <AngleSlider aria-label="A" variant="ring" defaultValue={90}>
        <AngleSliderValue />
      </AngleSlider>,
    );
    expect(html).toContain("90°");
    expect(html).toContain("angle-slider-range");
  });
});
