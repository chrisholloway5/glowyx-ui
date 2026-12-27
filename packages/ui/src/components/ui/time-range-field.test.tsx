import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef, type FormEvent, forwardRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { type TimeRange, TimeRangeField, type TimeRangeFieldProps } from "./time-range-field.js";

const side = (name: "Start" | "End") => within(screen.getByRole("group", { name }));
const part = (name: "Start" | "End", type: string) =>
  side(name).getByRole("spinbutton", { name: type });
const texts = () =>
  (screen.getAllByRole("spinbutton") as HTMLInputElement[]).map(({ value }) => value || "-");
const wrong = () =>
  screen
    .getAllByRole("spinbutton")
    .map((input) => (input.getAttribute("aria-invalid") === "true" ? "x" : "."))
    .join("");
const slot = (name: string) => document.querySelector(`[data-slot=time-range-field-${name}]`);

const work = { start: "09:00", end: "17:30" };

const Work = forwardRef<HTMLDivElement, ComponentProps<typeof TimeRangeField>>(
  function Work(props, ref) {
    return (
      <>
        <TimeRangeField ref={ref} locale="en-GB" aria-label="Open" {...props} />
        <button type="button">Next</button>
      </>
    );
  },
);

function Kept({ onValueChange, ...props }: TimeRangeFieldProps) {
  const [value, setValue] = useState<TimeRange | null>(work);
  return (
    <Work
      {...props}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
    />
  );
}

function Sent(props: TimeRangeFieldProps) {
  const [sent, setSent] = useState<string>();
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
  };
  return (
    <Form onSubmit={send}>
      <Field name="hours">
        <FieldLabel>Working hours</FieldLabel>
        <TimeRangeField locale="en-GB" names={["from", "to"]} {...props} />
        <FieldError />
      </Field>
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </Form>
  );
}

it("goes from the start to the end while one types, and speaks once both are whole", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const { container } = render(<Work onValueChange={onValueChange} />);
  await user.click(part("Start", "hour"));
  await user.keyboard("0900");
  expect(part("End", "hour")).toHaveFocus();
  expect(onValueChange).not.toHaveBeenCalled();
  await user.keyboard("1730");
  expect(onValueChange.mock.calls.at(-1)).toEqual([work]);
  await user.keyboard("{ArrowLeft}{ArrowLeft}");
  expect(part("Start", "minute")).toHaveFocus();
  await expectNoA11yViolations(container);
});

it("marks an end before the start once the focus leaves", async () => {
  const user = userEvent.setup();
  const onInvalid = vi.fn();
  render(<Work defaultValue={{ start: "22:00", end: "06:00" }} onInvalid={onInvalid} />);
  expect(wrong()).toBe("....");
  await user.click(part("End", "minute"));
  await user.click(screen.getByRole("button", { name: "Next" }));
  await waitFor(() => expect(wrong()).toBe("xxxx"));
  expect(onInvalid).toHaveBeenCalledExactlyOnceWith("reversed", null);
  expect(slot("next-day")).toBeNull();
});

it("counts an end before the start as the next day when that is allowed", async () => {
  const user = userEvent.setup();
  const onInvalid = vi.fn();
  const { rerender } = render(
    <Work
      allowOvernight
      showDuration
      defaultValue={{ start: "22:00", end: "06:30" }}
      onInvalid={onInvalid}
    />,
  );
  expect(slot("next-day")).toHaveTextContent("+1");
  expect(slot("length")).toHaveTextContent(/^8 hrs? 30 mins?$/);
  expect(screen.getByRole("group", { name: "Open" })).toHaveAccessibleDescription(
    "8 hours 30 minutes, ends the next day",
  );
  await user.click(part("End", "hour"));
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(onInvalid).not.toHaveBeenCalled();
  rerender(
    <Work key="same" allowOvernight showDuration defaultValue={{ start: "09:00", end: "09:00" }} />,
  );
  expect(slot("length")).toHaveTextContent(/^24 hrs?$/);
});

