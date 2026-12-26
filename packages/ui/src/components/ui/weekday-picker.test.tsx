import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, useState } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { Weekday } from "../../lib/date-utils.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { WeekdayPicker, type WeekdayPickerProps } from "./weekday-picker.js";

const day = (name: string) => screen.getByRole("button", { name });
const seen = (button: HTMLElement) => (button.querySelector("[aria-hidden]") ?? button).textContent;
const pressed = () =>
  screen
    .getAllByRole("button", { pressed: true })
    .map((button) => (button.querySelector(".sr-only") ?? button).textContent);

function Sent(props: WeekdayPickerProps) {
  const [sent, setSent] = useState<string>();
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(new FormData(event.currentTarget).getAll("days").join(" "));
  };
  return (
    <Form onSubmit={send}>
      <Field name="days">
        <FieldLabel>Repeat on</FieldLabel>
        <WeekdayPicker locale="en-GB" {...props} />
        <FieldDescription>In your own time zone.</FieldDescription>
        <FieldError match="valueMissing">Choose a day.</FieldError>
      </Field>
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </Form>
  );
}

it("keeps its values when the week begins on another day, and gives them in order", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const props = { "aria-label": "Alarm", defaultValue: [1] as const, onValueChange };
  const { rerender } = render(<WeekdayPicker locale="en-GB" {...props} />);
  const order = () => screen.getAllByRole("button").map(seen);
  expect(order()).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  await user.click(day("Sunday"));
  expect(onValueChange).toHaveBeenLastCalledWith([0, 1]);
  rerender(<WeekdayPicker locale="en-US" {...props} />);
  expect(order()[0]).toBe("Sun");
  expect(pressed()).toEqual(["Sunday", "Monday"]);
  rerender(<WeekdayPicker locale="en-US" weekStartsOn={6} {...props} />);
  expect(order()[0]).toBe("Sat");
  await user.click(day("Monday"));
  expect(onValueChange).toHaveBeenLastCalledWith([0]);
});

it("names each button by the whole weekday, in every style", async () => {
  const { container, rerender } = render(
    <WeekdayPicker locale="en-GB" aria-label="Alarm" dayStyle="narrow" shortcuts />,
  );
  expect(within(screen.getByRole("group", { name: "Alarm" })).getAllByRole("button")).toHaveLength(
    7,
  );
  expect(seen(day("Tuesday"))).toBe("T");
  expect(seen(day("Thursday"))).toBe("T");
  await expectNoA11yViolations(container);
  rerender(<WeekdayPicker locale="de-DE" aria-label="Wecker" dayStyle="long" />);
  expect(day("Dienstag")).toHaveTextContent("Dienstag");
});

it("keeps the last day on when required, and says why", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const onValueChange = vi.fn();
  render(
    <WeekdayPicker
      aria-label="Alarm"
      locale="en-GB"
      required
      defaultValue={[3]}
      onValueChange={onValueChange}
    />,
  );
  await user.click(day("Wednesday"));
  expect(pressed()).toEqual(["Wednesday"]);
  expect(onValueChange).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(600));
  expect(screen.getByRole("status")).toHaveTextContent("At least one day stays on.");
  expect(document.querySelector("[data-slot=weekday-picker-note]")).toBeInTheDocument();
  await user.click(day("Friday"));
  expect(document.querySelector("[data-slot=weekday-picker-note]")).toBeNull();
  await user.click(day("Wednesday"));
  expect(onValueChange).toHaveBeenLastCalledWith([5]);
  vi.useRealTimers();
});

it("takes the weekend of its shortcuts from the locale, and marks the one that fits", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const { rerender } = render(
    <WeekdayPicker aria-label="Alarm" locale="en-GB" shortcuts onValueChange={onValueChange} />,
  );
  await user.click(day("Weekdays"));
  expect(onValueChange).toHaveBeenLastCalledWith([1, 2, 3, 4, 5]);
  expect(day("Weekdays")).toHaveAttribute("aria-pressed", "true");
  expect(day("Every day")).toHaveAttribute("aria-pressed", "false");
  await user.click(day("Weekdays"));
  expect(onValueChange).toHaveBeenCalledTimes(1);
  await user.click(day("Saturday"));
  expect(day("Weekdays")).toHaveAttribute("aria-pressed", "false");
  rerender(
    <WeekdayPicker aria-label="Alarm" locale="ar-EG" shortcuts onValueChange={onValueChange} />,
  );
  await user.click(day("Weekend"));
  expect(onValueChange).toHaveBeenLastCalledWith([5, 6]);
});

it("leaves a day that is out of use as it is, also by a shortcut", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <WeekdayPicker
      aria-label="Shift"
      locale="en-GB"
      shortcuts
      defaultValue={[0]}
      isDayDisabled={(day) => day === 0 || day === 3}
      onValueChange={onValueChange}
    />,
  );
  expect(day("Wednesday")).toBeDisabled();
  await user.click(day("Weekdays"));
  expect(onValueChange).toHaveBeenLastCalledWith([0, 1, 2, 4, 5]);
  expect(day("Weekdays")).toHaveAttribute("aria-pressed", "true");
});

