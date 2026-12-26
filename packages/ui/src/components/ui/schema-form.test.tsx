import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { Button } from "./button.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import {
  type FormFieldSpec,
  type FormSpec,
  SchemaForm,
  type SchemaFormControlProps,
  SchemaFormFields,
  type SchemaFormProps,
} from "./schema-form.js";

const contact: FormSpec = [
  { name: "name", label: "Name", required: true },
  { name: "note", label: "Note", kind: "textarea" },
];
const gift: FormSpec = [
  { name: "gift", label: "It is a gift", kind: "checkbox" },
  {
    name: "card",
    label: "Text of the card",
    required: true,
    showIf: {
      id: "q",
      combinator: "and",
      rules: [{ id: "1", field: "gift", operator: "is", value: true }],
    },
  },
];
const letters = ["a", "b", "c", "d", "e"];

const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));
const box = (name: string | RegExp) => screen.getByRole("textbox", { name });
const setup = (props: Partial<SchemaFormProps> & { fields: FormSpec }) => {
  const onSubmit = vi.fn<NonNullable<SchemaFormProps["onSubmit"]>>();
  const view = render(<SchemaForm onSubmit={onSubmit} {...props} />);
  return { onSubmit, sent: () => onSubmit.mock.lastCall?.[0], ...view };
};

/** The name of the field, its value and whether it is wrong, as a control of one's own sees them. */
const Code = ({ name, value, onValueChange, ...props }: SchemaFormControlProps) => (
  <button
    type="button"
    data-testid="code"
    aria-invalid={props["aria-invalid"]}
    onClick={() => onValueChange("42")}
  >
    {`${name}: ${value}`}
  </button>
);

afterEach(() => vi.restoreAllMocks());

