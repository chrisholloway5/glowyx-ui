import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, StrictMode, useRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { Field, FieldDescription, FieldError, FieldLabel, Fieldset } from "./field.js";
import { Form } from "./form.js";
import { FormValue, type FormValueProps } from "./form-value.js";

type Options = Partial<Omit<FormValueProps, "children" | "focusRef" | "value">>;

/** A choice of one, drawn by hand: a group with two buttons. */
function Mood({ start = null, ...props }: Options & { start?: string | null }) {
  const first = useRef<HTMLButtonElement>(null);
  const { key, ref } = useFormReset<HTMLFieldSetElement>();
  const [value, setValue] = useResetValue<string | null>(key, undefined, start);
  return (
    <FormValue value={value} focusRef={first} {...props}>
      {({ disabled, invalid, "aria-required": _, ...field }) => (
        <fieldset ref={ref} {...field} disabled={disabled} data-wrong={invalid}>
          <button ref={first} type="button" onClick={() => setValue("good")}>
            Good
          </button>
          <button type="button" onClick={() => setValue("bad")}>
            Bad
          </button>
        </fieldset>
      )}
    </FormValue>
  );
}

/** Several values, set from outside. */
function Several({ value, ...props }: Options & { value: FormValueProps["value"] }) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <FormValue value={value} focusRef={ref} {...props}>
      {({ invalid: _, "aria-required": __, ...field }) => (
        <button type="button" ref={ref} {...field}>
          {String(value)}
        </button>
      )}
    </FormValue>
  );
}

const taken = { tags: "Taken." };

/** A field that a server has refused. */
function Taken() {
  const [value, setValue] = useState(["a"]);
  return (
    <Form errors={taken}>
      <Field name="tags">
        <Several value={value} />
        <FieldError />
      </Field>
      <button type="button" onClick={() => setValue(["a", "b"])}>
        Add
      </button>
    </Form>
  );
}

const dataOf = () => [...new FormData(document.querySelector("form") as HTMLFormElement)];
const good = () => screen.getByRole("button", { name: "Good" });

