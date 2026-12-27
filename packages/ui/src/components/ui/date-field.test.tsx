import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentType, createRef, type FormEvent, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateSettingsProvider } from "../../hooks/use-date-settings.js";
import { DateField, type DateFieldProps } from "./date-field.js";
import { Field, FieldDescription, FieldError, FieldLabel, type FieldProps } from "./field.js";
import { Form } from "./form.js";

const part = (name: string) => screen.getByRole("spinbutton", { name }) as HTMLInputElement;
const texts = () =>
  screen.getAllByRole("spinbutton").map((input) => (input as HTMLInputElement).value || "-");

function Birthday({ field, ...props }: DateFieldProps & { field?: FieldProps }) {
  return (
    <Field validationMode="onBlur" {...field}>
      <FieldLabel>Date of birth</FieldLabel>
      <DateField locale="en-GB" {...props} />
      <FieldDescription>As in your passport.</FieldDescription>
      <FieldError />
    </Field>
  );
}

function Sent({ children }: { children: React.ReactNode }) {
  const [sent, setSent] = useState<string>();
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(JSON.stringify([...new FormData(event.currentTarget)]));
  };
  return (
    <Form onSubmit={send}>
      {children}
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </Form>
  );
}

it.each([
  ["en-GB", ["day", "month", "year"]],
  ["en-US", ["month", "day", "year"]],
  ["hu-HU", ["év", "hónap", "nap"]],
])("orders its parts as %s does", (locale, names) => {
  render(<DateField locale={locale} aria-label="Date" />);
  const parts = screen.getAllByRole("spinbutton");
  expect(parts.map((input) => input.getAttribute("aria-label"))).toEqual(names);
});

it.each([
  ["month", "2026-12", ["12", "2026"]],
  ["minute", "2026-12-24T14:30", ["24", "12", "2026", "14", "30"]],
  ["second", "2026-12-24T14:30:05", ["24", "12", "2026", "14", "30", "05"]],
] as const)("ends with the %s", (granularity, value, parts) => {
  render(<DateField locale="en-GB" aria-label="Date" granularity={granularity} value={value} />);
  expect(texts()).toEqual(parts);
});

describe("in a Field", () => {
  it("is a group with the Field's name, hint and error, and parts with names of their own", async () => {
    const user = userEvent.setup();
    const { container } = render(<Birthday />);
    const group = screen.getByRole("group", { name: "Date of birth" });
    expect(group).toHaveAccessibleDescription("As in your passport.");
    expect(part("day")).toHaveAccessibleDescription("As in your passport.");
    expect(part("month")).not.toHaveAccessibleDescription();
    await expectNoA11yViolations(container);
    await user.click(part("day"));
    await user.keyboard("24");
    await user.click(document.body);
    await waitFor(() =>
      expect(group).toHaveAccessibleDescription(
        "As in your passport. Enter the month and the year too.",
      ),
    );
    expect(part("day")).toHaveAttribute("aria-invalid", "true");
    expect(texts()).toEqual(["24", "-", "-"]);
    await expectNoA11yViolations(container);
  });

  it("focuses the first empty part from its label", async () => {
    const user = userEvent.setup();
    render(<Birthday />);
    await user.click(part("day"));
    await user.keyboard("24");
    await user.click(document.body);
    await user.click(screen.getByText("Date of birth"));
    expect(part("month")).toHaveFocus();
  });

  it("keeps a date outside its limits and says which limit", async () => {
    const user = userEvent.setup();
    const onInvalid = vi.fn();
    render(
      <Birthday
        min="1900-01-01"
        max="2026-12-24"
        isDateDisabled={["2000-02-29"]}
        onInvalid={onInvalid}
      />,
    );
    for (const [keys, sentence] of [
      ["24122027", "Enter 24 December 2026 or earlier."],
      ["31121899", "Enter 1 January 1900 or later."],
      ["29022000", "This date isn't available."],
    ] as const) {
      await user.click(part("day"));
      await user.keyboard(keys);
      await user.click(document.body);
      expect(await screen.findByText(sentence)).toBeVisible();
    }
    expect(texts()).toEqual(["29", "02", "2000"]);
    expect(onInvalid.mock.calls).toEqual([["too-late"], ["too-early"], ["unavailable"]]);
    await user.click(part("day"));
    await user.keyboard("28");
    await waitFor(() => expect(screen.queryByText("This date isn't available.")).toBeNull());
  });
});

