import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, useState } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { TimeSlot, TimeSlotGroup, TimeSlots } from "./time-slots.js";

const british = {
  date: "2026-12-24",
  locale: "en-GB",
  timeZone: "Europe/London",
} as const;
const at = (...hours: (number | string)[]) =>
  hours.map((hour) => `2026-12-24T${String(hour).padStart(2, "0")}:00:00Z`);
const texts = () =>
  screen
    .getAllByRole("radio")
    .map((radio) => radio.querySelector("[data-slot=time-slot-time]")?.textContent);
const status = () => document.querySelector("[data-slot=announcer]")?.textContent;

it("writes the times in another zone, and marks one of the next day", () => {
  const slots = at(14, 20);
  const { rerender } = render(<TimeSlots {...british} slots={slots} />);
  expect(texts()).toEqual(["14:00", "20:00"]);
  expect(screen.getByRole("radiogroup")).toHaveAccessibleName(/^Times on Thursday,? 24 December$/);
  rerender(<TimeSlots {...british} slots={slots} timeZone="Asia/Tokyo" />);
  expect(texts()).toEqual(["23:00", "05:00"]);
  expect(screen.getByRole("radio", { name: "23:00" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "05:00 Friday" })).toBeInTheDocument();
  rerender(<TimeSlots {...british} slots={slots} hourCycle={12} locale="en-US" />);
  expect(texts().map((text) => text?.replace(/\s/g, " "))).toEqual(["2:00 PM", "8:00 PM"]);
});

it("gives every time an id of its own, in a Field too", () => {
  const { container } = render(
    <Field name="time">
      <FieldLabel>Time</FieldLabel>
      <TimeSlots {...british} slots={at(9, 10, 11)} />
    </Field>,
  );
  expect(screen.getByRole("radiogroup")).toHaveAccessibleName(/^Time/);
  const ids = Array.from(container.querySelectorAll("[id]"), ({ id }) => id);
  expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
});

it("tells two times apart that read the same when the clocks go back", () => {
  render(
    <TimeSlots
      date="2026-10-25"
      locale="en-GB"
      timeZone="Europe/Berlin"
      slots={["2026-10-25T00:30:00Z", "2026-10-25T01:30:00Z", "2026-10-25T02:30:00Z"]}
    />,
  );
  expect(texts()).toEqual(["02:30 GMT+2", "02:30 GMT+1", "03:30"]);
});

it("sorts, keeps the free one of two at one moment, and leaves out what is no moment", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  render(
    <TimeSlots
      {...british}
      slots={[
        ...at(15),
        { start: "2026-12-24T14:00:00Z", disabled: true },
        "2026-12-24T15:00+01:00",
        "14:00",
      ]}
    />,
  );
  expect(texts()).toEqual(["14:00", "15:00"]);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining("TimeSlots leaves out a time"));
  warn.mockRestore();
});

it("goes through the groups with the arrow keys, and has one stop with Tab", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <>
      <TimeSlots
        {...british}
        slots={at(9, 10, 11, 12, 13, 14, 15, 16, 17)}
        {...{ onValueChange }}
      />
      <button type="button">After</button>
    </>,
  );
  const groups = screen.getAllByRole("group");
  expect(groups.map((group) => group.getAttribute("aria-labelledby"))).toHaveLength(3);
  expect(screen.getByRole("group", { name: "Morning" })).toHaveTextContent("09:00 10:00 11:00");
  expect(within(screen.getByRole("group", { name: "Evening" })).getAllByRole("radio")).toHaveLength(
    1,
  );
  await user.click(screen.getByRole("radio", { name: "11:00" }));
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("radio", { name: "12:00" })).toBeChecked();
  expect(onValueChange).toHaveBeenLastCalledWith("2026-12-24T12:00:00Z");
  await user.tab();
  expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
});