it("moves the end along with the start, from where it was before", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(<Kept onValueChange={onValueChange} />);
  await user.click(part("Start", "hour"));
  // 01:00 on the way to 11:00.
  await user.keyboard("11");
  expect(texts()).toEqual(["11", "00", "19", "30"]);
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "11:00", end: "19:30" });
  // Past midnight it stays where it was, and doesn't become a morning.
  await user.click(part("Start", "hour"));
  await user.keyboard("16");
  expect(texts()).toEqual(["16", "00", "19", "30"]);
  // The end alone changes the length.
  await user.click(part("End", "hour"));
  await user.keyboard("18");
  await user.click(part("Start", "hour"));
  await user.keyboard("{ArrowUp}");
  expect(texts()).toEqual(["17", "00", "19", "30"]);
});

it("leaves the end alone without keepDuration", async () => {
  const user = userEvent.setup();
  render(<Kept keepDuration={false} />);
  await user.click(part("Start", "hour"));
  await user.keyboard("11");
  expect(texts()).toEqual(["11", "00", "17", "30"]);
});

it("reads 9 to 5 as morning to afternoon on a clock to 12", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(<Work locale="en-US" onValueChange={onValueChange} />);
  await user.click(part("Start", "hour"));
  await user.keyboard("900");
  await user.click(part("End", "hour"));
  expect(texts()).toEqual(["09", "00", "AM", "-", "-", "-"]);
  await user.keyboard("500");
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(texts()).toEqual(["09", "00", "AM", "05", "00", "PM"]);
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "09:00", end: "17:00" });
  // What was said stays.
  await user.click(part("End", "AM/PM"));
  await user.keyboard("a");
  await user.click(screen.getByRole("button", { name: "Next" }));
  expect(texts().at(-1)).toBe("AM");
});

it("fills in the half before Enter sends the form", async () => {
  const user = userEvent.setup();
  render(<Sent locale="en-US" />);
  await user.click(part("Start", "hour"));
  await user.keyboard("900{ArrowRight}500{Enter}");
  await waitFor(() =>
    expect(document.querySelector("output")).toHaveTextContent("from=09%3A00&to=17%3A00"),
  );
});

it("fills both from a pasted range", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(<Work onValueChange={onValueChange} />);
  await user.click(part("End", "hour"));
  await user.paste("9:00-17:30");
  expect(onValueChange.mock.calls).toEqual([[work]]);
  await user.paste("10:15");
  expect(texts()).toEqual(["09", "00", "10", "15"]);
});

it("says the length after a change, to whoever changes it", async () => {
  const user = userEvent.setup();
  const status = () => document.querySelector("[data-slot=announcer]");
  render(<Work defaultValue={work} showDuration />);
  expect(slot("length")).toHaveTextContent(/^8 hrs? 30 mins?$/);
  expect(status()).toBeEmptyDOMElement();
  await user.click(part("End", "hour"));
  await user.keyboard("18");
  await waitFor(() => expect(status()).toHaveTextContent("9 hours 30 minutes"));
});

it.each([
  [{ start: "07:00", end: "12:00" }, "The start must be 08:00 or later."],
  [{ start: "09:00", end: "19:00" }, "The end must be 18:00 or earlier."],
  [{ start: "09:00", end: "09:20" }, "Choose at least 30 minutes."],
  [{ start: "09:00", end: "17:00" }, "Choose at most 4 hours."],
  [{ start: "12:00", end: "12:00" }, "The end must be after the start."],
])("explains what is wrong with %o", async (value, sentence) => {
  const user = userEvent.setup();
  render(<Sent min="08:00" max="18:00" minDuration={30} maxDuration={240} defaultValue={value} />);
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText(sentence)).toBeInTheDocument();
  expect(document.querySelector("output")).toBeEmptyDOMElement();
});