describe("in a Form", () => {
  it("submits an ISO date under its name, by Enter in a year of two digits too", async () => {
    const user = userEvent.setup();
    render(
      <Sent>
        <Birthday name="born" />
      </Sent>,
    );
    await user.click(part("day"));
    await user.keyboard("24/12/26{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent('[["born","2026-12-24"]]');
  });

  it("isn't sent half filled, nor empty when it is required, and focuses what is missing", async () => {
    const user = userEvent.setup();
    render(
      <Sent>
        <Birthday name="born" required defaultValue="2026-12-24" />
      </Sent>,
    );
    await user.click(part("month"));
    await user.keyboard("{Backspace}");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(part("month")).toHaveFocus());
    expect(screen.getByText("Enter the month too.")).toBeVisible();
    await user.keyboard("{Backspace}{Backspace}{Backspace}");
    await user.click(part("year"));
    await user.keyboard("{Backspace}");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(part("day")).toHaveFocus());
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("goes back to its default with what was half typed", async () => {
    const user = userEvent.setup();
    render(
      <Sent>
        <Birthday name="born" defaultValue="2026-12-24" />
      </Sent>,
    );
    await user.click(part("day"));
    await user.keyboard("5{Backspace}{Backspace}");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(texts()).toEqual(["24", "12", "2026"]));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("status")).toHaveTextContent('[["born","2026-12-24"]]');
  });
});

it("marks itself where there is no Field to do it", async () => {
  const user = userEvent.setup();
  render(<DateField locale="en-GB" aria-label="Date" />);
  await user.click(part("day"));
  await user.keyboard("24");
  expect(screen.getByRole("group")).not.toHaveAttribute("data-invalid");
  await user.click(document.body);
  expect(screen.getByRole("group")).toHaveAttribute("data-invalid");
  expect(part("day")).toHaveAttribute("aria-invalid", "true");
});

it("is emptied by its button, which gives the focus to the first part", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  const field = (props: DateFieldProps) => (
    <DateField
      locale="en-GB"
      aria-label="Date"
      clearable
      defaultValue="2026-12-24"
      onValueChange={onValueChange}
      {...props}
    />
  );
  const { rerender } = render(field({ readOnly: true }));
  expect(screen.queryByRole("button")).toBeNull();
  rerender(field({ labels: { clear: "Empty it" } }));
  await user.click(screen.getByRole("button", { name: "Empty it" }));
  expect(onValueChange.mock.calls).toEqual([[null]]);
  expect(part("day")).toHaveFocus();
  expect(screen.queryByRole("button")).toBeNull();
});

it("doesn't complain of half a date that is being cleared", async () => {
  const user = userEvent.setup();
  const onInvalid = vi.fn();
  const onValueChange = vi.fn();
  render(
    <DateField
      locale="en-GB"
      aria-label="Date"
      clearable
      onInvalid={onInvalid}
      onValueChange={onValueChange}
    />,
  );
  await user.click(part("day"));
  await user.keyboard("241226");
  await user.click(screen.getByRole("button", { name: "Clear" }));
  await user.click(part("day"));
  await user.keyboard("24");
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(texts()).toEqual(["-", "-", "-"]);
  expect(part("day")).toHaveFocus();
  expect(onInvalid).not.toHaveBeenCalled();
  // What was cleared is not first given out as a value.
  expect(onValueChange.mock.calls.every(([value]) => value === null)).toBe(true);
});

it("names a limit by its month where only months are asked for", async () => {
  const user = userEvent.setup();
  render(<Birthday granularity="month" min="2026-05-01" />);
  await user.click(part("month"));
  await user.keyboard("042026");
  await user.click(document.body);
  expect(await screen.findByText("Enter May 2026 or later.")).toBeVisible();
});

it("takes the language, the clock and the words of a DateSettingsProvider", () => {
  render(
    <DateSettingsProvider locale="de-DE" hourCycle={12} labels={{ empty: "Leer" }}>
      <DateField aria-label="Datum" granularity="minute" />
    </DateSettingsProvider>,
  );
  expect(part("Tag")).toHaveAttribute("aria-valuetext", "Leer");
  expect(screen.getAllByRole("spinbutton")).toHaveLength(6);
});