describe("what it sends", () => {
  it("sends the value of every built-in kind in its own type", async () => {
    const { sent } = setup({
      fields: [
        { name: "text", label: "Text" },
        { name: "email", label: "Email", kind: "email" },
        { name: "area", label: "Area", kind: "textarea" },
        { name: "number", label: "Number", kind: "number" },
        { name: "select", label: "Select", kind: "select", options: ["x", "y"] },
        { name: "radio", label: "Radio", kind: "radio", options: ["r1", "r2"] },
        { name: "tick", label: "Tick", kind: "checkbox" },
        { name: "switch", label: "Switch", kind: "switch" },
        { name: "ticks", label: "Ticks", kind: "checkboxes", options: ["t1", "t2", "t3"] },
      ],
    });
    const user = userEvent.setup();
    await user.type(box(/^Text/), "one");
    await user.type(box(/^Email/), "a@example.com");
    await user.type(box(/^Area/), "two");
    await user.type(box(/^Number/), "3");
    await user.selectOptions(screen.getByRole("combobox", { name: /Select/ }), "y");
    await user.click(screen.getByRole("radio", { name: "r2" }));
    await user.click(screen.getByRole("checkbox", { name: "Tick" }));
    await user.click(screen.getByRole("switch", { name: "Switch" }));
    await user.click(screen.getByRole("checkbox", { name: "t3" }));
    await user.click(screen.getByRole("checkbox", { name: "t1" }));
    await save();
    expect(sent()).toEqual({
      ...{ text: "one", email: "a@example.com", area: "two", number: 3, select: "y" },
      ...{ radio: "r2", tick: true, switch: true, ticks: ["t1", "t3"] },
    });
  });

  it("hands back what belongs to no field, and begins with the defaults", async () => {
    const { sent } = setup({
      fields: [{ name: "name", label: "Name", defaultValue: "Ada" }, ...gift],
      defaultValues: { id: 7, gift: false },
    });
    await save();
    expect(sent()).toEqual({ id: 7, name: "Ada", gift: false });
  });

  it("keeps both answers when two controls report before React draws again", async () => {
    const report: Record<string, (value: string) => void> = {};
    const { sent } = setup({
      fields: [
        { name: "street", label: "Street", kind: "lookup" },
        { name: "town", label: "Town", kind: "lookup" },
      ],
      controls: {
        lookup: ({ name, onValueChange }) => {
          report[name] = onValueChange;
          return null;
        },
      },
    });
    act(() => {
      report.street?.("Elm Road");
      report.town?.("Leeds");
    });
    await save();
    expect(sent()).toEqual({ street: "Elm Road", town: "Leeds" });
  });

  it("sends what was typed and chosen before React woke the page", async () => {
    const onSubmit = vi.fn<NonNullable<SchemaFormProps["onSubmit"]>>();
    const onValuesChange = vi.fn();
    const page = (
      <SchemaForm
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "note", label: "Note", kind: "textarea" },
          { name: "seats", label: "Seats", kind: "number" },
          { name: "plan", label: "Plan", kind: "select", options: ["Free", "Pro"] },
          { name: "city", label: "City" },
        ]}
        defaultValues={{ note: "One\r\nTwo", city: "Bergen" }}
        onSubmit={onSubmit}
        onValuesChange={onValuesChange}
      />
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    onTestFinished(() => container.remove());
    const user = userEvent.setup();
    await user.type(box(/^Name/), "Ines");
    await user.type(box("Seats"), "12");
    await user.selectOptions(screen.getByRole("combobox"), "Pro");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(container, page));
    onTestFinished(() => act(() => root.unmount()));
    expect(consoleError).not.toHaveBeenCalled();
    // Of the fields that nobody touched it says nothing.
    expect(onValuesChange.mock.calls.map(([, { name }]) => name)).toEqual([
      "name",
      "seats",
      "plan",
    ]);
    await save();
    const answers = { name: "Ines", seats: 12, plan: "Pro", city: "Bergen", note: "One\r\nTwo" };
    expect(onSubmit.mock.lastCall?.[0]).toEqual(answers);
  });

  it("sends nothing while a field is empty that must not be, and goes to it", async () => {
    const { onSubmit } = setup({ fields: contact });
    await save();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box(/^Name/)).toHaveFocus();
    expect(box(/^Name/)).toBeInvalid();
  });

  it("loads while the promise is on its way, and puts a server's errors at their fields", async () => {
    let answer = (_: object) => {};
    const { onSubmit } = setup({
      fields: contact,
      defaultValues: { name: "Ada" },
      onSubmit: () => new Promise((resolve) => (answer = resolve as typeof answer)),
    });
    await save();
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("aria-busy", "true");
    await act(async () =>
      answer({ ok: false, errors: { name: "Taken.", vat: "We need a VAT number." } }),
    );
    expect(screen.getByRole("button", { name: "Save" })).not.toHaveAttribute("aria-busy");
    expect(box(/^Name/)).toHaveAccessibleDescription("Taken.");
    // No field has this one.
    expect(screen.getByRole("alert")).toHaveTextContent("We need a VAT number.");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("after a refusal", () => {
  it("forgets what the server said when the form is reset", async () => {
    setup({
      fields: contact,
      defaultValues: { name: "Ada" },
      actions: <Button type="reset">Undo</Button>,
      onSubmit: async () => ({ ok: false, message: "Closed.", errors: { name: "Taken." } }),
    });
    await save();
    expect(await screen.findByText("Taken.")).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("Closed.");
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(screen.queryByText("Taken.")).toBeNull());
    expect(screen.queryByText("Closed.")).toBeNull();
    expect(box(/^Name/)).toBeValid();
  });

  it("says in your words that it failed without a reason", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    setup({
      fields: contact,
      defaultValues: { name: "Ada" },
      labels: { failed: "Das ging nicht." },
      onSubmit: () => Promise.reject(new Error("no network")),
    });
    await save();
    expect(await screen.findByText("Das ging nicht.")).toBeVisible();
  });
});

