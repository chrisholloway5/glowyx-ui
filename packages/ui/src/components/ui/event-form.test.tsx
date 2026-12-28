import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  EventForm,
  type EventFormActions,
  EventFormFooter,
  type EventFormProps,
  EventFormRow,
  EventFormTitle,
  RepeatScopeDialog,
  type RepeatScopeDialogProps,
} from "./event-form.js";
import { Field, FieldLabel } from "./field.js";
import { Input } from "./input.js";

const lesson = {
  id: "lesson/2027-01-14",
  title: "Lesson",
  start: "2027-01-14T18:00",
  end: "2027-01-14T19:00",
};
const series = { ...lesson, seriesStart: "2026-12-24T18:00", rule: "FREQ=WEEKLY;BYDAY=TH" };

const Made = (props: Partial<EventFormProps>) => (
  <EventForm event={lesson} locale="en-GB" {...props} />
);

const title = () => screen.getByRole("textbox", { name: "Title" });
const write = (name: string, value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
const press = (name: string) =>
  act(async () => fireEvent.click(screen.getByRole("button", { name })));
/** What the parts of a date field show, such as "14 01 2027 18 00". */
const shown = (name: string) =>
  within(screen.getByRole("group", { name }))
    .getAllByRole("spinbutton")
    .map((part) => (part as HTMLInputElement).value)
    .join(" ");
const type = async (field: string, part: string, digits: string) => {
  const group = within(screen.getByRole("group", { name: field }));
  await userEvent.type(group.getByRole("spinbutton", { name: part }), digits);
};
const saved = (onSubmit: ReturnType<typeof vi.fn>) => onSubmit.mock.calls.at(-1)?.[0];

/** Keeps the event as an app does. */
function Owner() {
  const [event, setEvent] = useState<EventFormProps["event"]>(lesson);
  return (
    <>
      <Made event={event} onSubmit={(next) => setEvent({ ...next, title: `${next.title}!` })} />
      <button type="button" onClick={() => setEvent({ ...lesson, id: "b", title: "B" })}>
        Other
      </button>
    </>
  );
}

function Drag({ onConfirm }: Pick<RepeatScopeDialogProps, "onConfirm">) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Move
      </button>
      <RepeatScopeDialog open={open} onOpenChange={setOpen} onConfirm={onConfirm} />
    </>
  );
}

