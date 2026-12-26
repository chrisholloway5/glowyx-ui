import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type FormEvent, forwardRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DateTextInput, type DateTextInputProps } from "./date-text-input.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

// A Thursday, at noon in London.
beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-24T12:00:00Z"), shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
});

// Not by its label: a Field's belongs to the input that stands for this one in the form.
const field = () =>
  (screen.queryByRole("combobox", { name: "Due" }) ??
    screen.getByRole("textbox", { name: "Due" })) as HTMLInputElement;
const line = () => document.querySelector("[data-slot=date-text-input-reading]");
const options = () => screen.queryAllByRole("option").map(({ textContent }) => textContent);
const type = async (text: string) => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await user.click(field());
  await user.keyboard(text);
  return user;
};

const Due = forwardRef<HTMLInputElement, DateTextInputProps>(function Due(props, ref) {
  return (
    <>
      <DateTextInput
        ref={ref}
        aria-label="Due"
        locale="en-GB"
        timeZone="Europe/London"
        {...props}
      />
      <button type="button">Next</button>
    </>
  );
});

function Owned({ refuse = false }) {
  const [value, setValue] = useState<string | null>("2026-12-31");
  return (
    <>
      <Due value={value} onValueChange={refuse ? () => {} : setValue} />
      <button type="button" onClick={() => setValue("2027-03-01")}>
        Other
      </button>
      <output>{String(value)}</output>
    </>
  );
}

function Sent(props: DateTextInputProps) {
  const [sent, setSent] = useState<string>();
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSent(JSON.stringify([...new FormData(event.currentTarget)]));
  };
  return (
    <Form onSubmit={send}>
      <Field name="due">
        <FieldLabel>Due</FieldLabel>
        <DateTextInput locale="en-GB" timeZone="Europe/London" {...props} />
        <FieldError data-testid="error" />
      </Field>
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
      <output>{sent}</output>
    </Form>
  );
}