it("groups by a function, and not at all where there are few", () => {
  const { rerender } = render(<TimeSlots {...british} slots={at(9, 14)} />);
  expect(screen.queryByRole("group")).toBeNull();
  rerender(
    <TimeSlots
      {...british}
      slots={at(9, 14)}
      group={(_, time) => (time < "2026-12-24T12" ? "Doors at 8:30" : "Doors at 13:30")}
    />,
  );
  expect(screen.getByRole("group", { name: "Doors at 13:30" })).toHaveTextContent("14:00");
});

it("gives a time of another day a group of its own", () => {
  render(<TimeSlots {...british} slots={at(14, 20)} timeZone="Asia/Tokyo" group="part-of-day" />);
  const friday = screen.getByRole("group", { name: "Friday" });
  // The title says it, so the time doesn't.
  expect(within(friday).getByRole("radio")).toHaveAccessibleName("05:00");
});

it("leaves taken times out, or shows them out of use", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const slots = [
    { start: "2026-12-24T14:00:00Z", seats: 0 },
    { start: "2026-12-24T15:00:00Z", seats: 2, note: "Studio 1" },
  ];
  const { rerender } = render(<TimeSlots {...british} slots={slots} {...{ onValueChange }} />);
  expect(texts()).toEqual(["15:00"]);
  expect(screen.getByRole("radio")).toHaveAccessibleName("15:00 Studio 1 · 2 left");
  rerender(<TimeSlots {...british} slots={slots} showTaken {...{ onValueChange }} />);
  const taken = screen.getByRole("radio", { name: "14:00 taken" });
  expect(taken).toHaveAttribute("aria-disabled", "true");
  await user.click(taken);
  expect(onValueChange).not.toHaveBeenCalled();
});

it("keeps the choice when new times arrive, and says when it is gone", async () => {
  const onValueChange = vi.fn();
  const props = { ...british, defaultValue: at(14)[0], onValueChange };
  const { rerender } = render(<TimeSlots {...props} slots={at(14, 15)} />);
  // The same moment, written in another way.
  rerender(<TimeSlots {...props} slots={["2026-12-24T14:00:00.000Z", ...at(16)]} />);
  expect(screen.getByRole("radio", { name: "14:00" })).toBeChecked();
  expect(onValueChange).not.toHaveBeenCalled();

  rerender(<TimeSlots {...props} slots={at(15, 16)} />);
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(null);
  const words = "14:00 was just taken. Choose another time.";
  expect(document.querySelector("[data-slot=time-slots-gone]")).toHaveTextContent(words);
  await waitFor(() => expect(status()).toBe(words));
  await userEvent.click(screen.getByRole("radio", { name: "15:00" }));
  expect(document.querySelector("[data-slot=time-slots-gone]")).toBeNull();
});

it("leaves the choice alone while another day is in view", async () => {
  const onValueChange = vi.fn();
  const props = { ...british, defaultValue: at(14)[0], onValueChange, name: "time" };
  const { container, rerender } = render(<TimeSlots {...props} slots={at(14)} />);
  rerender(<TimeSlots {...props} date="2026-12-25" slots={["2026-12-25T09:00:00Z"]} />);
  expect(screen.getByRole("radio")).not.toBeChecked();
  expect(onValueChange).not.toHaveBeenCalled();
  expect(container.querySelector("input[name=time]")).toHaveValue(at(14)[0]);
});

it("draws the last times in grey while others load, and says how many came", async () => {
  const { container, rerender } = render(<TimeSlots {...british} slots={at(9, 10, 11)} />);
  rerender(<TimeSlots {...british} slots={at(9, 10, 11)} loading />);
  const root = container.firstElementChild;
  expect(root).toHaveAttribute("aria-busy", "true");
  expect(screen.queryByRole("radio")).toBeNull();
  expect(container.querySelectorAll("[data-slot=time-slot-loading]")).toHaveLength(3);
  expect(screen.getByText("Loading times")).toBeInTheDocument();
  rerender(<TimeSlots {...british} date="2026-12-25" slots={["2026-12-25T09:00:00Z"]} />);
  expect(root).not.toHaveAttribute("aria-busy");
  await waitFor(() => expect(status()).toBe("1 free time"));
});