describe("EventForm", () => {
  it("makes a new event, which needs a title", async () => {
    const onSubmit = vi.fn();
    render(<Made event={{ start: "2026-12-24T14:00" }} onSubmit={onSubmit} />);
    expect(shown("Ends")).toBe("24 12 2026 15 00");
    await press("Save");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(title()).toHaveAccessibleDescription("Enter a title.");
    expect(title()).toHaveFocus();
    write("Title", " Tea ");
    write("Place", "Kitchen");
    await press("Save");
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
      {
        title: "Tea",
        start: "2026-12-24T14:00",
        end: "2026-12-24T15:00",
        rule: null,
        place: "Kitchen",
      },
      { scope: null, occurrence: "2026-12-24", before: null, data: expect.any(FormData) },
    );
  });

  it("saves one without a title only where that is allowed", async () => {
    const onSubmit = vi.fn();
    render(<Made event={{ start: "2026-12-24" }} allowUntitled onSubmit={onSubmit} />);
    await press("Save");
    expect(saved(onSubmit)).toMatchObject({
      title: "(No title)",
      start: "2026-12-24",
      end: "2026-12-24",
    });
  });

  it("brings the times back when all-day is switched off", () => {
    render(<Made />);
    const allDay = screen.getByRole("switch", { name: "All day" });
    fireEvent.click(allDay);
    expect(shown("Starts")).toBe("14 01 2027");
    expect(shown("Ends")).toBe("14 01 2027");
    fireEvent.click(allDay);
    expect(shown("Starts")).toBe("14 01 2027 18 00");
    expect(shown("Ends")).toBe("14 01 2027 19 00");
  });

  it("moves the end with the start, and refuses an end before it", async () => {
    const onSubmit = vi.fn();
    render(<Made onSubmit={onSubmit} />);
    await type("Starts", "hour", "20");
    expect(shown("Ends")).toBe("14 01 2027 21 00");
    await type("Ends", "hour", "19");
    expect(screen.getByText("It ends before it begins.")).toBeInTheDocument();
    await press("Save");
    expect(onSubmit).not.toHaveBeenCalled();
    await type("Ends", "hour", "23");
    // Form has said it aloud as well, and keeps those words for five seconds.
    const aloud = { ignore: "[data-slot=form-live-error]" };
    expect(screen.queryByText("It ends before it begins.", aloud)).toBeNull();
    await press("Save");
    expect(saved(onSubmit)).toMatchObject({ start: "2027-01-14T20:00", end: "2027-01-14T23:00" });
  });

  it("asks what a change to an event that repeats is for", async () => {
    const onSubmit = vi.fn();
    render(<Made event={series} onSubmit={onSubmit} />);
    write("Title", "Long lesson");
    await press("Save");
    const question = await screen.findByRole("alertdialog", {
      name: "Change an event that repeats",
    });
    expect(question).toHaveAccessibleDescription("Long lesson");
    expect(within(question).getAllByRole("radio")).toHaveLength(3);
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(within(question).getByRole("radio", { name: "This one and all that follow" }));
    await act(async () => fireEvent.click(within(question).getByRole("button", { name: "Save" })));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ title: "Long lesson", rule: "FREQ=WEEKLY;BYDAY=TH" }),
      expect.objectContaining({
        scope: "following",
        occurrence: "2027-01-14",
        before: "FREQ=WEEKLY;BYDAY=TH;UNTIL=20270113",
      }),
    );
  });

  it("asks nothing where there is only one answer", async () => {
    const onSubmit = vi.fn();
    // The first of its series, whose times now repeat no more.
    render(
      <Made event={{ ...lesson, rule: "FREQ=DAILY" }} onSubmit={onSubmit}>
        <EventFormTitle />
        <EventFormFooter />
      </Made>,
    );
    await press("Save");
    // One date or all: that is a question.
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    await press("Cancel");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("deletes as it was opened, after the same question", async () => {
    const onDelete = vi.fn();
    render(<Made event={series} onDelete={onDelete} />);
    write("Title", "Something else");
    await press("Delete");
    const question = await screen.findByRole("alertdialog", {
      name: "Delete an event that repeats",
    });
    await act(async () =>
      fireEvent.click(within(question).getByRole("button", { name: "Delete" })),
    );
    expect(onDelete).toHaveBeenCalledExactlyOnceWith(series, {
      scope: "this",
      occurrence: "2027-01-14",
      before: null,
    });
  });

  it("keeps what was typed when saving fails, and saves only once at a time", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    let fail = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((_, reject) => {
          fail = () => reject(new Error("offline"));
        }),
    );
    render(<Made onSubmit={onSubmit} />);
    write("Title", "Longer");
    await press("Save");
    expect(title()).toHaveAttribute("readonly");
    await press("Save");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => fail());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "That didn't work. What you entered is still here.",
    );
    expect(title()).toHaveValue("Longer");
    expect(title()).not.toHaveAttribute("readonly");
    error.mockRestore();
  });

  it("shows what a server says to a field", async () => {
    render(
      <Made
        onSubmit={async () => ({ ok: false, errors: { title: "There is one of that name." } })}
      />,
    );
    await press("Save");
    expect(title()).toHaveAccessibleDescription("There is one of that name.");
  });

  it("asks once before it leaves with changes", async () => {
    const onCancel = vi.fn();
    const actions = createRef<EventFormActions>();
    render(<Made onCancel={onCancel} actionsRef={actions} />);
    await press("Cancel");
    expect(onCancel).toHaveBeenCalledTimes(1);
    write("Title", "Other");
    await act(async () => actions.current?.leave());
    expect(onCancel).toHaveBeenCalledTimes(1);
    const question = await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    await act(async () => fireEvent.click(within(question).getByRole("button", { name: "Leave" })));
    expect(onCancel).toHaveBeenCalledTimes(2);
    // What is back as it was is no change.
    write("Title", "Lesson");
    await act(async () => actions.current?.leave());
    expect(onCancel).toHaveBeenCalledTimes(3);
  });

  it("shows another event when it gets one, and the saved one once it is back", async () => {
    render(<Owner />);
    write("Title", "A");
    await press("Save");
    expect(title()).toHaveValue("A!");
    write("Title", "C");
    await press("Other");
    expect(title()).toHaveValue("B");
  });

  it("sends fields of your own along", async () => {
    const onSubmit = vi.fn();
    render(
      <Made onSubmit={onSubmit}>
        <EventFormTitle />
        <EventFormRow icon="#">
          <Field name="room">
            <FieldLabel>Room</FieldLabel>
            <Input defaultValue="Attic" />
          </Field>
        </EventFormRow>
        <EventFormFooter />
      </Made>,
    );
    await press("Save");
    expect(onSubmit.mock.calls[0]?.[1].data.get("room")).toBe("Attic");
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("shows the calendar's time beside that of another zone", () => {
    render(
      <Made
        timeZone="Europe/London"
        event={{
          title: "Call",
          start: "2026-12-24T14:00:00Z",
          end: "2026-12-24T15:00:00Z",
          timeZone: "Asia/Tokyo",
        }}
      />,
    );
    expect(shown("Starts")).toBe("24 12 2026 23 00");
    expect(
      screen.getByText(/^Thursday,? 24 December, 14:00 to 15:00 \(United Kingdom Time\)$/),
    ).toBeInTheDocument();
  });

  it("offers the calendars and the reminders of the event", async () => {
    const onSubmit = vi.fn();
    render(
      <Made
        event={{ ...lesson, reminders: [45], calendarId: "home" }}
        calendars={[
          { id: "work", label: "Work" },
          { id: "home", label: "Home", tone: "success" },
        ]}
        onSubmit={onSubmit}
      />,
    );
    const reminder = screen.getByRole("combobox", { name: "Reminder" });
    expect(within(reminder).getByRole("option", { name: "45 minutes before" })).toBeInTheDocument();
    fireEvent.change(reminder, { target: { value: "1440" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Calendar" }), {
      target: { value: "work" },
    });
    await press("Save");
    expect(saved(onSubmit)).toMatchObject({ reminders: [1440], calendarId: "work" });
  });

  it("is text when it can't be changed", () => {
    render(
      <Made
        event={{ ...series, readOnly: true, notes: "Bring it" }}
        onCancel={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(screen.getByText("Lesson")).toBeInTheDocument();
    expect(screen.getByText("Every week on Thursday")).toBeInTheDocument();
    expect(screen.getByText("Bring it")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Close"]);
  });

  it("passes on what a form takes, and renders on a server", () => {
    const ref = createRef<HTMLFormElement>();
    render(<EventForm ref={ref} event={lesson} id="event" className="p-2" aria-label="Event" />);
    expect(ref.current).toBe(screen.getByRole("form", { name: "Event" }));
    expect(ref.current).toHaveAttribute("id", "event");
    expect(ref.current).toHaveClass("p-2");
    expect(renderToString(<Made />)).toContain("Lesson");
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <Made event={{ ...series, reminders: [] }} onDelete={() => {}} onCancel={() => {}} />,
    );
    await expectNoA11yViolations(container);
  });
});

describe("RepeatScopeDialog", () => {
  it("answers with what is chosen, and begins anew for the next one", async () => {
    const onConfirm = vi.fn();
    render(<Drag onConfirm={onConfirm} />);
    await press("Move");
    fireEvent.click(screen.getByRole("radio", { name: "All of them" }));
    await press("Save");
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("all");
    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await press("Move");
    expect(screen.getByRole("radio", { name: "Only this one" })).toBeChecked();
    await press("Cancel");
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
