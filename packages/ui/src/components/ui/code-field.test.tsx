import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { CodeField, type CodeFieldProps, jsonRules } from "./code-field.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

const area = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Settings" });
const all = (slot: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot=${slot}]`)];
const Settings = (props: CodeFieldProps) => <CodeField aria-label="Settings" {...props} />;
/** A press in the text, and a selection. */
const select = (start: number, end = start) => {
  fireEvent.pointerDown(area());
  area().focus();
  area().setSelectionRange(start, end);
};
const selection = () => [area().selectionStart, area().selectionEnd];

afterEach(() => {
  vi.useRealTimers();
});

describe("CodeField", () => {
  it("is a textarea with its text, its numbers and no help with spelling", async () => {
    const { container } = render(<Settings defaultValue={"a\nb\n"} name="settings" />);
    expect(area()).toHaveValue("a\nb\n");
    expect(area()).toHaveAttribute("spellcheck", "false");
    expect(all("code-field-number").map((each) => each.textContent)).toEqual(["1", "2", "3"]);
    expect(all("code-field-lines")[0]).toHaveAttribute("aria-hidden", "true");
    expect(area()).toHaveAccessibleDescription(
      "Tab indents while you write. Press Escape, then Tab to leave.",
    );
    await expectNoA11yViolations(container);
  });

  it("is on the page before the scripts are, with what is wrong", () => {
    const html = renderToString(<Settings defaultValue="[1 2]" {...jsonRules} />);
    expect(html).toContain("[1 2]");
    expect(html).toContain("Line 1: a comma is missing");
  });

  it("keeps the text of its owner, and one that refuses changes", async () => {
    const onValueChange = vi.fn();
    render(<Settings value="a" onValueChange={onValueChange} />);
    await userEvent.type(area(), "b");
    expect(onValueChange).toHaveBeenLastCalledWith("ab");
    expect(area()).toHaveValue("a");
  });

  it("counts the lines of a text from Windows as the browser does", () => {
    render(<Settings defaultValue={"a\r\nb"} />);
    expect(area()).toHaveValue("a\nb");
    expect(all("code-field-line")).toHaveLength(2);
  });

  it("can be read to its end while it is disabled", async () => {
    const { container } = render(
      <Field>
        <FieldLabel>Settings</FieldLabel>
        <CodeField disabled defaultValue="a" />
      </Field>,
    );
    expect(area()).toBeDisabled();
    expect(screen.getByRole("group", { name: "Settings" })).toHaveAttribute("tabindex", "0");
    await expectNoA11yViolations(container);
  });

  it("goes back to its first text with its form", async () => {
    render(
      <form aria-label="Form">
        <Settings defaultValue="a" />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.type(area(), "b");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(area()).toHaveValue("a"));
  });
});

describe("CodeField's keys", () => {
  it("adds spaces up to the next stop with Tab", async () => {
    render(<Settings defaultValue="abc" tabSize={4} />);
    select(1);
    await userEvent.keyboard("{Tab}");
    expect(area()).toHaveValue("a   bc");
    expect(selection()).toEqual([4, 4]);
    expect(area()).toHaveFocus();
  });

  it("moves several lines with Tab and Shift+Tab, and keeps them selected", async () => {
    render(<Settings defaultValue={"a\n\nb\nc"} />);
    select(0, 5);
    await userEvent.keyboard("{Tab}");
    expect(area()).toHaveValue("  a\n\n  b\nc");
    expect(selection()).toEqual([0, 9]);
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(area()).toHaveValue("a\n\nb\nc");
    expect(selection()).toEqual([0, 5]);
    expect(area()).toHaveFocus();
  });

  it("goes on with tabs in a text that has them", async () => {
    render(<Settings defaultValue={"a\n\tb"} />);
    select(0);
    await userEvent.keyboard("{Tab}");
    expect(area()).toHaveValue("\ta\n\tb");
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(area()).toHaveValue("a\n\tb");
  });

  it("lets those through who only come by", async () => {
    render(
      <>
        <Settings />
        <button type="button">Next</button>
      </>,
    );
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    await userEvent.tab({ shift: true });
    await userEvent.tab({ shift: true });
    expect(document.body).toHaveFocus();
    expect(area()).toHaveValue("");
  });

  it("leaves with Escape and then Tab, and says so", async () => {
    render(
      <>
        <Settings />
        <button type="button">Next</button>
      </>,
    );
    await userEvent.type(area(), "a{Tab}");
    expect(all("code-field-hint")[0]).toHaveTextContent("Press Escape, then Tab to leave.");
    await userEvent.keyboard("{Escape}{Tab}");
    expect(screen.getByRole("button", { name: "Next" })).toHaveFocus();
    expect(area()).toHaveValue("a ");
    expect(all("code-field-hint")).toHaveLength(0);
  });

  it("forgets the Escape once something is typed", async () => {
    render(<Settings />);
    await userEvent.type(area(), "{Escape}a{Tab}");
    expect(area()).toHaveFocus();
    expect(area()).toHaveValue("a ");
  });

  it("keeps the first Escape from a dialog around it, and not the second", async () => {
    const onEscape = vi.fn();
    document.addEventListener("keydown", onEscape);
    render(<Settings />);
    await userEvent.type(area(), "{Escape}");
    expect(onEscape).not.toHaveBeenCalled();
    await userEvent.keyboard("{Escape}");
    expect(onEscape).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", onEscape);
  });

  it("keeps the indent with Enter", async () => {
    render(<Settings defaultValue="  a" />);
    select(3);
    await userEvent.keyboard("{Enter}");
    expect(area()).toHaveValue("  a\n  ");
    expect(selection()).toEqual([6, 6]);
  });

  it("lets Tab through when it is read-only", async () => {
    render(<Settings readOnly defaultValue="a" />);
    await userEvent.tab();
    expect(area()).toHaveFocus();
    expect(area()).not.toHaveAccessibleDescription();
    await userEvent.tab();
    expect(area()).not.toHaveFocus();
    expect(area()).toHaveValue("a");
  });
});

describe("CodeField's checks", () => {
  it("checks after a pause, marks the line and reads the first problem", () => {
    vi.useFakeTimers();
    render(<Settings {...jsonRules} />);
    fireEvent.change(area(), { target: { value: '{\n  "a": 1\n  "b": 2\n}' } });
    act(() => vi.advanceTimersByTime(400));
    expect(area()).not.toHaveAttribute("aria-invalid");
    act(() => vi.advanceTimersByTime(200));
    expect(area()).toHaveAttribute("aria-invalid", "true");
    expect(area()).toHaveAccessibleDescription(
      "Line 2: a comma is missing Tab indents while you write. Press Escape, then Tab to leave.",
    );
    expect(all("code-field-line").map((line) => line.dataset.wrong)).toEqual([
      undefined,
      "",
      undefined,
      undefined,
    ]);
    expect(all("code-field-mark")[0]).toHaveTextContent("1");
    act(() => vi.advanceTimersByTime(600));
    expect(screen.getByRole("status")).toHaveTextContent("Line 2: a comma is missing");
  });

  it("finds the place at once where something is missing behind a very long word", () => {
    const began = performance.now();
    render(<Settings {...jsonRules} defaultValue={`["${"a".repeat(100_000)}"`} />);
    expect(all("code-field-mark")[0]?.textContent).toBe('"');
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("goes to a problem at a press", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    render(<Settings {...jsonRules} defaultValue={'[\n  "a",\n  b\n]'} />);
    await userEvent.click(
      screen.getByRole("button", {
        name: "Line 3: this word isn't a value; text needs double quotes",
      }),
    );
    expect(area()).toHaveFocus();
    expect(selection()).toEqual([11, 11]);
  });

  it("lets the form through once its owner has mended a text that was read-only", () => {
    vi.useFakeTimers();
    const form = (value: string, readOnly = false) => (
      <form aria-label="Service">
        <CodeField aria-label="Settings" {...jsonRules} value={value} readOnly={readOnly} />
      </form>
    );
    const { rerender } = render(form("{"));
    const wait = () => act(() => vi.advanceTimersByTime(1000));
    const isValid = () => screen.getByRole<HTMLFormElement>("form").checkValidity();
    wait();
    expect(isValid()).toBe(false);
    rerender(form("{}", true));
    wait();
    rerender(form("{}"));
    wait();
    expect(isValid()).toBe(true);
  });

  it("goes to the beginning for a problem that counts from 0", async () => {
    render(
      <Settings
        defaultValue={"a\nb"}
        validate={() => [{ line: 0, column: 0, message: "nothing works" }]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Line 0: nothing works" }));
    expect(area()).toHaveFocus();
    expect(selection()).toEqual([0, 0]);
  });

  it("lists five problems and counts the others", () => {
    const validate = (text: string) =>
      text.split("\n").map((_, i) => ({ line: i + 1, message: "is wrong" }));
    render(<Settings validate={validate} defaultValue={"\n".repeat(7)} />);
    expect(screen.getAllByRole("button")).toHaveLength(5);
    expect(screen.getByText("3 more")).toBeInTheDocument();
    expect(all("code-field-line").filter((line) => "wrong" in line.dataset)).toHaveLength(8);
  });

  it("holds back a form with a text that is wrong, and lets one that is right through", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Field name="settings">
          <FieldLabel>Settings</FieldLabel>
          <CodeField {...jsonRules} />
          <FieldDescription>As JSON.</FieldDescription>
          <FieldError />
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    await userEvent.click(area());
    await userEvent.paste("[1 2]");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(area()).toHaveAccessibleDescription(/As JSON\..*Line 1: a comma is missing/);
    await userEvent.clear(area());
    await userEvent.paste("[1, 2]");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({ settings: "[1, 2]" });
  });
});

describe("CodeField's tidying", () => {
  it("tidies on leaving, and leaves a wrong text alone", async () => {
    render(<Settings {...jsonRules} />);
    await userEvent.click(area());
    await userEvent.paste('{"a":[1,{}]}');
    await userEvent.keyboard("{Escape}{Tab}");
    expect(area()).toHaveValue('{\n  "a": [\n    1,\n    {}\n  ]\n}');
    await userEvent.clear(area());
    await userEvent.paste('{"a":[1,{}}');
    await userEvent.keyboard("{Escape}{Tab}");
    expect(area()).toHaveValue('{"a":[1,{}}');
    expect(area()).toBeInvalid();
  });

  it("waits until a press elsewhere is over", async () => {
    render(<Settings {...jsonRules} />);
    const user = userEvent.setup();
    await user.click(area());
    await user.paste("[1]");
    await user.pointer({ keys: "[MouseLeft>]", target: document.body });
    expect(area()).not.toHaveFocus();
    expect(area()).toHaveValue("[1]");
    await user.pointer({ keys: "[/MouseLeft]", target: document.body });
    await waitFor(() => expect(area()).toHaveValue("[\n  1\n]"));
  });
});

const Mirror = () => {
  const [text, setText] = useState("ab");
  return (
    <Settings
      value={text}
      onValueChange={setText}
      highlight={(now) => <b data-testid="colour">{now}</b>}
    />
  );
};

describe("CodeField's colours", () => {
  it("draws the text of the app's own colouring behind the letters", async () => {
    render(<Mirror />);
    await userEvent.type(area(), "c");
    expect(screen.getByTestId("colour")).toHaveTextContent("abc");
    expect(area()).toHaveClass("text-transparent");
  });

  it.each([
    ["letters that join", "مرحبا"],
    ["a very long text", "a".repeat(100_001)],
  ])("draws none for %s", (_, text) => {
    const highlight = vi.fn();
    render(<Settings defaultValue={text} highlight={highlight} lineNumbers={false} />);
    expect(highlight).not.toHaveBeenCalled();
    expect(area()).not.toHaveClass("text-transparent");
  });
});

describe("jsonRules", () => {
  it.each([
    ["", undefined],
    ['{"a": [1, -2.5e3, true, null, "\\u00e9 }"], "b": {}}', undefined],
    ["[1 2]", [1, 3, "comma-missing"]],
    ['{"a": 1,\n}', [1, 8, "comma-extra"]],
    ['{"a" 1}', [1, 5, "colon-missing"]],
    ['{"a": }', [1, 6, "value-missing"]],
    ["[1,,2]", [1, 4, "value-missing"]],
    ["{a: 1}", [1, 2, "name-unquoted"]],
    ["{1: 1}", [1, 2, "name-unquoted"]],
    ["{,}", [1, 2, "name-missing"]],
    ["['a']", [1, 2, "single-quotes"]],
    ['["a]\n', [1, 2, "string-open"]],
    ['["\\x"]', [1, 2, "string-escape"]],
    ["[1] // one", [1, 5, "after-end"]],
    ["[ // one\n1]", [1, 3, "comment"]],
    ["[01]", [1, 2, "number"]],
    ["[yes]", [1, 2, "word"]],
    ['{\n"a": [1\n', [2, 8, "bracket-missing"]],
    ["{", [1, 2, "brace-missing"]],
    ["[1}", [1, 3, "wrong-bracket"]],
    ["[1;]", [1, 3, "unexpected"]],
  ])("reads %j", (text, expected) => {
    const [first] = jsonRules.validate(text);
    expect(first && [first.line, first.column, first.code]).toEqual(expected);
  });

  it("finds something wrong exactly where JSON.parse does", () => {
    const pieces = ["{", "}", "[", "]", ",", ":", '"a"', "1", "x", " "];
    let seed = 7;
    for (let round = 0; round < 3000; round++) {
      let text = "";
      for (let i = 0; i < 1 + (round % 7); i++) {
        seed = (seed * 48271) % 2147483647;
        text += pieces[seed % pieces.length];
      }
      if (!text.trim()) continue;
      let right = true;
      try {
        JSON.parse(text);
      } catch {
        right = false;
      }
      expect([text, jsonRules.validate(text).length === 0]).toEqual([text, right]);
    }
  });

  it("tidies as JSON.stringify does, and changes no number and no text", () => {
    const data = { a: [1, { b: "{,}" }, []], c: {}, d: [[true]] };
    expect(jsonRules.format(JSON.stringify(data))).toBe(JSON.stringify(data, null, 2));
    expect(jsonRules.format(JSON.stringify(data), 4)).toBe(JSON.stringify(data, null, 4));
    expect(jsonRules.format("[12345678901234567890, 1.0, 1e999]")).toBe(
      "[\n  12345678901234567890,\n  1.0,\n  1e999\n]",
    );
  });

  it("takes the control characters that JSON allows, and no others", () => {
    expect(jsonRules.validate('"\u007f\u0085"')).toEqual([]);
    expect(jsonRules.validate('"\u001f"')).toMatchObject([{ code: "string-escape" }]);
  });

  it("reads what is nested very deeply", () => {
    expect(jsonRules.validate("[".repeat(20_000))).toMatchObject([{ code: "bracket-missing" }]);
  });
});
