import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import type { DateRange } from "../../lib/date-utils.js";
import { DateRangeField, type DateRangeFieldProps } from "./date-range-field.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const side = (name: "Start date" | "End date") => within(screen.getByRole("group", { name }));
const inputs = () => screen.getAllByRole("spinbutton") as HTMLInputElement[];
const texts = () => inputs().map(({ value }) => value || "-");
const wrong = () =>
  inputs().map((input) => (input.getAttribute("aria-invalid") === "true" ? "x" : "."));

const stay = { start: "2026-12-24", end: "2026-12-28" };

function Stay(props: DateRangeFieldProps) {
  return (
    <>
      <DateRangeField locale="en-GB" aria-label="Stay" {...props} />
      <button type="button">Next</button>
    </>
  );
}

/** An owner that keeps no change, and gives other ranges by itself. */
function Refusing() {
  const [value, setValue] = useState<DateRange | null>(stay);
  return (
    <>
      <Stay value={value} onValueChange={() => {}} />
      <button type="button" onClick={() => setValue({ start: "2027-01-01", end: null })}>
        Other
      </button>
      <button type="button" onClick={() => setValue(null)}>
        None
      </button>
    </>
  );
}

function Kept() {
  const [value, setValue] = useState<DateRange | null>(null);
  return <Stay value={value} onValueChange={setValue} />;
}

function Sent(props: DateRangeFieldProps) {
  const [sent, setSent] = useState<string>();
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(JSON.stringify([...new FormData(event.currentTarget)]));
  };
  return (
    <Form onSubmit={send}>
      <Field name="stay">
        <FieldLabel>Your stay</FieldLabel>
        <DateRangeField locale="en-GB" names={["from", "to"]} {...props} />
        <FieldError />
      </Field>
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </Form>
  );
}

it("goes from the start on to the end while one types, and speaks once both are whole", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(<Stay onValueChange={onValueChange} />);
  await user.click(side("Start date").getByRole("spinbutton", { name: "day" }));
  await user.keyboard("24122026");
  expect(side("End date").getByRole("spinbutton", { name: "day" })).toHaveFocus();
  expect(onValueChange).not.toHaveBeenCalled();
  await user.keyboard("28122026");
  expect(onValueChange.mock.calls).toEqual([[stay]]);
});

it("goes back from the end with Arrow Left and Backspace", async () => {
  const user = userEvent.setup();
  render(<Stay />);
  const day = side("End date").getByRole("spinbutton", { name: "day" });
  const year = side("Start date").getByRole("spinbutton", { name: "year" });
  await user.click(day);
  await user.keyboard("{ArrowLeft}");
  expect(year).toHaveFocus();
  await user.click(day);
  await user.keyboard("{Backspace}");
  expect(year).toHaveFocus();
});

it("begins beside the other date with the arrow keys", async () => {
  const user = userEvent.setup();
  render(<Stay defaultValue={{ start: "2031-05-09", end: null }} />);
  await user.click(side("End date").getByRole("spinbutton", { name: "year" }));
  await user.keyboard("{ArrowUp}");
  expect(texts().at(-1)).toBe("2031");
});

describe("what it tells", () => {
  it("is null once a date has lost a part, and when it is emptied, each once", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Stay defaultValue={stay} onValueChange={onValueChange} clearable />);
    await user.click(side("End date").getByRole("spinbutton", { name: "day" }));
    await user.keyboard("{Delete}");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(texts()).toEqual(["24", "12", "2026", "-", "12", "2026"]);
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(texts()).toEqual(["-", "-", "-", "-", "-", "-"]);
    expect(inputs()[0]).toHaveFocus();
  });

  it("is one change when both dates go", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Stay defaultValue={stay} onValueChange={onValueChange} clearable />);
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(onValueChange.mock.calls).toEqual([[null]]);
  });

  it("is one date alone where that is allowed", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Stay allowOpen onValueChange={onValueChange} />);
    await user.click(inputs()[0] as HTMLElement);
    await user.keyboard("24122026");
    expect(onValueChange.mock.calls).toEqual([[{ start: "2026-12-24", end: null }]]);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(wrong().join("")).toBe("......");
  });

  it("stays with the owner's value, also when that says no", async () => {
    const user = userEvent.setup();
    render(<Refusing />);
    await user.click(side("End date").getByRole("spinbutton", { name: "day" }));
    await user.keyboard("{ArrowUp}");
    expect(texts()).toEqual(["24", "12", "2026", "28", "12", "2026"]);
    await user.click(screen.getByRole("button", { name: "Other" }));
    expect(texts()).toEqual(["01", "01", "2027", "-", "-", "-"]);
    await user.click(screen.getByRole("button", { name: "None" }));
    expect(texts()).toEqual(["-", "-", "-", "-", "-", "-"]);
  });

  it("leaves what is half typed alone when the owner keeps what it hears", async () => {
    const user = userEvent.setup();
    render(<Kept />);
    await user.click(inputs()[0] as HTMLElement);
    await user.keyboard("241220262812");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(texts()).toEqual(["24", "12", "2026", "28", "12", "-"]);
  });
});

