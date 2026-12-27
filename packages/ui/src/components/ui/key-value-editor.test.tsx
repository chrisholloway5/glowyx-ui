import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { readFormData } from "../../lib/form-data.js";
import { Button } from "./button.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  KeyValueEditor,
  type KeyValueEditorLabels,
  type KeyValueEditorProps,
  type KeyValuePair,
} from "./key-value-editor.js";

const eye = vi.hoisted(() => vi.fn(() => null));
// In the button of every secret: it says how often the rows are drawn.
vi.mock("../icons/slash-toggle-icons.js", () => ({ EyeToggleIcon: eye }));

const pair = (id: string, key: string, value = "", more: Partial<KeyValuePair> = {}) => ({
  id,
  key,
  value,
  ...more,
});
const two = [pair("a", "PORT", "3000"), pair("b", "HOST", "example.com")];

const names = () => screen.getAllByRole<HTMLInputElement>("textbox", { name: /^Name, row/ });
const nameOf = (row: number) =>
  screen.getByRole<HTMLInputElement>("textbox", { name: `Name, row ${row}` });
const valueIn = (name: string) => screen.getByLabelText<HTMLInputElement>(`Value of ${name}`);
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
/** What stands in the rows, the empty one at the end too. */
const shown = () =>
  names().map((name, row) => {
    const value = document.querySelectorAll<HTMLInputElement>("[data-slot=key-value-editor-value]")[
      row
    ];
    return [name.value, value?.querySelector<HTMLInputElement>("[data-part=value]")?.value];
  });
const dataOf = (form: HTMLElement) =>
  [...new FormData(form as HTMLFormElement)].map(([name, value]) => `${name}=${value}`);

/** Pastes into a field, and says whether the browser is left to do it. */
function pasteInto(field: HTMLElement, text: string): boolean {
  const event = createEvent.paste(field, { clipboardData: { getData: () => text } });
  fireEvent(field, event);
  return !event.defaultPrevented;
}

function Owned({
  start = two,
  onValueChange,
  ...props
}: KeyValueEditorProps & { start?: readonly KeyValuePair[] }) {
  const [value, setValue] = useState(start);
  return (
    <KeyValueEditor
      {...props}
      value={value}
      onValueChange={(next, details) => {
        onValueChange?.(next, details);
        // As a server or a form library would give it back.
        setValue(next.map((each) => ({ ...each })));
      }}
    />
  );
}

