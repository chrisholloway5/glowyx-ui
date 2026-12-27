import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { QuantityStepper, type QuantityStepperProps } from "./quantity-stepper.js";

const input = () => screen.getByRole<HTMLInputElement>("textbox");
const plus = () => screen.getByRole("button", { name: /^Increase/ });
const minus = () => screen.getByRole("button", { name: /^Decrease/ });
const notice = () => document.querySelector("[data-slot=quantity-stepper-notice]")?.textContent;
const spoken = () => document.querySelector("[data-slot=announcer]")?.textContent;
const plain = (text: string) => text.replace(/\s/g, " ");

function draw(props: Omit<QuantityStepperProps, "ref"> = {}) {
  const onValueChange = vi.fn();
  render(<QuantityStepper locale="en-US" onValueChange={onValueChange} {...props} />);
  return { onValueChange, values: () => onValueChange.mock.calls.map(([value]) => value) };
}
async function type(text: string) {
  await userEvent.clear(input());
  if (text) await userEvent.type(input(), text);
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("typing", () => {
  it("changes nothing while a number is unfinished, and comes back when it is left empty", async () => {
    const { onValueChange } = draw({ defaultValue: 3 });
    await type("");
    expect(input()).toHaveValue("");
    await userEvent.tab();
    expect(input()).toHaveValue("3");
    await type("no idea");
    await userEvent.tab();
    expect(input()).toHaveValue("3");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("takes a number on leaving the field, and on Enter", async () => {
    const { onValueChange, values } = draw({ defaultValue: 3 });
    await type("12");
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(12, {
      reason: "input",
      event: expect.any(Event),
    });
    await type("4{Enter}");
    expect(values()).toEqual([12, 4]);
  });

  it("brings a number above max down to it, and says so", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { values } = draw({ defaultValue: 2, max: 6 });
    await type("9{Enter}");
    expect(values()).toEqual([6]);
    expect(notice()).toBe("Only 6 available");
    expect(input()).toHaveAccessibleDescription("Only 6 available");
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toBe("Only 6 available");
    // The line goes with the next number.
    await userEvent.click(minus());
    expect(notice()).toBeUndefined();
  });

  it("takes 0 for the least, or for taking it out when there is a bin", async () => {
    const { values } = draw({ defaultValue: 3 });
    await type("0{Enter}");
    expect(values()).toEqual([1]);
    expect(notice()).toBe("At least 1");
  });

  it("calls onRemove for a typed 0", async () => {
    const onRemove = vi.fn();
    const { onValueChange } = draw({ defaultValue: 3, onRemove });
    await type("0{Enter}");
    expect(onRemove).toHaveBeenCalledOnce();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("goes to the next box above", async () => {
    const { values } = draw({ step: 6, max: 20 });
    expect(input()).toHaveValue("6");
    await type("7{Enter}");
    await type("2{Enter}");
    await type("19{Enter}");
    expect(values()).toEqual([12, 6, 18]);
    expect(notice()).toBe("Only 20 available");
  });

  it("reads the number as its language writes it, with the unit or without", async () => {
    const { values } = draw({ step: 0.25, unit: "kilogram", locale: "de-DE", defaultValue: 1 });
    expect(plain(input().value)).toBe("1 kg");
    await userEvent.click(input());
    expect(input()).toHaveValue("1");
    await type("1,5 kg");
    await userEvent.tab();
    expect(values()).toEqual([1.5]);
    expect(plain(input().value)).toBe("1,5 kg");
  });

  it("looks for the unit once in a long text, and takes no number from it", () => {
    const { onValueChange } = draw({ unit: "kilogram", defaultValue: 1 });
    const began = performance.now();
    fireEvent.change(input(), { target: { value: `2 ${"kg ".repeat(40_000)}!` } });
    fireEvent.blur(input());
    expect(performance.now() - began).toBeLessThan(1000);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("the buttons", () => {
  it("step up and down, with their reason", async () => {
    const { onValueChange, values } = draw({ defaultValue: 2 });
    await userEvent.click(plus());
    expect(onValueChange).toHaveBeenLastCalledWith(3, {
      reason: "increment",
      event: expect.any(Event),
    });
    await userEvent.click(minus());
    await userEvent.click(minus());
    expect(onValueChange.mock.lastCall?.[1].reason).toBe("decrement");
    expect(values()).toEqual([3, 2, 1]);
  });

  it("call onRemove at the least, and not onValueChange", async () => {
    const onRemove = vi.fn();
    const { onValueChange } = draw({ defaultValue: 2, onRemove, itemName: "Linen shirt" });
    await userEvent.click(screen.getByRole("button", { name: /^Decrease/ }));
    expect(onRemove).not.toHaveBeenCalled();
    onValueChange.mockClear();
    const bin = screen.getByRole("button", { name: "Remove Linen shirt" });
    // It is the minus still, so the focus hasn't moved.
    expect(bin).toHaveFocus();
    await userEvent.click(bin);
    expect(onRemove).toHaveBeenCalledOnce();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keep the focus at the most, and say why nothing happens", async () => {
    const { onValueChange } = draw({ defaultValue: 5, max: 6 });
    await userEvent.click(plus());
    onValueChange.mockClear();
    expect(plus()).toHaveFocus();
    expect(plus()).toHaveAttribute("aria-disabled", "true");
    expect(plus()).toHaveAccessibleDescription("Only 6 available");
    expect(notice()).toBeUndefined();
    await userEvent.keyboard("{Enter}");
    expect(notice()).toBe("Only 6 available");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(plus()).toHaveFocus();
  });

  it("add up exactly", async () => {
    const { values } = draw({ step: 0.1, min: 0, defaultValue: 0, unit: "kilogram" });
    for (let i = 0; i < 4; i++) await userEvent.click(plus());
    expect(values()).toEqual([0.1, 0.2, 0.3, 0.4]);
    expect(plain(input().value)).toBe("0.4 kg");
  });

  it("repeat while held, and stop at the least without taking it out", () => {
    vi.useFakeTimers();
    const onRemove = vi.fn();
    const { values } = draw({ defaultValue: 4, onRemove });
    fireEvent.pointerDown(minus(), { button: 0 });
    act(() => vi.advanceTimersByTime(300));
    expect(values()).toEqual([]);
    // One at a time, since each step waits for the last to be drawn.
    for (let i = 0; i < 20; i++) act(() => vi.advanceTimersByTime(80));
    expect(values()).toEqual([3, 2, 1]);
    const bin = screen.getByRole("button", { name: "Remove" });
    fireEvent.pointerUp(bin);
    // The click with which the hold ends.
    fireEvent.click(bin, { detail: 1 });
    expect(onRemove).not.toHaveBeenCalled();
    fireEvent.pointerDown(bin, { button: 0 });
    fireEvent.pointerUp(bin);
    fireEvent.click(bin, { detail: 1 });
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("take a slow press for a press where holding does nothing", () => {
    vi.useFakeTimers();
    const slowly = (target: HTMLElement) => {
      fireEvent.pointerDown(target, { button: 0 });
      act(() => vi.advanceTimersByTime(700));
      fireEvent.pointerUp(target);
      fireEvent.click(target, { detail: 1 });
    };
    const { values } = draw({ collapsed: "zero" });
    slowly(screen.getByRole("button", { name: "Add" }));
    expect(values()).toEqual([1]);
    slowly(screen.getByRole("button", { name: "Remove" }));
    expect(values()).toEqual([1, 0]);
  });

  it("go to the most from a quantity that is no longer there", async () => {
    const { values } = draw({ value: 9, max: 4 });
    expect(input()).toHaveValue("9");
    await userEvent.click(minus());
    expect(values()).toEqual([4]);
  });

  it("are tab stops, also where the number can't be typed", async () => {
    draw({ editable: false, defaultValue: 2 });
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.tab();
    expect(minus()).toHaveFocus();
    await userEvent.tab();
    expect(plus()).toHaveFocus();
  });
});

it("steps with the arrow keys, by ten with Shift, and goes to the ends", async () => {
  const { values } = draw({ defaultValue: 5, max: 40 });
  await userEvent.click(input());
  await userEvent.keyboard("{ArrowUp}{ArrowDown}{Shift>}{ArrowUp}{/Shift}{End}{Home}{ArrowDown}");
  expect(values()).toEqual([6, 5, 15, 40, 1]);
  expect(notice()).toBe("At least 1");
  await type("20");
  await userEvent.keyboard("{ArrowUp}");
  expect(values().at(-1)).toBe(21);
  await type("99");
  await userEvent.keyboard("{ArrowUp}");
  expect(values().at(-1)).toBe(40);
  expect(notice()).toBe("Only 40 available");
});

it("says the new quantity once it rests", () => {
  vi.useFakeTimers();
  draw({ defaultValue: 1, itemName: "Linen shirt" });
  fireEvent.click(plus());
  fireEvent.click(plus());
  act(() => vi.advanceTimersByTime(400));
  expect(spoken()).toBe("");
  act(() => vi.advanceTimersByTime(200));
  expect(spoken()).toBe("Linen shirt: 3");
});

describe("collapsed", () => {
  it("is one Add button at 0, and hands the focus on both ways", async () => {
    const { onValueChange } = draw({ collapsed: "zero", itemName: "Dal" });
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("textbox")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Add Dal" }));
    expect(onValueChange).toHaveBeenLastCalledWith(1, expect.anything());
    expect(plus()).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Remove Dal" }));
    expect(onValueChange).toHaveBeenLastCalledWith(0, {
      reason: "remove",
      event: expect.any(Event),
    });
    expect(screen.getByRole("button", { name: "Add Dal" })).toHaveFocus();
  });

  it("adds nothing when there is nothing left, and says so", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { onValueChange } = draw({ collapsed: "zero", max: 0 });
    const add = screen.getByRole("button", { name: "Add" });
    expect(add).toHaveAttribute("aria-disabled", "true");
    expect(add).toHaveAccessibleDescription("Only 0 available");
    await userEvent.click(add);
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(600));
    expect(spoken()).toBe("Only 0 available");
  });

  it("leaves the focus where it went when a typed 0 closes it", async () => {
    render(
      <>
        <QuantityStepper collapsed="zero" defaultValue={2} locale="en-US" />
        <button type="button">Next</button>
      </>,
    );
    await type("0");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("button", { name: "Add" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
  });
});

describe("in a form", () => {
  it("submits its value under its name, and goes back on a reset", async () => {
    render(
      <form aria-label="Order">
        <QuantityStepper name="quantity" defaultValue={2} step={0.5} locale="de-DE" />
        <button type="reset">Reset</button>
      </form>,
    );
    const data = () => new FormData(screen.getByRole("form")).getAll("quantity");
    await userEvent.click(plus());
    expect(input()).toHaveValue("2,5");
    expect(data()).toEqual(["2.5"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await act(async () => {});
    expect(data()).toEqual(["2"]);
  });

  it("submits on Enter, but not a number that it had to change", async () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <QuantityStepper name="quantity" max={6} locale="en-US" />
        <button type="submit">Order</button>
      </form>,
    );
    await type("9{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("takes its name from a Field, and a server's error", async () => {
    const errors = { quantity: "Two were just sold." };
    render(
      <Form errors={errors}>
        <Field name="quantity">
          <FieldLabel>How many?</FieldLabel>
          <QuantityStepper locale="en-US" />
        </Field>
      </Form>,
    );
    expect(screen.getByRole("textbox", { name: "How many?" })).toBeInvalid();
    expect(screen.getByRole("group", { name: "How many?" })).toBeVisible();
  });

  it("is disabled, or read only", async () => {
    const { unmount } = render(<QuantityStepper disabled name="quantity" />);
    expect(input()).toBeDisabled();
    expect(plus()).toBeDisabled();
    unmount();
    const { onValueChange } = draw({ readOnly: true, defaultValue: 4 });
    expect(screen.queryByRole("button")).toBeNull();
    await userEvent.type(input(), "7{ArrowUp}{Enter}");
    expect(input()).toHaveValue("4");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

it("shows no change that its owner doesn't take", async () => {
  render(<QuantityStepper value={3} locale="en-US" />);
  await userEvent.click(plus());
  expect(input()).toHaveValue("3");
});

it("stays in use while it is being saved", () => {
  draw({ pending: true });
  expect(screen.getByRole("group")).toHaveAttribute("aria-busy", "true");
  expect(plus()).toBeEnabled();
  expect(input()).toBeEnabled();
});

it("writes the word for a quantity, and speaks another language", async () => {
  draw({
    defaultValue: 1,
    unit: (count) => (count === 1 ? "Kiste" : "Kisten"),
    itemName: "Wein",
    max: 2,
    labels: { increase: (item) => `Mehr ${item}`, max: (max) => `Nur ${max} da` },
  });
  expect(plain(input().value)).toBe("1 Kiste");
  const more = screen.getByRole("button", { name: "Mehr Wein" });
  await userEvent.click(more);
  await userEvent.click(more);
  expect(plain(input().value)).toBe("2 Kisten");
  expect(plain(notice() ?? "")).toBe("Nur 2 Kisten da");
});

it("passes on attributes and a ref, and names the control", () => {
  const ref = createRef<HTMLDivElement>();
  render(<QuantityStepper ref={ref} className="ms-4" data-testid="root" aria-label="Tickets" />);
  expect(screen.getByTestId("root")).toBe(ref.current);
  expect(ref.current).toHaveClass("ms-4");
  expect(screen.getByRole("group", { name: "Tickets" })).toBeVisible();
  expect(screen.getByRole("textbox", { name: "Tickets" })).toBeVisible();
});

it("hydrates without a mismatch", async () => {
  const page = <QuantityStepper defaultValue={1.5} step={0.5} unit="kilogram" max={8} />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  document.body.append(container);
  onTestFinished(() => container.remove());
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  await act(async () => {
    hydrateRoot(container, page);
  });
  expect(consoleError).not.toHaveBeenCalled();
});

describe("a number that was typed before React woke the page", () => {
  async function wake(typed: string, props: QuantityStepperProps, isThere: boolean) {
    const onValueChange = vi.fn();
    const page = (
      <StrictMode>
        <QuantityStepper locale="en-US" onValueChange={onValueChange} {...props} />
      </StrictMode>
    );
    const root = document.createElement("div");
    root.innerHTML = renderToString(page);
    document.body.append(root);
    onTestFinished(() => root.remove());
    if (isThere) input().focus();
    input().value = typed;
    await act(async () => void hydrateRoot(root, page));
    return () => onValueChange.mock.calls.map(([value]) => value);
  }

  it("stays while somebody is at it, and counts once it is finished", async () => {
    const values = await wake("13", { defaultValue: 1, max: 20 }, true);
    expect(input()).toHaveValue("13");
    expect(values()).toEqual([]);
    await userEvent.tab();
    expect(input()).toHaveValue("13");
    expect(values()).toEqual([13]);
  });

  it("counts at once when they have left the field", async () => {
    const values = await wake("13", { defaultValue: 1, max: 20 }, false);
    expect(input()).toHaveValue("13");
    expect(values()).toEqual([13]);
  });

  it("comes down to max, and says so", async () => {
    const values = await wake("30", { defaultValue: 1, max: 20 }, false);
    expect(input()).toHaveValue("20");
    expect(notice()).toBe("Only 20 available");
    expect(values()).toEqual([20]);
  });

  it("is forgotten when it can't be read", async () => {
    const values = await wake("some", { defaultValue: 2 }, false);
    expect(input()).toHaveValue("2");
    expect(values()).toEqual([]);
  });
});

it("has no accessibility violations", async () => {
  const { container } = render(
    <>
      <QuantityStepper itemName="Linen shirt" max={1} onRemove={() => {}} />
      <QuantityStepper itemName="Dal" collapsed="zero" />
      <QuantityStepper itemName="Rice" editable={false} orientation="vertical" />
    </>,
  );
  await expectNoA11yViolations(container);
});