it("is one tab stop with arrow keys, Home and End, and Space presses", async () => {
  const user = userEvent.setup();
  render(<WeekdayPicker aria-label="Alarm" locale="en-GB" shortcuts />);
  await user.tab();
  expect(day("Monday")).toHaveFocus();
  await user.keyboard("{ArrowRight}{ArrowRight} ");
  expect(pressed()).toEqual(["Wednesday"]);
  await user.keyboard("{End}");
  expect(day("Sunday")).toHaveFocus();
  await user.keyboard("{Home}");
  expect(day("Monday")).toHaveFocus();
  await user.tab();
  expect(day("Weekdays")).toHaveFocus();
});

it("sends each day under its name, is named by its Field, and goes back on a reset", async () => {
  const user = userEvent.setup();
  render(<Sent defaultValue={[1, 5]} />);
  expect(screen.getByRole("group", { name: "Repeat on" })).toHaveAccessibleDescription(
    "In your own time zone.",
  );
  await user.click(day("Sunday"));
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(document.querySelector("output")).toHaveTextContent("0 1 5");
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(pressed()).toEqual(["Monday", "Friday"]));
});

it("holds the form back without a day, and leads to the days", async () => {
  const user = userEvent.setup();
  render(<Sent required />);
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Choose a day.")).toBeInTheDocument();
  await waitFor(() => expect(day("Monday")).toHaveFocus());
  expect(document.querySelector("[data-slot=weekday-picker-days]")).toHaveAttribute("data-invalid");
  await user.click(day("Monday"));
  await waitFor(() => expect(screen.queryByText("Choose a day.")).toBeNull());
});

it("shows days that can't be changed", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const props = { "aria-label": "Shift", locale: "en-GB", onValueChange };
  const { rerender } = render(<WeekdayPicker {...props} readOnly value={[2]} shortcuts />);
  await user.click(day("Friday"));
  await user.click(day("Every day"));
  expect(day("Friday")).toHaveAttribute("aria-disabled", "true");
  expect(day("Friday")).not.toBeDisabled();
  rerender(<WeekdayPicker {...props} disabled value={[2]} />);
  await user.click(day("Friday"));
  expect(day("Friday")).toBeDisabled();
  // An owner that keeps no change.
  rerender(<WeekdayPicker {...props} value={[2]} />);
  await user.click(day("Friday"));
  expect(onValueChange.mock.calls).toEqual([[[2, 5]]]);
  expect(pressed()).toEqual(["Tuesday"]);
});

it("takes one day as a radio group", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn<(day: Weekday) => void>();
  const { container } = render(
    <Sent multiple={false} required onValueChange={onValueChange} defaultValue={null} />,
  );
  const group = screen.getByRole("radiogroup", { name: "Repeat on" });
  expect(within(group).getAllByRole("radio")).toHaveLength(7);
  expect(within(group).queryByRole("radio", { checked: true })).toBeNull();
  await user.click(screen.getByRole("radio", { name: "Monday" }));
  await user.keyboard("{ArrowLeft}");
  expect(screen.getByRole("radio", { name: "Sunday" })).toBeChecked();
  expect(onValueChange.mock.calls).toEqual([[1], [0]]);
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(container.querySelector("output")).toHaveTextContent("0");
  await expectNoA11yViolations(container);
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(screen.queryByRole("radio", { checked: true })).toBeNull());
});

it("renders on a server, and hands on ref, className and the rest", () => {
  const picker = <WeekdayPicker aria-label="Alarm" locale="en-GB" defaultValue={[1]} />;
  expect(renderToString(picker)).toContain("Mon");
  const ref = createRef<HTMLDivElement>();
  render(<WeekdayPicker ref={ref} aria-label="Alarm" className="gap-9" id="days" />);
  expect(ref.current).toHaveClass("gap-9");
  expect(ref.current).not.toHaveClass("gap-2");
  expect(ref.current).toHaveAttribute("id", "days");
});

it("keeps its own word where one is passed as undefined", () => {
  render(
    <WeekdayPicker
      aria-label="Alarm"
      shortcuts
      labels={{ weekdays: undefined, weekend: "Sat+Sun" }}
    />,
  );
  expect(day("Weekdays")).toBeInTheDocument();
  expect(day("Sat+Sun")).toBeInTheDocument();
});

it("marks no shortcut while no day is on, also where its days are all out of use", () => {
  render(
    <WeekdayPicker
      aria-label="Shift"
      locale="en-GB"
      shortcuts
      isDayDisabled={(day) => day === 0 || day === 6}
    />,
  );
  expect(day("Weekend")).toHaveAttribute("aria-pressed", "false");
});