it("names the zone by the day in it", () => {
  const field = (value: string) => (
    <DateField
      locale="en-GB"
      aria-label="Call"
      granularity="minute"
      timeZone="Europe/London"
      value={value}
    />
  );
  const { rerender } = render(field("2026-12-24T14:30"));
  expect(screen.getByRole("group")).toHaveAccessibleDescription("GMT");
  rerender(field("2026-07-24T14:30"));
  expect(screen.getByRole("group")).toHaveAccessibleDescription("BST");
});

it("is disabled by itself, its Field or a fieldset, and hands out its frame and its first part", () => {
  const ref = createRef<HTMLDivElement>();
  const inputRef = createRef<HTMLInputElement>();
  render(
    <>
      <DateField
        ref={ref}
        inputRef={inputRef}
        disabled
        locale="en-US"
        aria-label="One"
        className="w-40"
      />
      <Birthday field={{ disabled: true }} />
      <fieldset disabled>
        <DateField aria-label="Three" />
      </fieldset>
    </>,
  );
  for (const input of screen.getAllByRole("spinbutton")) expect(input).toBeDisabled();
  expect(ref.current).toBe(screen.getByRole("group", { name: "One" }));
  expect(ref.current).toHaveClass("w-40");
  expect(ref.current).toContainElement(inputRef.current);
  expect(inputRef.current).toHaveAttribute("aria-label", "month");
});

describe("in a page that a server sent", () => {
  /** What somebody types into it before React wakes it, part by part, and where the focus is then. */
  async function early(
    typed: Record<string, string>,
    focused?: string,
    props?: DateFieldProps,
    Example: ComponentType<DateFieldProps> = Birthday,
  ) {
    const onValueChange = vi.fn();
    const page = (
      <StrictMode>
        <Example onValueChange={onValueChange} {...props} />
      </StrictMode>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    onTestFinished(() => container.remove());
    for (const [name, text] of Object.entries(typed)) part(name).value = text;
    if (focused) part(focused).focus();
    const root = await act(async () => hydrateRoot(container, page));
    onTestFinished(() => act(() => root.unmount()));
    return onValueChange;
  }

  it("keeps the parts that were typed before React woke the page", async () => {
    const onValueChange = await early({ day: "4", month: "12", year: "1990" });
    expect(texts()).toEqual(["04", "12", "1990"]);
    expect(onValueChange.mock.calls).toEqual([["1990-12-04"]]);
    expect(document.body).toHaveFocus();
  });

  it("goes on where somebody stopped, who typed all of it into the first part", async () => {
    const onValueChange = await early({ day: "24.12.19" }, "day");
    expect(texts()).toEqual(["24", "12", "19"]);
    expect(part("year")).toHaveFocus();
    await userEvent.keyboard("90");
    expect(texts()).toEqual(["24", "12", "1990"]);
    expect(onValueChange.mock.calls).toEqual([["1990-12-24"]]);
  });

  it("says what is wrong once the focus has gone elsewhere", async () => {
    await early({ day: "4", month: "2" }, undefined, { locale: "en-GB" }, DateField);
    expect(texts()).toEqual(["04", "02", "-"]);
    expect(part("day")).toHaveAttribute("aria-invalid", "true");
  });

  it("says nothing when nobody has typed, and hears the first digit in a part that had the focus", async () => {
    const onValueChange = await early({}, "month", { defaultValue: "1990-12-24" });
    expect(texts()).toEqual(["24", "12", "1990"]);
    expect(part("month")).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard("5");
    expect(texts()).toEqual(["24", "05", "1990"]);
  });
});

it("hydrates without a difference", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const page = <Birthday defaultValue="2026-12-24" timeZone="Europe/London" granularity="minute" />;
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(page);
  const root = hydrateRoot(container, page);
  await waitFor(() => expect(part("day").value).toBe("24"));
  await waitFor(() =>
    expect(container.querySelector("[data-slot=date-field-zone]")).not.toBeNull(),
  );
  expect(error).not.toHaveBeenCalled();
  root.unmount();
  container.remove();
  error.mockRestore();
});