describe("FormValue", () => {
  it.each<[string, FormValueProps["value"], [string, string][]]>([
    ["one value", "a", [["pick", "a"]]],
    ["an empty text", "", [["pick", ""]]],
    [
      "several values",
      ["a", "b,c", "a"],
      [
        ["pick", "a"],
        ["pick", "b,c"],
        ["pick", "a"],
      ],
    ],
    ["no value", null, []],
    ["an empty list", [], []],
  ])("sends %s", (_name, value, entries) => {
    render(
      <form>
        <Several name="pick" value={value} />
      </form>,
    );
    expect(dataOf()).toEqual(entries);
  });

  it("sends nothing without a name or while disabled, and its value while read-only", () => {
    const { rerender } = render(
      <form>
        <Several value="a" />
      </form>,
    );
    expect(dataOf()).toEqual([]);
    rerender(
      <form>
        <Several value="a" name="pick" disabled />
      </form>,
    );
    expect(dataOf()).toEqual([]);
    rerender(
      <form>
        <Several value="a" name="pick" readOnly />
      </form>,
    );
    expect(dataOf()).toEqual([["pick", "a"]]);
    rerender(
      <form>
        <Fieldset disabled>
          <Several value="a" name="pick" />
        </Fieldset>
      </form>,
    );
    expect(dataOf()).toEqual([]);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("belongs to a form that isn't around it", () => {
    render(
      <>
        <form id="far" />
        <Several name="pick" value={["a", "b"]} form="far" />
      </>,
    );
    expect(dataOf()).toEqual([
      ["pick", "a"],
      ["pick", "b"],
    ]);
  });

  it("takes the name of its Field, and gives Form's values", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field name="mood">
          <Mood name="other" start="good" />
        </Field>
        <Several name="days" value={["mon", "tue"]} />
        <Field name="tags">
          <Several value={["a", "b"]} />
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    expect(dataOf()).toEqual([
      ["mood", "good"],
      ["days", "mon"],
      ["days", "tue"],
      ["tags", "a"],
      ["tags", "b"],
    ]);
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit).toHaveBeenCalledWith({ mood: "good", tags: "a,b" });
  });

  it("stops a submit while it is required and empty, and moves the focus to the control", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Field name="mood">
          <FieldLabel>Mood</FieldLabel>
          <Mood required />
          <FieldError>Pick one.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const group = screen.getByRole("group", { name: "Mood" });
    expect(group).not.toHaveAttribute("aria-invalid");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(good()).toHaveFocus();
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAttribute("data-wrong", "true");
    expect(group).toHaveAccessibleDescription("Pick one.");

    await userEvent.click(good());
    await waitFor(() => expect(screen.queryByText("Pick one.")).not.toBeInTheDocument());
    expect(group).not.toHaveAttribute("aria-invalid");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onFormSubmit).toHaveBeenCalledWith({ mood: "good" });
  });

  it("is checked by validate, with a list as one text", async () => {
    const validate = vi.fn((value: unknown) => (value === "a,b" ? "Two are too many." : null));
    render(
      <Form>
        <Field name="tags" validate={validate}>
          <Several value={["a", "b"]} />
          <FieldError />
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Two are too many.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "a,b" })).toHaveFocus();
  });

  it("is named by the label, described by the description, and focused by a click on the label", async () => {
    const { container } = render(
      <Field name="mood">
        <FieldLabel>Mood</FieldLabel>
        <Mood />
        <FieldDescription>Of today.</FieldDescription>
      </Field>,
    );
    const group = screen.getByRole("group", { name: "Mood" });
    expect(group).toHaveAccessibleDescription("Of today.");
    await userEvent.click(screen.getByText("Mood"));
    expect(good()).toHaveFocus();
    await expectNoA11yViolations(container);
  });

  it("is not in the tab order or the accessibility tree", async () => {
    render(<Mood name="mood" />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Bad" })).toHaveFocus();
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("shows a server's error until the next change, also of a second value", async () => {
    render(<Taken />);
    expect(await screen.findByText("Taken.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    await waitFor(() => expect(screen.queryByText("Taken.")).not.toBeInTheDocument());
  });

  it("checks on blur only once the focus has left all of the control", async () => {
    render(
      <>
        <Field name="mood" validationMode="onBlur" validate={(value) => `Not "${value}".`}>
          <Mood start="good" />
          <FieldError />
        </Field>
        <button type="button">After</button>
      </>,
    );
    const field = document.querySelector("[data-slot=field]");
    await userEvent.tab();
    expect(field).toHaveAttribute("data-focused");
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Bad" })).toHaveFocus();
    expect(field).toHaveAttribute("data-focused");
    expect(field).not.toHaveAttribute("data-touched");
    await userEvent.tab();
    expect(field).not.toHaveAttribute("data-focused");
    expect(field).toHaveAttribute("data-touched");
    expect(await screen.findByText('Not "good".')).toBeInTheDocument();
  });

  it("follows a reset of the form", async () => {
    render(
      <form>
        <Mood name="mood" start="good" />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Bad" }));
    expect(dataOf()).toEqual([["mood", "bad"]]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(dataOf()).toEqual([["mood", "good"]]));
  });

  it("takes part in the browser's own check outside a Field", async () => {
    const { rerender } = render(
      <form>
        <Several name="pick" value={null} required />
      </form>,
    );
    const form = document.querySelector("form") as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    act(() => (form.querySelector(":invalid") as HTMLElement).focus());
    await waitFor(() => expect(screen.getByRole("button")).toHaveFocus());
    rerender(
      <form>
        <Several name="pick" value={null} required readOnly />
      </form>,
    );
    expect(form.checkValidity()).toBe(true);
    rerender(
      <form>
        <Several name="pick" value={["a"]} required />
      </form>,
    );
    expect(form.checkValidity()).toBe(true);
  });

  it("renders on a server and hydrates without a word", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = (props: ComponentProps<typeof Mood>) => (
      <StrictMode>
        <Field name="mood">
          <FieldLabel>Mood</FieldLabel>
          <Mood {...props} />
        </Field>
      </StrictMode>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(page({ start: "good" }));
    expect(container.querySelector("input[type=hidden]")).toHaveValue("good");
    const root = await act(async () => hydrateRoot(container, page({ start: "good" })));
    fireEvent.click(good());
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
    error.mockRestore();
  });
});