describe("what is wrong", () => {
  it.each<[string, DateRangeFieldProps, DateRange, string, string, string | null]>([
    ["reversed", {}, { start: "2026-12-28", end: "2026-12-24" }, "reversed", "xxxxxx", null],
    ["missing", {}, { start: "2026-12-28", end: null }, "missing", "...xxx", "end"],
    ["too early", { min: "2026-12-25" }, stay, "too-early", "xxx...", "start"],
    ["too late", { max: "2026-12-25" }, stay, "too-late", "...xxx", "end"],
    ["too short", { minDays: 6 }, stay, "too-short", "xxxxxx", null],
    ["too long", { maxDays: 4 }, stay, "too-long", "xxxxxx", null],
    ["taken", { isDateDisabled: ["2026-12-28"] }, stay, "unavailable", "...xxx", "end"],
    ["crossed", { isDateDisabled: ["2026-12-26"] }, stay, "crossed", "xxxxxx", null],
  ])(
    "is marked when the focus leaves the field: %s",
    async (_, props, value, reason, marks, at) => {
      const user = userEvent.setup();
      const onInvalid = vi.fn();
      render(<Stay {...props} defaultValue={value} onInvalid={onInvalid} />);
      await user.click(inputs()[0] as HTMLElement);
      await user.click(inputs()[3] as HTMLElement);
      expect(wrong().join("")).toBe("......");
      await user.click(screen.getByRole("button", { name: "Next" }));
      await waitFor(() => expect(wrong().join("")).toBe(marks));
      expect(onInvalid.mock.calls).toEqual([[reason, at]]);
    },
  );

  it("isn't judged by the Enter that ends a word of an input method", () => {
    const onInvalid = vi.fn();
    render(<Stay defaultValue={{ start: "2026-12-24", end: null }} onInvalid={onInvalid} />);
    const [input] = inputs() as [HTMLInputElement];
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onInvalid).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onInvalid.mock.calls).toEqual([["missing", "end"]]);
  });

  it("takes a range over taken days where that is allowed, and a taken start by its anchor", async () => {
    const user = userEvent.setup();
    const onInvalid = vi.fn();
    const taken = vi.fn((date: string, { anchor }: { anchor: string | null }) =>
      date === "2026-12-28" ? !anchor : false,
    );
    render(
      <Stay
        acrossDisabled
        isDateDisabled={taken}
        defaultValue={{ start: "2026-12-24", end: "2026-12-28" }}
        onInvalid={onInvalid}
      />,
    );
    await user.click(inputs()[0] as HTMLElement);
    await user.click(screen.getByRole("button", { name: "Next" }));
    await act(() => new Promise((done) => setTimeout(done, 5)));
    expect(onInvalid).not.toHaveBeenCalled();
    expect(taken).toHaveBeenCalledWith("2026-12-28", { anchor: "2026-12-24" });
  });

  it("keeps a form back with a sentence, and leads to the date to mend", async () => {
    const user = userEvent.setup();
    render(<Sent defaultValue={{ start: "2026-12-24", end: null }} />);
    const save = screen.getByRole("button", { name: "Save" });
    await user.click(save);
    expect(await screen.findByText("Enter the end date too.")).toBeInTheDocument();
    expect(side("End date").getByRole("spinbutton", { name: "day" })).toHaveFocus();
    expect(wrong().join("")).toBe("...xxx");
    await user.keyboard("2812");
    await user.click(save);
    expect(await screen.findByText("Enter the year of the end date too.")).toBeInTheDocument();
    await user.keyboard("2026");
    await user.click(save);
    expect(screen.getByRole("status")).toHaveTextContent(
      '[["from","2026-12-24"],["to","2026-12-28"]]',
    );
  });

  it("asks for both dates when it is required, and for one of them when it may be open", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Sent required />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(inputs()[0]).toHaveFocus());
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    unmount();
    render(<Sent required allowOpen defaultValue={{ start: "2026-12-24", end: null }} />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("status")).toHaveTextContent('[["from","2026-12-24"]]');
  });

  it("goes back to the start with the form", async () => {
    const user = userEvent.setup();
    render(<Sent defaultValue={stay} />);
    await user.click(inputs()[3] as HTMLElement);
    await user.keyboard("{ArrowUp}");
    expect(texts()[3]).toBe("29");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(texts()[3]).toBe("28"));
  });
});