function Days() {
  const [date, setDate] = useState("2026-12-24");
  const [slots, setSlots] = useState<string[] | null>([]);
  return (
    <TimeSlots
      {...british}
      date={date}
      slots={slots}
      onFindNext={() => {
        setSlots(null);
        setTimeout(() => {
          setDate("2026-12-28");
          setSlots(["2026-12-28T09:30:00Z"]);
        }, 20);
      }}
    />
  );
}

it("leads on from a day without a free time, and takes the focus along", async () => {
  const user = userEvent.setup();
  render(<Days />);
  expect(screen.getByText(/^No free times on Thursday,? 24 December\.$/)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Next free time" }));
  expect(await screen.findByRole("radio", { name: "09:30" })).toHaveFocus();
});

it("says that the times could not be loaded, and tries again", async () => {
  const user = userEvent.setup();
  let done = () => {};
  const onRetry = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
  const { container } = render(<TimeSlots {...british} loadError onRetry={onRetry} />);
  expect(screen.getByText("The times could not be loaded.")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(screen.getByRole("button", { name: "Try again" })).toHaveAttribute("aria-busy", "true");
  await act(async () => done());
  expect(screen.getByRole("button", { name: "Try again" })).not.toHaveAttribute("aria-busy");
  await expectNoA11yViolations(container);
});

it("confirms beside the chosen time, and holds still meanwhile", async () => {
  const user = userEvent.setup();
  let done = () => {};
  const onConfirm = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
  const { container } = render(<TimeSlots {...british} slots={at(14, 15)} onConfirm={onConfirm} />);
  expect(screen.queryByRole("button")).toBeNull();
  const time = screen.getByRole("radio", { name: "14:00" });
  await user.click(time);
  // It is the same element still, or the focus would be lost.
  expect(time).toHaveFocus();
  await expectNoA11yViolations(container);
  await user.tab();
  await user.keyboard("{Enter}");
  expect(onConfirm).toHaveBeenCalledExactlyOnceWith("2026-12-24T14:00:00Z");
  await user.click(screen.getByRole("radio", { name: "15:00" }));
  expect(time).toBeChecked();
  await act(async () => done());
  await user.click(screen.getByRole("radio", { name: "15:00" }));
  expect(time).not.toBeChecked();
});

it("takes several, and gives them in order", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const { container } = render(
    <TimeSlots {...british} multiple slots={at(14, 15, 16)} onValueChange={onValueChange} />,
  );
  await user.click(screen.getByRole("button", { name: "16:00" }));
  await user.click(screen.getByRole("button", { name: "14:00" }));
  expect(onValueChange).toHaveBeenLastCalledWith([at(14)[0], at(16)[0]]);
  expect(screen.getByRole("group")).toHaveAccessibleName(/^Times on/);
  await expectNoA11yViolations(container);
});

it("is sent with its form, held back when empty, and starts again on a reset", async () => {
  const user = userEvent.setup();
  const sent = vi.fn();
  const { container } = render(
    <Form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        sent(new FormData(event.currentTarget).getAll("time"));
      }}
    >
      <Field name="time">
        <FieldLabel>Your appointment</FieldLabel>
        <TimeSlots {...british} slots={at(14, 15)} required />
        <FieldError match="valueMissing">Choose a time.</FieldError>
      </Field>
      <button type="submit">Book</button>
      <button type="reset">Reset</button>
    </Form>,
  );
  const group = screen.getByRole("radiogroup", { name: "Your appointment" });
  expect(group).toHaveAttribute("aria-required", "true");
  await user.click(screen.getByRole("button", { name: "Book" }));
  expect(sent).not.toHaveBeenCalled();
  expect(await screen.findByText("Choose a time.")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("radio", { name: "14:00" })).toHaveFocus());
  await expectNoA11yViolations(container);
  await user.click(screen.getByRole("radio", { name: "15:00" }));
  await user.click(screen.getByRole("button", { name: "Book" }));
  expect(sent).toHaveBeenLastCalledWith(["2026-12-24T15:00:00Z"]);
  await user.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(screen.getByRole("radio", { name: "15:00" })).not.toBeChecked());
});