describe("checks", () => {
  it("wants a tick in a required group, whatever its least number says", async () => {
    const { onSubmit } = setup({
      fields: [
        { name: "t", label: "T", kind: "checkboxes", options: letters, min: 0, required: true },
      ],
    });
    await save();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Tick at least 1.")).toBeVisible();
  });

  it("counts the ticks of a group", async () => {
    const { onSubmit } = setup({
      fields: [
        { name: "t", label: "Topics", kind: "checkboxes", options: letters, min: 2, max: 3 },
      ],
    });
    const tick = (name: string) => userEvent.click(screen.getByRole("checkbox", { name }));
    await tick("a");
    await save();
    expect(screen.getByText("Tick at least 2.")).toBeVisible();
    for (const letter of ["b", "c", "d"]) await tick(letter);
    expect(screen.getByText("Tick no more than 3.")).toBeVisible();
    expect(onSubmit).not.toHaveBeenCalled();
    await tick("d");
    await save();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("says in the list's own words what a pattern wants, and survives a broken one", async () => {
    const { onSubmit } = setup({
      fields: [
        { name: "zip", label: "Postcode", pattern: "\\d{4}", patternMessage: "Four digits." },
        { name: "odd", label: "Odd", pattern: "(", patternMessage: "Never said." },
      ],
      defaultValues: { zip: "12", odd: "x" },
    });
    await save();
    expect(screen.getByText("Four digits.")).toBeVisible();
    expect(screen.queryByText("Never said.")).toBeNull();
    await userEvent.type(box(/Postcode/), "34");
    await save();
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});

describe("conditions", () => {
  it("neither checks nor sends a hidden field, and keeps what was typed in it", async () => {
    const { onSubmit, sent } = setup({ fields: gift });
    await save();
    expect(sent()).toEqual({ gift: false });

    const tick = screen.getByRole("checkbox", { name: "It is a gift" });
    await userEvent.click(tick);
    await save();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await userEvent.type(await screen.findByRole("textbox", { name: /card/ }), "Dear Ada");
    await userEvent.click(tick);
    await save();
    expect(sent()).toEqual({ gift: false });

    await userEvent.click(tick);
    await save();
    expect(sent()).toEqual({ gift: true, card: "Dear Ada" });
  });

  it("draws no title above nothing", () => {
    const fields = [gift[0] as FormFieldSpec, { title: "Card", fields: [gift[1]] }] as FormSpec;
    const { rerender } = render(<SchemaForm fields={fields} values={{ gift: false }} />);
    const section = () => screen.getByText("Card").closest("section");
    expect(section()?.className).toContain(":hidden");
    rerender(<SchemaForm fields={fields} values={{ gift: true }} />);
    expect(section()?.className).not.toContain(":hidden");
  });
});

describe("controls of one's own", () => {
  it("gives them name, value and error, and the props of the list", async () => {
    const { sent } = setup({
      controls: { code: Code },
      fields: [{ name: "pin", label: "Pin", kind: "code" }],
      errors: { pin: "Wrong." },
    });
    expect(screen.getByTestId("code")).toHaveTextContent("pin: null");
    expect(screen.getByTestId("code")).toHaveAttribute("aria-invalid", "true");
    await userEvent.click(screen.getByTestId("code"));
    expect(screen.getByTestId("code")).toHaveTextContent("pin: 42");
    await save();
    expect(sent()).toEqual({ pin: "42" });
  });

  it("draws a text field for a kind that nobody knows, and says so once", async () => {
    const warn = vi.spyOn(console, "warn").mockReturnValue();
    const { sent } = setup({ fields: [{ name: "x", label: "Odd", kind: "constructor" }] });
    await userEvent.type(box(/Odd/), "ok");
    await save();
    expect(sent()).toEqual({ x: "ok" });
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain('"constructor"');
  });

  it("brings no code for dates, phone numbers or popups by itself", () => {
    const seen = new Set<string>();
    const visit = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const source = readFileSync(file, "utf8");
      for (const [, path] of source.matchAll(/^(?:import|\} from|export).*?"(\.[^"]+)\.js"/gm)) {
        const found = [".tsx", ".ts"]
          .map((ending) => join(dirname(file), `${path}${ending}`))
          .find(existsSync);
        if (found) visit(found);
      }
    };
    visit(join(import.meta.dirname, "schema-form.tsx"));
    const files = [...seen].map((file) => file.replaceAll("\\", "/"));
    expect(files.some((file) => file.endsWith("ui/number-field.tsx"))).toBe(true);
    expect(files.filter((file) => /date-|phone|calendar|\/select|popover|menu/.test(file))).toEqual(
      [],
    );
  });
});

describe("the list and the values", () => {
  it("keeps what was typed when the list changes", async () => {
    const { rerender } = render(<SchemaForm fields={contact} />);
    await userEvent.type(box(/^Name/), "Ada");
    const name = contact[0] as FormFieldSpec;
    rerender(<SchemaForm fields={[{ title: "You", fields: [{ ...name, label: "Full name" }] }]} />);
    expect(box(/^Full name/)).toHaveValue("Ada");
    rerender(<SchemaForm fields={[]} />);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<SchemaForm fields={contact} />);
    expect(box(/^Name/)).toHaveValue("Ada");
  });

  it("can be controlled, and names what changed", async () => {
    const onValuesChange = vi.fn();
    render(<SchemaForm fields={contact} values={{ name: "A" }} onValuesChange={onValuesChange} />);
    await userEvent.type(box(/^Name/), "b");
    expect(onValuesChange).toHaveBeenLastCalledWith({ name: "Ab", note: "" }, { name: "name" });
    expect(box(/^Name/)).toHaveValue("A");
  });

  it("goes back to its defaults when the form is reset", async () => {
    render(
      <SchemaForm
        fields={[...contact, { name: "news", label: "News", kind: "switch" }]}
        defaultValues={{ name: "Ada" }}
        actions={<Button type="reset">Undo</Button>}
      />,
    );
    await userEvent.type(box(/^Name/), " L.");
    await userEvent.click(screen.getByRole("switch"));
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    await waitFor(() => expect(box(/^Name/)).toHaveValue("Ada"));
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("draws its fields in a form of yours, whose data has them", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Input name="own" aria-label="Own" defaultValue="1" />
        <SchemaFormFields fields={gift} defaultValues={{ gift: true, card: "Hello" }} />
        <Button type="submit">Save</Button>
      </Form>,
    );
    await save();
    expect(onFormSubmit.mock.lastCall?.[0]).toMatchObject({ gift: true, card: "Hello" });
    const data = new FormData(document.querySelector("form") as HTMLFormElement);
    expect(Object.fromEntries(data)).toEqual({ own: "1", gift: "on", card: "Hello" });
  });
});