it("asks for the half that is missing, and starts again on a reset", async () => {
  const user = userEvent.setup();
  render(<Sent />);
  await user.click(screen.getByText("Working hours"));
  expect(part("Start", "hour")).toHaveFocus();
  await user.keyboard("0900");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Enter the end too.")).toBeInTheDocument();
  expect(part("End", "hour")).toHaveFocus();
  await user.keyboard("17");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Enter the minutes of the end too.")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(texts()).toEqual(["-", "-", "-", "-"]));
});

it("chooses from a list, with lengths beside the ends", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const { container } = render(
    <Work withList defaultValue={work} max="19:00" onValueChange={onValueChange} />,
  );
  await expectNoA11yViolations(container);
  await user.click(screen.getByRole("button", { name: "Choose the end" }));
  const options = await screen.findAllByRole("option");
  expect(options[0]).toHaveAccessibleName(/^09:15, 15 mins?$/);
  expect(options.at(-1)).toHaveAccessibleName(/^19:00, 10 hrs?$/);
  await user.click(screen.getByRole("option", { name: /^10:30/ }));
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "09:00", end: "10:30" });
  await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());

  await user.click(screen.getByRole("button", { name: "Choose the start" }));
  await user.click(await screen.findByRole("option", { name: "14:00" }));
  // The end comes along.
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "14:00", end: "15:30" });
});

it("opens the list with a press that comes before the list", async () => {
  vi.resetModules();
  const { TimeRangeField: Fresh } = await import("./time-range-field.js");
  render(<Fresh withList locale="en-GB" aria-label="Open" defaultValue={work} />);
  const early = screen.getByRole("button", { name: "Choose the end" });
  expect(early).toHaveAttribute("aria-haspopup", "dialog");
  early.click();
  expect(await screen.findAllByRole("option")).not.toHaveLength(0);
  expect(early.isConnected).toBe(false);
});

it("empties, can be read only, and passes refs and props", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const frame = createRef<HTMLDivElement>();
  const input = createRef<HTMLInputElement>();
  const { rerender } = render(
    <Work
      ref={frame}
      inputRef={input}
      id="hours"
      className="mine"
      clearable
      defaultValue={work}
      onValueChange={onValueChange}
    />,
  );
  expect(frame.current).toHaveAttribute("id", "hours");
  expect(frame.current).toHaveClass("mine");
  expect(input.current).toBe(part("Start", "hour"));
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(onValueChange.mock.calls).toEqual([[null]]);
  expect(input.current).toHaveFocus();
  rerender(<Work key="read" readOnly withList clearable defaultValue={work} />);
  await user.click(part("Start", "hour"));
  await user.keyboard("11");
  expect(texts()).toEqual(["09", "00", "17", "30"]);
  expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  expect(screen.getByRole("button", { name: "Choose the end" })).toBeDisabled();
});

it("draws the same on the server", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const field = <TimeRangeField locale="en-GB" aria-label="Open" defaultValue={work} withList />;
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(field);
  const root = await act(async () => hydrateRoot(container, field));
  expect(errors).not.toHaveBeenCalled();
  await act(async () => root.unmount());
  container.remove();
  errors.mockRestore();
});

it("offers whole hours in its lists when it shows no minutes", async () => {
  const user = userEvent.setup();
  render(<Work withList granularity="hour" defaultValue={{ start: "09:00", end: "17:00" }} />);
  await user.click(screen.getByRole("button", { name: "Choose the end" }));
  const [first, second] = await screen.findAllByRole("option");
  expect(first).toHaveAccessibleName(/^10:00, 1 hr$/);
  expect(second).toHaveAccessibleName(/^11:00, 2 hrs?$/);
});

it("writes the mark of the next day in the reader's digits and direction", () => {
  const night = { start: "21:00", end: "06:15" };
  const { rerender } = render(<Work locale="ar-EG" allowOvernight defaultValue={night} />);
  expect(slot("next-day")).toHaveTextContent("+١");
  // Without the mark of direction it would read "1+".
  rerender(<Work locale="he" allowOvernight defaultValue={night} />);
  expect(slot("next-day")?.textContent).toBe("\u200e+1");
});