it("can be read and not changed", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const props = { ...british, slots: at(14, 15), readOnly: true, onValueChange } as const;
  const { unmount } = render(<TimeSlots {...props} defaultValue={at(14)[0]} />);
  await user.click(screen.getByRole("radio", { name: "15:00" }));
  unmount();
  render(<TimeSlots {...props} multiple defaultValue={at(14)} />);
  await user.click(screen.getByRole("button", { name: "15:00" }));
  expect(onValueChange).not.toHaveBeenCalled();
});

it("takes groups and times of your own, passes refs and draws on a server", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const root = createRef<HTMLDivElement>();
  const slot = createRef<HTMLElement>();
  const tree = (
    <TimeSlots {...british} ref={root} id="times" className="mine" onValueChange={onValueChange}>
      <TimeSlotGroup title="With Dr Osei">
        <TimeSlot ref={slot} value="2026-12-24T14:00:00Z" />
        <TimeSlot value="2026-12-24T15:00:00Z">After lunch</TimeSlot>
      </TimeSlotGroup>
    </TimeSlots>
  );
  expect(renderToString(tree)).toContain("14:00");
  const { container } = render(tree);
  expect(root.current).toHaveAttribute("id", "times");
  expect(root.current).toHaveClass("mine");
  expect(slot.current).toHaveTextContent("14:00");
  await user.click(screen.getByRole("radio", { name: "After lunch" }));
  expect(onValueChange).toHaveBeenCalledWith("2026-12-24T15:00:00Z");
  await expectNoA11yViolations(container);
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<TimeSlot value="2026-12-24T15:00:00Z" />)).toThrow("inside a TimeSlots");
  vi.restoreAllMocks();
});

it("doesn't call a time taken that was just confirmed here", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  let done = () => {};
  const props = {
    ...british,
    onValueChange,
    onConfirm: () => new Promise<void>((resolve) => (done = resolve)),
  };
  const { rerender } = render(<TimeSlots {...props} slots={at(14, 15)} />);
  await user.click(screen.getByRole("radio", { name: "14:00" }));
  await user.click(screen.getByRole("button", { name: "Confirm" }));
  // The new times are often here before the answer is.
  rerender(<TimeSlots {...props} slots={at(15)} />);
  expect(document.querySelector("[data-slot=time-slots-gone]")).toBeNull();
  await act(async () => done());
  expect(document.querySelector("[data-slot=time-slots-gone]")).toBeNull();
  expect(onValueChange).toHaveBeenLastCalledWith(null);
});

it("says that a time is gone when confirming it failed", async () => {
  const user = userEvent.setup();
  let fail = () => {};
  const caught = vi.fn();
  process.once("unhandledRejection", caught);
  const onConfirm = () => new Promise<void>((_, reject) => (fail = () => reject(new Error("no"))));
  const { rerender } = render(<TimeSlots {...british} slots={at(14, 15)} onConfirm={onConfirm} />);
  await user.click(screen.getByRole("radio", { name: "14:00" }));
  await user.click(screen.getByRole("button", { name: "Confirm" }));
  rerender(<TimeSlots {...british} slots={at(15)} onConfirm={onConfirm} />);
  await act(async () => fail());
  expect(document.querySelector("[data-slot=time-slots-gone]")).toHaveTextContent("14:00 was just");
  await waitFor(() => expect(caught).toHaveBeenCalled());
});

it("can't be confirmed in a Field that is out of use", () => {
  render(
    <Field disabled>
      <FieldLabel>Your appointment</FieldLabel>
      <TimeSlots {...british} slots={at(14)} defaultValue={at(14)[0]} onConfirm={() => {}} />
    </Field>,
  );
  expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();
});