afterEach(() => {
  // React takes its own things away first: an open list of names is one of the body's children.
  cleanup();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe("KeyValueEditor", () => {
  it("has an empty row at the end, which becomes a pair with its first letter", async () => {
    const onValueChange = vi.fn();
    render(<KeyValueEditor aria-label="Variables" onValueChange={onValueChange} />);
    expect(shown()).toEqual([["", ""]]);
    const first = nameOf(1);
    await userEvent.type(first, "PORT");
    // The field that was typed in is still the same one, with another empty row below it.
    expect(nameOf(1)).toBe(first);
    expect(first).toHaveFocus();
    expect(shown()).toEqual([
      ["PORT", ""],
      ["", ""],
    ]);
    await userEvent.tab();
    expect(valueIn("PORT")).toHaveFocus();
    await userEvent.keyboard("3000");
    expect(onValueChange).toHaveBeenLastCalledWith([pair(expect.any(String), "PORT", "3000")], {
      reason: "edit",
    });
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Remove PORT" })).toHaveFocus();
    await userEvent.tab();
    expect(nameOf(2)).toHaveFocus();
  });

  it("makes an emptied row at the end the empty row again, and keeps the focus in it", async () => {
    const onValueChange = vi.fn();
    render(<KeyValueEditor aria-label="Variables" onValueChange={onValueChange} />);
    await userEvent.type(nameOf(1), "A");
    await userEvent.keyboard("{Backspace}");
    expect(shown()).toEqual([["", ""]]);
    expect(nameOf(1)).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith([], { reason: "edit" });
    await userEvent.keyboard("B");
    expect(shown()).toEqual([
      ["B", ""],
      ["", ""],
    ]);
  });

  it("keeps a pair that was emptied but isn't the last one among them", async () => {
    const onValueChange = vi.fn();
    render(
      <KeyValueEditor
        aria-label="Variables"
        defaultValue={[pair("a", "A", "1"), pair("b", "B", "2")]}
        onValueChange={onValueChange}
      />,
    );
    await userEvent.clear(valueIn("A"));
    await userEvent.clear(nameOf(1));
    // Only the row at the end becomes the empty row again; this one stays, with nothing in it.
    expect(onValueChange).toHaveBeenLastCalledWith([pair("a", "", ""), pair("b", "B", "2")], {
      reason: "edit",
    });
    expect(shown()).toEqual([
      ["", ""],
      ["B", "2"],
      ["", ""],
    ]);
    // It is still a pair of its own, and not the empty row that waits for the next one.
    expect(nameOf(1)).not.toHaveAttribute("placeholder");
    expect(nameOf(3)).toHaveAttribute("placeholder", "Name");
  });

  it("takes a whole .env file into any name, and one undo takes it back", async () => {
    const onValueChange = vi.fn();
    render(
      <KeyValueEditor aria-label="Variables" defaultValue={two} onValueChange={onValueChange} />,
    );
    nameOf(3).focus();
    const file = '# Server\nexport PORT=4000\nURL="https://example.com/?a=b"\nEMPTY=\nnonsense';
    expect(pasteInto(nameOf(3), file)).toBe(false);
    expect(shown()).toEqual([
      ["PORT", "4000"],
      ["HOST", "example.com"],
      ["URL", "https://example.com/?a=b"],
      ["EMPTY", ""],
      ["", ""],
    ]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange.mock.calls[0]?.[1]).toEqual({ reason: "paste" });
    expect(nameOf(3)).toHaveFocus();
    expect(screen.getByText("2 added, 1 updated, 1 line left out")).toBeVisible();

    // What was written since stays.
    await userEvent.type(valueIn("HOST"), "!");
    await press("Undo");
    expect(shown()).toEqual([
      ["PORT", "3000"],
      ["HOST", "example.com!"],
      ["", ""],
    ]);
    expect(nameOf(3)).toHaveFocus();
    expect(onValueChange.mock.lastCall?.[1]).toEqual({ reason: "undo" });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("takes Ctrl+Z for a paste right after it, and leaves it to the browser later", async () => {
    render(<KeyValueEditor aria-label="Variables" defaultValue={two} />);
    pasteInto(nameOf(3), "A=1\nB=2");
    expect(names()).toHaveLength(5);
    expect(fireEvent.keyDown(nameOf(3), { key: "z", ctrlKey: true })).toBe(false);
    expect(names()).toHaveLength(3);
    expect(fireEvent.keyDown(nameOf(3), { key: "z", ctrlKey: true })).toBe(true);

    pasteInto(nameOf(3), "A=1\nB=2");
    await userEvent.type(nameOf(3), "x");
    expect(fireEvent.keyDown(nameOf(3), { key: "z", metaKey: true })).toBe(true);
    expect(names()).toHaveLength(5);
  });

  it("takes a paste back with Ctrl and the Z of a Russian keyboard too", () => {
    render(<KeyValueEditor aria-label="Variables" defaultValue={two} />);
    pasteInto(nameOf(3), "A=1\nB=2");
    const key = { key: "я", code: "KeyZ" };
    expect(fireEvent.keyDown(nameOf(3), key)).toBe(true);
    expect(fireEvent.keyDown(nameOf(3), { ...key, ctrlKey: true })).toBe(false);
    expect(names()).toHaveLength(3);
  });

  it("fills a row with one pasted pair, and leaves a pasted word alone", () => {
    render(<KeyValueEditor aria-label="Variables" defaultValue={two} />);
    expect(pasteInto(nameOf(3), "TOKEN")).toBe(true);
    expect(pasteInto(nameOf(3), "TOKEN=abc")).toBe(false);
    expect(shown()[2]).toEqual(["TOKEN", "abc"]);
    // In the middle of a name it is a text like any other.
    nameOf(1).setSelectionRange(2, 2);
    expect(pasteInto(nameOf(1), "A=1")).toBe(true);
    nameOf(1).setSelectionRange(0, 4);
    expect(pasteInto(nameOf(1), "SOCKET=/tmp/a")).toBe(false);
    expect(shown()[0]).toEqual(["SOCKET", "/tmp/a"]);
    // Its name is in another row, which gets the value.
    nameOf(1).setSelectionRange(0, 6);
    pasteInto(nameOf(1), "HOST=example.org");
    expect(shown().slice(0, 2)).toEqual([
      ["SOCKET", "/tmp/a"],
      ["HOST", "example.org"],
    ]);
  });

  it("reads headers, whose names have no capitals, or nothing", () => {
    const { rerender } = render(
      <KeyValueEditor
        key="headers"
        aria-label="Headers"
        parse="headers"
        defaultValue={[pair("a", "Accept", "*/*")]}
      />,
    );
    pasteInto(nameOf(2), "accept: text/html\r\nX-Trace: a=b");
    expect(shown()).toEqual([
      ["Accept", "text/html"],
      ["X-Trace", "a=b"],
      ["", ""],
    ]);
    rerender(<KeyValueEditor key="none" aria-label="Headers" parse={false} />);
    expect(pasteInto(nameOf(1), "A=1\nB=2")).toBe(true);
  });

  it("keeps the lines of a value, whatever the field", async () => {
    const key = "-----BEGIN-----\nabc\n-----END-----";
    const onValueChange = vi.fn();
    const { rerender } = render(
      <KeyValueEditor
        aria-label="Variables"
        defaultValue={[pair("a", "KEY", "x")]}
        onValueChange={onValueChange}
      />,
    );
    valueIn("KEY").focus();
    valueIn("KEY").setSelectionRange(0, 1);
    pasteInto(valueIn("KEY"), `${key.replaceAll("\n", "\r\n")}\r\n`);
    const area = valueIn("KEY");
    expect(area.tagName).toBe("TEXTAREA");
    expect(area).toHaveValue(key);
    expect(area).toHaveFocus();
    expect(area.selectionStart).toBe(key.length);
    // Down to one line it is the same field, until somebody leaves it.
    fireEvent.change(area, { target: { value: "abc" } });
    expect(valueIn("KEY")).toBe(area);
    act(() => area.blur());
    expect(valueIn("KEY").tagName).toBe("INPUT");

    // As dots it can only be read, since an input would join the lines.
    rerender(
      <KeyValueEditor
        key="secret"
        aria-label="Variables"
        secrets="all"
        defaultValue={[pair("a", "KEY", key)]}
        name="env"
      />,
    );
    expect(valueIn("KEY")).toHaveAttribute("type", "password");
    expect(valueIn("KEY")).toHaveAttribute("readonly");
    expect(document.querySelector("input[name='env[0].value']")).toHaveValue(key);
    await press("Show value of KEY");
    expect(valueIn("KEY")).toHaveValue(key);
    expect(valueIn("KEY")).not.toHaveAttribute("readonly");
  });

  it("marks both of two rows with one name, once the name is left", async () => {
    render(<KeyValueEditor aria-label="Variables" defaultValue={two} />);
    const third = nameOf(3);
    await userEvent.type(third, " PORT ");
    expect(nameOf(1)).toBeValid();
    expect(third).not.toHaveAttribute("aria-invalid");
    await userEvent.tab();
    // The spaces at its ends are gone.
    expect(third).toHaveValue("PORT");
    for (const row of [1, 3]) {
      expect(nameOf(row)).toHaveAttribute("aria-invalid", "true");
      expect(nameOf(row)).toHaveAccessibleDescription("PORT is there twice");
    }
    expect(nameOf(2)).not.toHaveAttribute("aria-invalid");
    await userEvent.type(third, "S");
    await userEvent.tab();
    expect(screen.queryByText("PORT is there twice")).toBeNull();
  });

  it("waits with its message while a button is pressed, which would move away", async () => {
    render(<KeyValueEditor aria-label="Variables" defaultValue={two} />);
    await userEvent.type(nameOf(3), "PORT");
    const below = screen.getByRole("button", { name: "Remove HOST" });
    fireEvent.mouseDown(below);
    fireEvent.blur(nameOf(3), { relatedTarget: below });
    expect(screen.queryByText("PORT is there twice")).toBeNull();
    fireEvent.mouseUp(below);
    expect(screen.queryByText("PORT is there twice")).toBeNull();
    expect(await screen.findAllByText("PORT is there twice")).toHaveLength(2);
  });

  it("asks your own rule once the name is left, and for a name once the row is", async () => {
    const validateKey = vi.fn((key: string) => (/^\d/.test(key) ? "Begins with a digit" : null));
    render(<KeyValueEditor aria-label="Variables" validateKey={validateKey} />);
    await userEvent.type(nameOf(1), "1A");
    expect(screen.queryByText("Begins with a digit")).toBeNull();
    await userEvent.tab();
    expect(nameOf(1)).toHaveAccessibleDescription("Begins with a digit");

    // Somebody may begin with the value.
    await userEvent.type(screen.getByLabelText("Value of row 2"), "x");
    expect(screen.queryByText("Enter a name")).toBeNull();
    await userEvent.click(nameOf(1));
    expect(nameOf(2)).toHaveAccessibleDescription("Enter a name");
  });

  it("sends each pair that has something in it, by numbers without a gap", async () => {
    render(
      <form aria-label="Settings">
        <KeyValueEditor
          name="env"
          secrets="optional"
          defaultValue={[
            pair("a", "PORT", "3000"),
            pair("b", ""),
            pair("c", "TOKEN", "", { locked: true, secret: true }),
            pair("d", " KEY ", "k", { secret: true }),
          ]}
        />
      </form>,
    );
    const form = screen.getByRole("form");
    expect(dataOf(form)).toEqual([
      "env[0].key=PORT",
      "env[0].value=3000",
      "env[1].key=TOKEN",
      "env[1].id=c",
      "env[1].secret=true",
      "env[2].key=KEY",
      "env[2].value=k",
      "env[2].secret=true",
    ]);
    const data = readFormData(new FormData(form as HTMLFormElement), {
      arrays: ["env"],
      booleans: ["env[].secret"],
    });
    expect(data).toEqual({
      env: [
        { key: "PORT", value: "3000", secret: false },
        { key: "TOKEN", id: "c", secret: true },
        { key: "KEY", value: "k", secret: true },
      ],
    });
  });

  it("shows a value that the server keeps as set, and sends a new one only when there is one", async () => {
    const onValueChange = vi.fn();
    render(
      <form aria-label="Settings">
        <KeyValueEditor
          name="env"
          secrets="all"
          defaultValue={[pair("a", "TOKEN", "", { locked: true })]}
          onValueChange={onValueChange}
        />
      </form>,
    );
    const form = screen.getByRole("form");
    expect(form).toHaveTextContent("Value of TOKEN: Set");
    expect(screen.queryByLabelText("Value of TOKEN")).toBeNull();
    await press("Replace value of TOKEN");
    expect(valueIn("TOKEN")).toHaveFocus();
    expect(valueIn("TOKEN")).toHaveAttribute("type", "password");
    expect(dataOf(form)).toEqual(["env[0].key=TOKEN", "env[0].id=a"]);
    expect(onValueChange).not.toHaveBeenCalled();

    // Escape goes back, without closing a dialog around it.
    const onKeyDown = vi.fn();
    document.body.addEventListener("keydown", onKeyDown, { once: true });
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Replace value of TOKEN" })).toHaveFocus();

    await press("Replace value of TOKEN");
    await userEvent.keyboard("new");
    expect(dataOf(form)).toEqual(["env[0].key=TOKEN", "env[0].value=new"]);
    expect(valueIn("TOKEN")).toHaveFocus();
    await userEvent.clear(valueIn("TOKEN"));
    expect(valueIn("TOKEN")).toHaveFocus();
    expect(dataOf(form)).toEqual(["env[0].key=TOKEN", "env[0].id=a"]);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Replace value of TOKEN" })).toBeVisible();
  });

  it("shows one secret at a time, and lets people say what is one", async () => {
    render(
      <KeyValueEditor
        aria-label="Variables"
        secrets="optional"
        defaultValue={[
          pair("a", "A", "1", { secret: true }),
          pair("b", "B", "2", { secret: true }),
        ]}
      />,
    );
    expect(valueIn("A")).toHaveAttribute("type", "password");
    await press("Show value of A");
    expect(valueIn("A")).toHaveAttribute("type", "text");
    expect(valueIn("B")).toHaveAttribute("type", "password");
    await press("Hide value of A");
    expect(valueIn("A")).toHaveAttribute("type", "password");
    const lock = screen.getByRole("button", { name: "Keep B secret" });
    expect(lock).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(lock);
    expect(lock).toHaveAttribute("aria-pressed", "false");
    expect(valueIn("B")).toHaveAttribute("type", "text");
    expect(screen.queryByRole("button", { name: "Show value of B" })).toBeNull();
  });

  it("keeps the focus in the list when a row goes, and brings it back to its place", async () => {
    const onValueChange = vi.fn();
    render(
      <KeyValueEditor
        aria-label="Variables"
        defaultValue={[...two, pair("c", "C", "3")]}
        onValueChange={onValueChange}
      />,
    );
    await press("Remove HOST");
    expect(onValueChange).toHaveBeenLastCalledWith([two[0], pair("c", "C", "3")], {
      reason: "remove",
    });
    expect(screen.getByRole("button", { name: "Remove C" })).toHaveFocus();
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")[1]).toHaveTextContent("HOST removedUndo");
    await userEvent.type(valueIn("C"), "0");
    await press("Undo");
    expect(shown()).toEqual([
      ["PORT", "3000"],
      ["HOST", "example.com"],
      ["C", "30"],
      ["", ""],
    ]);
    expect(nameOf(2)).toHaveFocus();

    await press("Remove C");
    expect(screen.getByRole("button", { name: "Remove HOST" })).toHaveFocus();
    await press("Remove HOST");
    await press("Remove PORT");
    expect(nameOf(1)).toHaveFocus();
    expect(shown()).toEqual([["", ""]]);
    // The second click of two isn't meant for the row that has moved up.
    await press("Undo");
    fireEvent.click(screen.getByRole("button", { name: "Remove PORT" }), { detail: 2 });
    expect(shown()).toHaveLength(2);
  });

  it("says what has come and gone", () => {
    vi.useFakeTimers();
    try {
      render(<KeyValueEditor aria-label="Variables" defaultValue={two} />);
      const region = document.querySelector("[data-slot=announcer]");
      const said = () => {
        act(() => vi.advanceTimersByTime(700));
        return region?.textContent;
      };
      fireEvent.click(screen.getByRole("button", { name: "Remove PORT" }));
      expect(said()).toBe("PORT removed");
      fireEvent.click(screen.getByRole("button", { name: "Undo" }));
      expect(said()).toBe("PORT is back");
      pasteInto(nameOf(3), "A=1");
      expect(said()).toBe("1 added");
      fireEvent.click(screen.getByRole("button", { name: "Undo" }));
      expect(said()).toBe("Paste undone");
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops at the most there can be", async () => {
    render(<KeyValueEditor aria-label="Labels" max={3} defaultValue={two} />);
    pasteInto(nameOf(3), "A=1\nB=2\nPORT=1");
    expect(shown()).toEqual([
      ["PORT", "1"],
      ["HOST", "example.com"],
      ["A", "1"],
    ]);
    expect(screen.getByText("1 added, 1 updated, 1 line left out")).toBeVisible();
    expect(screen.getByText("3 at most")).toBeVisible();
    await press("Remove A");
    expect(screen.queryByText("3 at most")).toBeNull();
    expect(shown()).toHaveLength(3);
  });

  it("brings no row back into a list that is full again", async () => {
    render(<KeyValueEditor defaultValue={two} max={2} />);
    await press("Remove PORT");
    expect(screen.getByRole("button", { name: "Undo" })).toBeEnabled();
    await userEvent.type(nameOf(2), "USER");
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    await press("Remove USER");
    await press("Undo");
    expect(shown().map(([name]) => name)).toEqual(["HOST", "USER"]);
  });

  it("changes nothing by itself in a value from Windows", () => {
    const onValueChange = vi.fn();
    render(
      <KeyValueEditor
        defaultValue={[pair("a", "KEY", "one\r\ntwo"), pair("b", "OLD", "one\rtwo")]}
        onValueChange={onValueChange}
      />,
    );
    expect(valueIn("KEY")).toHaveValue("one\ntwo");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("asks the browser for no password of somebody's own", async () => {
    render(<KeyValueEditor defaultValue={two} secrets="all" />);
    expect(valueIn("PORT")).toHaveAttribute("autocomplete", "new-password");
    await press("Show value of PORT");
    expect(valueIn("PORT")).toHaveAttribute("autocomplete", "off");
  });

  it("can be controlled, and an owner can refuse a change", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<Owned aria-label="Variables" onValueChange={onValueChange} />);
    await userEvent.type(nameOf(3), "NEW");
    expect(nameOf(3)).toHaveFocus();
    expect(onValueChange).toHaveBeenCalledTimes(3);
    pasteInto(nameOf(4), "A=1\nB=2");
    await press("Undo");
    expect(shown()).toHaveLength(4);

    rerender(<KeyValueEditor key="held" aria-label="Variables" value={two} />);
    await press("Remove PORT");
    expect(shown()).toHaveLength(3);
    expect(screen.queryByText("PORT removed")).toBeNull();
    const third = nameOf(3);
    await userEvent.type(third, "x");
    expect(shown()[2]).toEqual(["", ""]);
  });

  it("forgets what could be undone when its owner shows another list", async () => {
    const { rerender } = render(<KeyValueEditor aria-label="Variables" value={two} />);
    const show = (value: readonly KeyValuePair[]) =>
      rerender(<KeyValueEditor aria-label="Variables" value={value} />);
    await press("Remove PORT");
    show(two.slice(1));
    expect(screen.getByText("PORT removed")).toBeVisible();
    show([pair("z", "OTHER")]);
    expect(screen.queryByText("PORT removed")).toBeNull();
  });

  it("goes back to where it began when its form resets", async () => {
    render(
      <form aria-label="Settings">
        <KeyValueEditor name="env" defaultValue={two} />
        <button type="reset">Reset</button>
      </form>,
    );
    pasteInto(nameOf(3), "PORT=1\nA=1");
    await press("Remove HOST");
    await press("Reset");
    expect(await screen.findByLabelText("Value of HOST")).toHaveValue("example.com");
    expect(shown()).toEqual([
      ["PORT", "3000"],
      ["HOST", "example.com"],
      ["", ""],
    ]);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("is one control of its Field, which holds the form back while a name is wrong", async () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <Form onSubmit={onSubmit}>
        <Field>
          <FieldLabel>Variables</FieldLabel>
          <KeyValueEditor name="env" defaultValue={two} suggestions={["PATH"]} />
          <FieldError />
        </Field>
        <Button type="submit">Save</Button>
      </Form>,
    );
    expect(screen.getByRole("group", { name: "Variables" })).toBeVisible();
    const third = screen.getByRole("combobox", { name: "Name, row 3" });
    await userEvent.type(third, "PORT");
    await userEvent.tab();
    await press("Save");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("combobox", { name: "Name, row 1" })).toHaveFocus();
    await userEvent.clear(third);
    await userEvent.type(third, "PATH");
    await userEvent.tab();
    await press("Save");
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("offers the names that no other row has", async () => {
    render(
      <KeyValueEditor
        aria-label="Headers"
        parse="headers"
        suggestions={["Accept", "Authorization", "Origin"]}
        defaultValue={[pair("a", "accept", "*/*")]}
      />,
    );
    const second = screen.getByRole("combobox", { name: "Name, row 2" });
    await userEvent.type(second, "a");
    const options = await screen.findAllByRole("option");
    expect(options.map(({ textContent }) => textContent)).toEqual(["Authorization"]);
    await userEvent.click(options[0] as HTMLElement);
    expect(second).toHaveValue("Authorization");
    expect(screen.getByRole("combobox", { name: "Name, row 3" })).toHaveValue("");
  });

  it("draws only the row that is written in", () => {
    const start = Array.from({ length: 200 }, (_, at) => pair(`p${at}`, `KEY_${at}`, `${at}`));
    // A new object with new functions at each render, as people write it.
    const labels = () => ({ show: (name: string) => `Show ${name}` });
    render(<Owned aria-label="Variables" secrets="all" start={start} labels={labels()} />);
    const draws = () => {
      const { length } = eye.mock.calls;
      eye.mockClear();
      return length;
    };
    expect(draws()).toBeGreaterThanOrEqual(200);
    fireEvent.change(valueIn("KEY_7"), { target: { value: "x" } });
    expect(valueIn("KEY_7")).toHaveValue("x");
    expect(draws()).toBe(1);
    fireEvent.change(nameOf(9), { target: { value: "OTHER" } });
    expect(draws()).toBe(1);
    act(() => nameOf(9).focus());
    act(() => nameOf(10).focus());
    expect(draws()).toBe(0);
  });

  it("can be read only, disabled and in other words", () => {
    const labels: Partial<KeyValueEditorLabels> = {
      none: "Keine",
      keyInRow: (label, row) => `${label} ${row}`,
    };
    const { rerender } = render(
      <KeyValueEditor aria-label="Variables" readOnly defaultValue={two} />,
    );
    expect(screen.queryAllByRole("button")).toEqual([]);
    expect(names()).toHaveLength(2);
    expect(nameOf(1)).toHaveAttribute("readonly");
    rerender(<KeyValueEditor key="empty" aria-label="Variables" readOnly labels={labels} />);
    expect(screen.getByText("Keine")).toBeVisible();
    rerender(
      <KeyValueEditor
        key="off"
        aria-label="Variables"
        disabled
        defaultValue={two}
        labels={labels}
        keyLabel="Variable"
      />,
    );
    expect(screen.getByRole("textbox", { name: "Variable 1" })).toBeDisabled();
    expect(screen.queryByRole("textbox", { name: "Variable 3" })).toBeNull();
    expect(screen.getByRole("button", { name: "Remove PORT" })).toBeDisabled();
  });

  it("hands its ref, its classes and the other props to the root", () => {
    const ref = createRef<HTMLDivElement>();
    const onKeyDown = vi.fn();
    render(
      <KeyValueEditor
        ref={ref}
        aria-label="Variables"
        id="env"
        className="mt-4"
        onKeyDown={onKeyDown}
      />,
    );
    expect(ref.current).toBe(screen.getByRole("group", { name: "Variables" }));
    expect(ref.current).toHaveAttribute("id", "env");
    expect(ref.current).toHaveClass("mt-4", "flex");
    fireEvent.keyDown(nameOf(1), { key: "a" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("hydrates without a word, and takes what was typed before", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = (
      <StrictMode>
        <KeyValueEditor aria-label="Variables" name="env" secrets="all" defaultValue={two} />
      </StrictMode>
    );
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = renderToString(page);
    const fields = box.querySelectorAll<HTMLInputElement>("[data-part=key],[data-part=value]");
    (fields[1] as HTMLInputElement).value = "4000";
    (fields[4] as HTMLInputElement).value = "NEW";
    const root = await act(async () => hydrateRoot(box, page));
    expect(shown()).toEqual([
      ["PORT", "4000"],
      ["HOST", "example.com"],
      ["NEW", ""],
      ["", ""],
    ]);
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
  });

  it("passes axe with all it can show", async () => {
    const { container } = render(
      <KeyValueEditor
        aria-label="Variables"
        secrets="optional"
        defaultValue={[
          ...two,
          pair("c", "PORT", "a\nb"),
          pair("d", "TOKEN", "", { locked: true }),
          pair("e", "KEY", "x", { secret: true }),
        ]}
      />,
    );
    pasteInto(nameOf(6), "A=1\nB=2");
    await expectNoA11yViolations(container);
  });
});

describe("pairs that can be switched off", () => {
  const change = vi.fn();
  afterEach(() => change.mockReset());
  const used = (name: string) => screen.getByRole("checkbox", { name: `Use ${name}` });

  it("has a checkbox before each pair, but none before the empty row", async () => {
    render(<Owned aria-label="Parameters" switches onValueChange={change} />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(used("PORT")).toBeChecked();
    await userEvent.click(used("PORT"));
    expect(used("PORT")).not.toBeChecked();
    expect(change).toHaveBeenLastCalledWith(
      [
        { id: "a", key: "PORT", value: "3000", off: true },
        { id: "b", key: "HOST", value: "example.com" },
      ],
      { reason: "edit" },
    );
    await userEvent.click(used("PORT"));
    expect(change.mock.lastCall?.[0][0]).toMatchObject({ off: false });
  });

  it("has none unless you ask for them, and then ignores `off`", () => {
    render(
      <KeyValueEditor
        aria-label="Variables"
        name="v"
        defaultValue={[pair("a", "A", "1", { off: true })]}
      />,
    );
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(document.querySelector("[name='v[0].off']")).toBeNull();
  });

  it("finds nothing wrong with the name of one that is off", async () => {
    render(
      <Owned
        aria-label="Headers"
        switches
        start={[pair("a", "PORT", "1"), pair("b", "PORT", "2")]}
      />,
    );
    expect(screen.getAllByText("PORT is there twice")).toHaveLength(2);
    await userEvent.click(screen.getAllByRole("checkbox", { name: "Use PORT" })[1] as HTMLElement);
    expect(screen.queryByText("PORT is there twice")).toBeNull();
  });

  it("tells a form which one is off, and sends nothing for the checkbox itself", () => {
    const { container } = render(
      <form>
        <KeyValueEditor
          aria-label="Parameters"
          name="q"
          switches
          defaultValue={[pair("a", "A", "1"), pair("b", "B", "2", { off: true })]}
        />
      </form>,
    );
    expect(dataOf(container.firstElementChild as HTMLElement)).toEqual([
      "q[0].key=A",
      "q[0].value=1",
      "q[1].key=B",
      "q[1].value=2",
      "q[1].off=true",
    ]);
  });

  it("can't be changed while the list is read-only or out of use", async () => {
    const { rerender } = render(
      <Owned aria-label="Parameters" switches readOnly onValueChange={change} />,
    );
    await userEvent.click(used("PORT"));
    rerender(<Owned aria-label="Parameters" switches disabled onValueChange={change} />);
    await userEvent.click(used("PORT"));
    expect(change).not.toHaveBeenCalled();
  });

  it("takes no name or message from the Field around the list", async () => {
    const { container } = render(
      <Field>
        <FieldLabel>Parameters</FieldLabel>
        <KeyValueEditor switches defaultValue={two} />
      </Field>,
    );
    expect(used("HOST")).toBeVisible();
    await expectNoA11yViolations(container);
  });
});

describe("names that may repeat", () => {
  it("says nothing about a name that is there twice, and adds all that is pasted", () => {
    render(<Owned aria-label="Parameters" repeats start={[pair("a", "tag", "1")]} />);
    pasteInto(nameOf(2), "tag=2\ntag=3");
    expect(shown()).toEqual([
      ["tag", "1"],
      ["tag", "2"],
      ["tag", "3"],
      ["", ""],
    ]);
    expect(screen.queryByText("tag is there twice")).toBeNull();
  });
});