describe("how it reads", () => {
  it("draws a choice as radio buttons up to four options, and as a select from five on", () => {
    const choice = (options: string[]) => (
      <SchemaForm fields={[{ name: "c", label: "Choice", kind: "choice", options }]} />
    );
    const { rerender } = render(choice(letters.slice(0, 4)));
    expect(
      within(screen.getByRole("radiogroup", { name: /Choice/ })).getAllByRole("radio"),
    ).toHaveLength(4);
    rerender(choice(letters));
    expect(screen.getByRole("combobox", { name: /Choice/ })).toBeVisible();
  });

  it("marks the rarer kind, in words", () => {
    const { rerender } = render(<SchemaForm fields={contact} />);
    expect(screen.getByRole("textbox", { name: "Note (optional)" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Name" })).toBeRequired();
    rerender(<SchemaForm fields={[...contact, { name: "x", label: "X" }]} />);
    expect(box(/Name.*required/)).toBeVisible();
    expect(box("Note")).toBeVisible();
  });

  it("lets an answer of a select be taken back, unless there has to be one", async () => {
    const { sent, rerender } = setup({
      fields: [{ name: "s", label: "S", kind: "select", options: letters }],
      defaultValues: { s: "b" },
    });
    await userEvent.selectOptions(screen.getByRole("combobox"), "No answer");
    await save();
    expect(sent()).toEqual({ s: null });
    rerender(
      <SchemaForm
        fields={[{ name: "s", label: "S", kind: "select", options: letters, required: true }]}
      />,
    );
    expect(screen.queryByRole("option", { name: "No answer" })).toBeNull();
  });

  it("shows an answer that its list no longer offers, and sends what it shows", async () => {
    const field = { name: "s", label: "S", kind: "select", options: ["a", "b"], required: true };
    const { sent, rerender } = setup({ fields: [field], defaultValues: { s: "gone" } });
    expect(screen.getByRole("combobox")).toHaveDisplayValue("gone");
    await save();
    expect(sent()).toEqual({ s: "gone" });
    rerender(<SchemaForm fields={[field]} readOnly values={{ s: "gone" }} />);
    expect(screen.getByRole("combobox")).toHaveDisplayValue("gone");
  });

  it("takes a number for the option of the same name, in a select and in radio buttons", () => {
    const fields = ["select", "radio"].map((kind) => ({
      name: kind,
      label: kind,
      kind,
      options: ["1", "2"],
    }));
    render(<SchemaForm fields={fields} values={{ select: 2, radio: 2 }} />);
    expect(screen.getByRole("combobox")).toHaveValue("2");
    expect(screen.getByRole("radio", { name: "2" })).toBeChecked();
  });

  it("names a section by its title, as a heading if asked", () => {
    render(
      <SchemaForm
        headingLevel={3}
        fields={[
          {
            title: "Delivery",
            description: "Where to.",
            fields: [{ name: "town", label: "Town" }],
          },
        ]}
      />,
    );
    expect(screen.getByRole("region", { name: "Delivery" })).toHaveAccessibleDescription(
      "Where to.",
    );
    expect(screen.getByRole("heading", { level: 3, name: "Delivery" })).toBeVisible();
  });

  it("shows answers read-only without a button, and disabled with one out of use", () => {
    const fields: FormSpec = [
      ...contact,
      { name: "s", label: "S", kind: "select", options: letters },
      { name: "c", label: "C", kind: "checkboxes", options: ["one"] },
    ];
    const { rerender } = render(<SchemaForm fields={fields} readOnly values={{ s: "b" }} />);
    expect(box("Name")).toHaveAttribute("readonly");
    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-readonly", "true");
    expect(screen.getAllByRole("option", { hidden: false })).toHaveLength(1);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<SchemaForm fields={fields} disabled values={{ s: "b" }} />);
    expect(box(/^Name/)).toBeDisabled();
    expect(screen.getByRole("combobox")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });
});