describe("a pasted range", () => {
  it("fills both dates, wherever it is put in", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Stay onValueChange={onValueChange} />);
    await user.click(inputs()[4] as HTMLElement);
    await user.paste("24 – 28 December 2026");
    expect(onValueChange.mock.calls).toEqual([[stay]]);
    expect(texts()).toEqual(["24", "12", "2026", "28", "12", "2026"]);
  });

  it("leaves one date to the side it is put in", async () => {
    const user = userEvent.setup();
    render(<Stay />);
    await user.click(inputs()[3] as HTMLElement);
    await user.paste("28/12/2026");
    expect(texts()).toEqual(["-", "-", "-", "28", "12", "2026"]);
  });

  it("does nothing to a field that can only be read", async () => {
    const user = userEvent.setup();
    render(<Stay readOnly defaultValue={stay} />);
    await user.click(inputs()[3] as HTMLElement);
    await user.paste("01/01/2027 – 02/01/2027");
    expect(texts()).toEqual(["24", "12", "2026", "28", "12", "2026"]);
  });
});

it("keeps a locked date, whatever is typed, pasted or cleared, and doesn't judge it", async () => {
  const user = userEvent.setup();
  const onValueChange = vi.fn();
  render(
    <Stay
      locked="start"
      clearable
      min="2026-12-26"
      defaultValue={stay}
      onValueChange={onValueChange}
    />,
  );
  await user.click(inputs()[0] as HTMLElement);
  await user.keyboard("05");
  await user.paste("01/01/2027 – 02/01/2027");
  expect(texts()).toEqual(["24", "12", "2026", "02", "01", "2027"]);
  expect(onValueChange).toHaveBeenLastCalledWith({ start: "2026-12-24", end: "2027-01-02" });
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(texts()).toEqual(["24", "12", "2026", "-", "-", "-"]);
  expect(inputs()[3]).toHaveFocus();
  expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Next" }));
  await waitFor(() => expect(wrong().join("")).toBe("...xxx"));
});

it("says how long the range is, and nothing of one that runs backwards", () => {
  const { rerender } = render(<Stay showLength value={stay} />);
  expect(screen.getByRole("group", { name: "Stay" })).toHaveAccessibleDescription("5 days");
  rerender(<Stay showLength value={{ start: stay.end, end: stay.start }} />);
  expect(screen.getByRole("group", { name: "Stay" })).not.toHaveAccessibleDescription();
});

it("has the parts its granularity asks for", () => {
  const { rerender } = render(
    <Stay granularity="month" value={{ start: "2026-12", end: "2027-02" }} />,
  );
  expect(texts()).toEqual(["12", "2026", "02", "2027"]);
  rerender(
    <Stay granularity="minute" value={{ start: "2026-12-24T22:00", end: "2026-12-25T02:30" }} />,
  );
  expect(texts().join(" ")).toBe("24 12 2026 22 00 25 12 2026 02 30");
});

it("passes on refs, props and its own words", () => {
  const ref = createRef<HTMLDivElement>();
  const inputRef = createRef<HTMLInputElement>();
  render(
    <DateRangeField
      locale="en-GB"
      ref={ref}
      inputRef={inputRef}
      id="stay"
      className="mine"
      labels={{ startDate: "Anreise", endDate: "Abreise" }}
    />,
  );
  expect(ref.current).toHaveAttribute("id", "stay");
  expect(ref.current).toHaveClass("mine");
  expect(inputRef.current).toBe(inputs()[0]);
  expect(screen.getByRole("group", { name: "Abreise" })).toBeInTheDocument();
});

it("has no violations", async () => {
  const { container } = render(<Sent defaultValue={stay} showLength clearable />);
  await expectNoA11yViolations(container);
});

it("hydrates without a difference", async () => {
  const page = <DateRangeField aria-label="Stay" locale="en-GB" defaultValue={stay} showLength />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  document.body.append(container);
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  act(() => root.unmount());
  container.remove();
});