describe("reading", () => {
  it.each([
    ["en-GB", "tomorrow", /^Friday,? 25 December 2026 tomorrow$/, "25 December 2026"],
    ["en-US", "in 3 weeks", /^Thursday, January 14, 2027 in 21 days$/, "January 14, 2027"],
    ["de-DE", "übermorgen", /^Samstag, 26\. Dezember 2026 übermorgen$/, "26. Dezember 2026"],
    ["es-ES", "mañana", /^viernes, 25 de diciembre de 2026 mañana$/, "25 de diciembre de 2026"],
  ])(
    "%s: %s is shown below, and written out after leaving",
    async (locale, text, seen, written) => {
      const onValueChange = vi.fn();
      render(<Due locale={locale} onValueChange={onValueChange} />);
      const user = await type(text);
      expect(field()).toHaveValue(text);
      expect(line()?.textContent).toMatch(seen);
      expect(onValueChange).not.toHaveBeenCalled();
      await user.tab();
      expect(field()).toHaveValue(written);
      expect(onValueChange).toHaveBeenCalledTimes(1);
    },
  );

  it("asks for today at the moment of reading", async () => {
    render(<Due />);
    await type("tomorrow");
    vi.setSystemTime(Date.parse("2026-12-25T00:10:00Z"));
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(field()).toHaveValue("26 December 2026");
  });

  it("takes 24/12 for the coming one, and for the last one with a bias to the past", async () => {
    vi.setSystemTime(Date.parse("2026-12-26T12:00:00Z"));
    const { unmount } = render(<Due />);
    await type("24/12{Enter}");
    expect(field()).toHaveValue("24 December 2027");
    unmount();
    render(<Due bias="past" />);
    expect(line()).toHaveTextContent("Try 24 December or yesterday");
    await type("24/12{Enter}");
    expect(field()).toHaveValue("24 December 2026");
  });

  it("puts a reading within the limits first", async () => {
    render(<Due min="2026-12-24" max="2026-12-26" />);
    await type("next friday{Enter}");
    expect(field()).toHaveValue("25 December 2026");
  });

  it("reads a time, and words of your own", async () => {
    const onValueChange = vi.fn();
    render(
      <Due
        withTime
        onValueChange={onValueChange}
        parse={(text) => (text === "payday" ? "2026-12-31" : null)}
      />,
    );
    expect(line()?.textContent).toMatch(/^Try 24 December.* 15:00 or tomorrow$/);
    const user = await type("tomorrow at 3pm{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-25T15:00");
    expect(field().value).toMatch(/^25 December 2026.* 15:00$/);
    await user.clear(field());
    await user.keyboard("payday{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("2026-12-31T09:00");
  });

  it("is said once the typing rests", async () => {
    render(<Due />);
    await type("tomorrow");
    const spoken = document.querySelector("[data-slot=announcer]");
    expect(spoken).toBeEmptyDOMElement();
    act(() => vi.advanceTimersByTime(600));
    expect(spoken?.textContent).toMatch(/^Friday,? 25 December 2026$/);
    expect(field().getAttribute("aria-describedby")).toBe(line()?.id);
  });
});

describe("suggestions", () => {
  it("offers both readings of next friday, and the arrow keys choose", async () => {
    const onValueChange = vi.fn();
    render(<Due onValueChange={onValueChange} />);
    expect(field()).toHaveAttribute("role", "combobox");
    const user = await type("next friday");
    expect(options()).toHaveLength(2);
    expect(options()[0]).toMatch(/1 January 2027in 8 days$/);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(field()).toHaveValue("next friday");
    await user.keyboard("{Enter}");
    expect(onValueChange.mock.calls).toEqual([["2026-12-25"]]);
    expect(field()).toHaveValue("25 December 2026");
    expect(field()).toHaveFocus();
  });

  it("takes the marked one with Tab, and a pressed one", async () => {
    render(<Due />);
    const user = await type("next friday{ArrowDown}{ArrowDown}");
    await user.tab();
    expect(field()).toHaveValue("25 December 2026");
    await user.clear(field());
    await user.type(field(), "next friday");
    await user.click(screen.getAllByRole("option")[1] as HTMLElement);
    expect(field()).toHaveValue("25 December 2026");
  });

  it("has no list for one reading, and none at all without them", async () => {
    const { unmount } = render(<Due />);
    await type("tomorrow");
    expect(options()).toEqual([]);
    expect(field()).toHaveAttribute("aria-expanded", "false");
    unmount();
    render(<Due suggestions={false} />);
    expect(field()).toHaveAttribute("role", "textbox");
    expect(field()).not.toHaveAttribute("aria-expanded");
    await type("next friday");
    expect(options()).toEqual([]);
    expect(line()).toHaveTextContent("1 January 2027");
  });

  it("shuts with Escape, which never empties the field", async () => {
    render(<Due />);
    const user = await type("next friday{Escape}");
    await waitFor(() => expect(options()).toEqual([]));
    expect(field()).toHaveValue("next friday");
    await user.keyboard("{Escape}{Escape}");
    expect(field()).toHaveValue("next friday");
  });
});

describe("a text that can't be used", () => {
  it("stays as it was typed, gives null and is wrong with an example", async () => {
    const onValueChange = vi.fn();
    const onInvalid = vi.fn();
    render(<Due defaultValue="2026-12-31" onValueChange={onValueChange} onInvalid={onInvalid} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.clear(field());
    await user.keyboard("some day");
    expect(field()).not.toHaveAttribute("aria-invalid", "true");
    await user.tab();
    expect(field()).toHaveValue("some day");
    expect(onValueChange.mock.calls).toEqual([[null]]);
    expect(onInvalid.mock.calls).toEqual([["unreadable"]]);
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(field()).toHaveAccessibleDescription("Enter a date, such as 24 December or tomorrow.");
    await user.clear(field());
    await user.keyboard("tomorrow");
    expect(field()).not.toHaveAttribute("aria-invalid", "true");
  });

  it("says which dates are allowed", async () => {
    const onInvalid = vi.fn();
    render(<Due min="2026-12-28" onInvalid={onInvalid} />);
    await type("tomorrow{Enter}");
    expect(line()).toHaveTextContent("Enter 28 December 2026 or later.");
    expect(onInvalid.mock.calls).toEqual([["too-early"]]);
  });

  it("isn't judged while the window is away, or by the Enter of an input method", async () => {
    const onValueChange = vi.fn();
    render(<Due onValueChange={onValueChange} />);
    await type("tomorrow");
    // The page keeps the focus when its window loses it.
    fireEvent.blur(field());
    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("in a form", () => {
  it("sends the date with the second Enter", async () => {
    render(<Sent />);
    const user = await type("tomorrow{Enter}");
    expect(field()).toHaveValue("25 December 2026");
    expect(document.querySelector("output")).toBeEmptyDOMElement();
    await user.keyboard("{Enter}");
    expect(document.querySelector("output")).toHaveTextContent('[["due","2026-12-25"]]');
  });

  it("keeps the form back for a text it can't read, and for none when it is required", async () => {
    render(<Sent required />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(field()).toHaveFocus());
    expect(field()).toHaveAttribute("aria-invalid", "true");
    await user.keyboard("some day");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByTestId("error")).toHaveTextContent(
      "Enter a date, such as 24 December or tomorrow.",
    );
    expect(document.querySelector("output")).toBeEmptyDOMElement();
  });

  it("goes back to the start with it", async () => {
    render(<Sent defaultValue="2026-12-31" />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    expect(field()).toHaveValue("31 December 2026");
    await user.clear(field());
    await user.keyboard("some day");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(field()).toHaveValue("31 December 2026"));
  });
});

describe("the owner's value", () => {
  it("comes first, also while somebody types", async () => {
    render(<Owned />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.clear(field());
    await user.keyboard("some day{Enter}");
    expect(document.querySelector("output")).toHaveTextContent("null");
    expect(field()).toHaveValue("some day");
    await user.click(screen.getByRole("button", { name: "Other" }));
    expect(field()).toHaveValue("1 March 2027");
  });

  it("stays when the owner says no", async () => {
    render(<Owned refuse />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.clear(field());
    await user.keyboard("tomorrow{Enter}");
    expect(field()).toHaveValue("31 December 2026");
  });

  it("that is no date is an empty field", () => {
    render(<Due value="24/12/2026" />);
    expect(field()).toHaveValue("");
  });
});

it("is emptied by its button and by hand", async () => {
  const onValueChange = vi.fn();
  render(<Due defaultValue="2026-12-31" clearable onValueChange={onValueChange} />);
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await user.click(screen.getByRole("button", { name: "Clear" }));
  expect(onValueChange.mock.calls).toEqual([[null]]);
  expect(field()).toHaveValue("");
  await user.keyboard("tomorrow{Enter}");
  await user.clear(field());
  await user.tab();
  expect(onValueChange).toHaveBeenLastCalledWith(null);
  expect(field()).not.toHaveAttribute("aria-invalid", "true");
});

it("passes on refs and props, and takes your words", () => {
  const ref = createRef<HTMLInputElement>();
  render(
    <Due
      ref={ref}
      id="due"
      className="mine"
      placeholder="Any day"
      labels={{ example: (date, day) => `Zum Beispiel ${date} oder ${day}` }}
      locale="de-DE"
    />,
  );
  expect(ref.current).toBe(field());
  expect(field()).toHaveAttribute("id", "due");
  expect(field()).toHaveAttribute("placeholder", "Any day");
  expect(document.querySelector("[data-slot=date-text-input]")).toHaveClass("mine");
  expect(line()).toHaveTextContent("Zum Beispiel 24. Dezember oder morgen");
});

it("can only be read, or not used", () => {
  const { rerender } = render(<Due readOnly value="2026-12-31" />);
  expect(field()).toHaveAttribute("readonly");
  rerender(<Due disabled />);
  expect(field()).toBeDisabled();
  expect(line()).toBeEmptyDOMElement();
});

it("has no violations", async () => {
  vi.useRealTimers();
  const { container } = render(<Sent defaultValue="2026-12-31" clearable />);
  await expectNoA11yViolations(container);
});

it("hydrates without a difference", async () => {
  const page = <DateTextInput aria-label="Due" locale="en-GB" defaultValue="2026-12-31" />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  expect(container.querySelector("input")).toHaveValue("31 December 2026");
  document.body.append(container);
  const onRecoverableError = vi.fn();
  const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  act(() => root.unmount());
  container.remove();
});
