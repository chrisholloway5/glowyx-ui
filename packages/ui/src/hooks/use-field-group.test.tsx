import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { createPortal } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../test/a11y.js";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldProps,
  Fieldset,
} from "../components/ui/field.js";
import { Form } from "../components/ui/form.js";
import {
  FieldGroupInput,
  type FieldGroupList,
  type UseFieldGroupOptions,
  useFieldGroup,
} from "./use-field-group.js";

interface TimeProps extends UseFieldGroupOptions {
  onValue?: (value: string | null) => void;
  /** Says that half a time is wrong. */
  strict?: boolean;
}

/** Hours and minutes, one value: "14:30". */
function Time({ onValue, strict, message, ...options }: TimeProps) {
  const [typed, setTyped] = useState<{ parts: string[]; resets: number }>();
  const started = options.value ?? options.defaultValue ?? "";
  const [seen, setSeen] = useState(0);
  const parts = typed && typed.resets === seen ? typed.parts : [...started.split(":"), "", ""];
  const [hours = "", minutes = ""] = parts;
  const half = Boolean(hours) !== Boolean(minutes);
  const group = useFieldGroup({
    ...options,
    message: strict && half ? `Enter the ${hours ? "minutes" : "hours"} too.` : message,
  });
  if (seen !== group.resets) setSeen(group.resets);
  const type = (index: number, text: string) => {
    const next = [hours, minutes];
    next[index] = text;
    setTyped({ parts: next, resets: group.resets });
    const value = next.every(Boolean) ? next.join(":") : null;
    group.setValue(value);
    onValue?.(value);
  };
  return (
    <div {...group.rootProps} style={{ position: "relative" }}>
      {["Hours", "Minutes"].map((name, i) => (
        <input
          key={name}
          aria-label={name}
          {...group.partProps}
          value={[hours, minutes][i]}
          onChange={(event) => type(i, event.target.value)}
        />
      ))}
      <FieldGroupInput {...group.inputProps} />
    </div>
  );
}

/** Two dates, set from outside. */
function Stay(options: UseFieldGroupOptions<FieldGroupList>) {
  const group = useFieldGroup(options);
  const rootProps = { ...group.rootProps, "aria-label": "Stay" };
  return (
    <div {...rootProps}>
      {["From", "To"].map((name, i) => (
        <input
          key={name}
          aria-label={name}
          {...group.partProps}
          value={group.value[i] ?? ""}
          onChange={(event) =>
            group.setValue(group.value.map((old, at) => (at === i ? event.target.value : old)))
          }
        />
      ))}
      <FieldGroupInput {...group.inputProps} />
    </div>
  );
}

function Starts({ field, ...time }: TimeProps & { field?: FieldProps }) {
  return (
    <Field name="start" {...field}>
      <FieldLabel>Starts at</FieldLabel>
      <Time {...time} />
      <FieldDescription>In your own time zone.</FieldDescription>
      <FieldError />
    </Field>
  );
}

/** Finds out only when it is left that it is wrong. */
function Late() {
  const [message, setMessage] = useState<string>();
  const { rootProps, partProps, inputProps } = useFieldGroup({ message });
  const onBlur: typeof rootProps.onBlur = (event) => {
    rootProps.onBlur(event);
    setMessage("Enter the year too.");
  };
  return (
    <div {...rootProps} {...{ onBlur }}>
      <input aria-label="Day" {...partProps} defaultValue="24" />
      <FieldGroupInput {...inputProps} />
    </div>
  );
}

/** A day with a calendar that opens elsewhere in the page. */
function Picker() {
  const group = useFieldGroup({ defaultValue: "2026-12-24" });
  return (
    <div {...group.rootProps}>
      <input aria-label="Day" {...group.partProps} defaultValue="24" />
      <button type="button" onClick={() => document.querySelector<HTMLElement>("#popup")?.focus()}>
        Open
      </button>
      <FieldGroupInput {...group.inputProps} />
      {createPortal(
        <button type="button" id="popup">
          25
        </button>,
        document.body,
      )}
    </div>
  );
}

/** A filled day and a button that opens a calendar, both parts. */
function WithButton() {
  const { rootProps, partProps, inputProps } = useFieldGroup({ defaultValue: "2026-12-24" });
  const { readOnly: _, ...buttonProps } = partProps;
  return (
    <div {...rootProps}>
      <input aria-label="Date" {...partProps} defaultValue="24" />
      <button type="button" {...buttonProps}>
        Open
      </button>
      <FieldGroupInput {...inputProps} />
    </div>
  );
}

const theForm = () => document.querySelector("form") as HTMLFormElement;
const data = () => [...new FormData(theForm())];
const hours = () => screen.getByRole("textbox", { name: "Hours" });
const minutes = () => screen.getByRole("textbox", { name: "Minutes" });
const send = () => userEvent.click(screen.getByRole("button", { name: "Send" }));
const error = () => document.querySelector("[data-slot=field-error]")?.textContent;

describe("useFieldGroup", () => {
  it("sends its value under its name, and nothing while it is empty", async () => {
    render(
      <form>
        <Time name="start" />
      </form>,
    );
    expect(data()).toEqual([]);
    await userEvent.type(hours(), "14");
    expect(data()).toEqual([]);
    await userEvent.type(minutes(), "30");
    expect(data()).toEqual([["start", "14:30"]]);
  });

  it("sends a value while read-only, and none while disabled", () => {
    const { rerender } = render(
      <form>
        <Time name="start" value="14:30" readOnly />
      </form>,
    );
    expect(data()).toEqual([["start", "14:30"]]);
    expect(hours()).toHaveAttribute("readonly");
    expect(screen.getByRole("group")).toHaveAttribute("data-readonly");
    rerender(
      <form>
        <Time name="start" value="14:30" disabled />
      </form>,
    );
    expect(data()).toEqual([]);
    expect(hours()).toBeDisabled();
    expect(screen.getByRole("group")).toHaveAttribute("data-disabled");
  });

  it("sends each value of a list under its own name, also in a Field and to a form elsewhere", () => {
    render(
      <>
        <form id="far" />
        <Field name="stay">
          <Stay name={["from", "to"]} value={["2026-12-24", "2026-12-28"]} form="far" />
        </Field>
        <Stay name={["since", "until"]} value={["2026-12-24", null]} form="far" />
      </>,
    );
    expect(data()).toEqual([
      ["from", "2026-12-24"],
      ["to", "2026-12-28"],
      ["since", "2026-12-24"],
    ]);
  });

  it("starts a list without a default empty, and keeps what is set", async () => {
    render(
      <form>
        <Stay name={["from", "to"]} />
      </form>,
    );
    expect(data()).toEqual([]);
    await userEvent.type(screen.getByRole("textbox", { name: "To" }), "2");
    expect(data()).toEqual([["to", "2"]]);
  });

  it("asks for every value of a list, or for any", () => {
    const { rerender } = render(<form />);
    const isValid = (value: (string | null)[], required: boolean | "any") => {
      rerender(
        <form>
          <Stay value={value} required={required} />
        </form>,
      );
      return theForm().checkValidity();
    };
    expect(isValid(["2026-12-24", null], true)).toBe(false);
    expect(isValid(["2026-12-24", "2026-12-28"], true)).toBe(true);
    expect(isValid([null, null], "any")).toBe(false);
    expect(isValid([null, "2026-12-28"], "any")).toBe(true);
    expect(isValid([null, null], false)).toBe(true);
  });

  it("stops a Form while it is required and empty, and focuses the first part that is", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={(values) => onFormSubmit(values)}>
        <Starts required />
        <button type="submit">Send</button>
      </Form>,
    );
    expect(hours()).toHaveAttribute("aria-required", "true");
    expect(hours()).not.toHaveAttribute("aria-invalid");
    await send();
    expect(onFormSubmit).not.toHaveBeenCalled();
    expect(hours()).toHaveFocus();
    expect(error()).toBeTruthy();

    await userEvent.type(hours(), "14");
    await send();
    expect(minutes()).toHaveFocus();
    await userEvent.type(minutes(), "30");
    // It leaves with a transition, which a busy machine ends late.
    await waitFor(() => expect(error()).toBeUndefined());
    await send();
    expect(onFormSubmit).toHaveBeenCalledWith({ start: "14:30" });
  });

  it("marks the parts as wrong, and the group only for its look", async () => {
    const { container } = render(
      <Form>
        <Starts required />
        <button type="submit">Send</button>
      </Form>,
    );
    await send();
    const group = screen.getByRole("group", { name: "Starts at" });
    expect(group).not.toHaveAttribute("aria-invalid");
    expect(group).not.toHaveAttribute("aria-required");
    expect(group).toHaveAttribute("data-invalid");
    expect(hours()).toHaveAttribute("aria-invalid", "true");
    expect(minutes()).toHaveAttribute("aria-invalid", "true");
    await expectNoA11yViolations(container);
  });

  it("shows why a value can't be sent, and the new reason when only that has changed", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Starts strict />
        <button type="submit">Send</button>
      </Form>,
    );
    await userEvent.type(hours(), "14");
    expect(error()).toBeUndefined();
    await send();
    expect(error()).toBe("Enter the minutes too.");
    expect(minutes()).toHaveFocus();
    // The value stays empty all the while.
    await userEvent.clear(hours());
    await waitFor(() => expect(error()).toBeUndefined());
    await send();
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    await userEvent.type(minutes(), "30");
    await send();
    expect(error()).toBe("Enter the hours too.");
    expect(hours()).toHaveFocus();
  });

  it("is named by the label, described by description and error, and focused by the label", async () => {
    render(<Starts defaultValue="14:30" field={{ invalid: true }} />);
    const group = screen.getByRole("group", { name: "Starts at" });
    expect(group).toHaveAccessibleDescription(/^In your own time zone\./);
    expect(hours()).toHaveAttribute("aria-invalid", "true");
    await userEvent.click(screen.getByText("Starts at"));
    expect(hours()).toHaveFocus();
  });

  it("gives the focus to the part that focusRef names", async () => {
    const focusRef = { current: null as HTMLElement | null };
    render(<Starts focusRef={focusRef} />);
    focusRef.current = minutes();
    await userEvent.click(screen.getByText("Starts at"));
    expect(minutes()).toHaveFocus();
  });

  it("keeps a name of its own outside a Field", () => {
    render(<Stay value={[null, null]} />);
    expect(screen.getByRole("group", { name: "Stay" })).toBeInTheDocument();
  });

  it("is checked on blur once the focus has left the frame, not between its parts", async () => {
    const validate = vi.fn(() => "Too early.");
    render(
      <>
        <Starts defaultValue="06:00" field={{ validationMode: "onBlur", validate }} />
        <button type="button">After</button>
      </>,
    );
    const field = document.querySelector("[data-slot=field]");
    await userEvent.tab();
    expect(field).toHaveAttribute("data-focused");
    await userEvent.tab();
    expect(minutes()).toHaveFocus();
    expect(field).toHaveAttribute("data-focused");
    expect(field).not.toHaveAttribute("data-touched");
    expect(validate).not.toHaveBeenCalled();
    await userEvent.tab();
    await waitFor(() => expect(error()).toBe("Too early."));
    expect(validate).toHaveBeenCalledTimes(1);
    expect(field).toHaveAttribute("data-touched");
    expect(field).not.toHaveAttribute("data-focused");
  });

  it("is checked with what the control finds out while it is left", async () => {
    render(
      <Field validationMode="onBlur">
        <Late />
        <FieldError />
      </Field>,
    );
    await userEvent.tab();
    await userEvent.tab();
    await waitFor(() => expect(error()).toBe("Enter the year too."));
  });

  it("is not left when the focus goes into a popup of its own", async () => {
    render(
      <Field>
        <Picker />
      </Field>,
    );
    const field = document.querySelector("[data-slot=field]");
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("button", { name: "25" })).toHaveFocus();
    expect(field).toHaveAttribute("data-focused");
    await userEvent.click(document.body);
    await waitFor(() => expect(field).toHaveAttribute("data-touched"));
  });

  it("waits for the popup's focus, which a browser brings only after the microtasks", async () => {
    render(
      <Field>
        <Picker />
      </Field>,
    );
    const field = document.querySelector("[data-slot=field]");
    const day = screen.getByRole("textbox", { name: "Day" });
    const popup = screen.getByRole("button", { name: "25" });
    fireEvent.focus(day);
    fireEvent.blur(day, { relatedTarget: popup });
    await act(async () => {});
    fireEvent.focus(popup);
    await act(() => new Promise((done) => setTimeout(done, 5)));
    expect(field).toHaveAttribute("data-focused");
    expect(field).not.toHaveAttribute("data-touched");
  });

  it("belongs to the form it names with every part, so Enter sends that one", async () => {
    const onSubmit = vi.fn((event) => {
      event.preventDefault();
      return event.currentTarget.id;
    });
    render(
      <>
        <form id="far" onSubmit={onSubmit}>
          <button type="submit">Send</button>
        </form>
        <form id="near" onSubmit={onSubmit}>
          <Time name="start" value="14:30" form="far" />
          <button type="submit">Send the other</button>
        </form>
      </>,
    );
    await userEvent.type(minutes(), "{Enter}");
    expect(onSubmit.mock.results.map((result) => result.value)).toEqual(["far"]);
  });

  it("doesn't take a button among the parts for an empty one", async () => {
    render(
      <Field>
        <FieldLabel>Day</FieldLabel>
        <WithButton />
      </Field>,
    );
    await userEvent.click(screen.getByText("Day"));
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("follows a fieldset that is disabled, a native one too", async () => {
    const { rerender } = render(
      <Fieldset disabled>
        <Starts name="start" />
      </Fieldset>,
    );
    expect(hours()).toBeDisabled();
    expect(screen.getByRole("group", { name: "Starts at" })).toHaveAttribute("data-disabled");
    rerender(
      <form>
        <fieldset>
          <Time name="start" value="14:30" invalid />
        </fieldset>
      </form>,
    );
    const group = () => document.querySelector("[role=group]");
    expect(group()).not.toHaveAttribute("data-disabled");
    expect(group()).toHaveAttribute("data-invalid");
    // By a script, so that nothing is drawn again.
    const fieldset = document.querySelector("fieldset") as HTMLFieldSetElement;
    act(() => {
      fieldset.disabled = true;
    });
    await waitFor(() => expect(group()).toHaveAttribute("data-disabled"));
    expect(group()).not.toHaveAttribute("data-invalid");
    expect(data()).toEqual([]);
    act(() => {
      fieldset.disabled = false;
    });
    await waitFor(() => expect(group()).not.toHaveAttribute("data-disabled"));
  });

  it("goes back to its default when the form resets, without an error", async () => {
    render(
      <Form>
        <Starts required defaultValue="14:30" />
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
      </Form>,
    );
    await userEvent.clear(hours());
    await send();
    expect(data()).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(data()).toEqual([["start", "14:30"]]));
    expect(hours()).toHaveValue("14");
    await waitFor(() => expect(error()).toBeUndefined());
  });

  it("keeps a value that its owner holds", async () => {
    const onValue = vi.fn();
    render(
      <form>
        <Time name="start" value="14:30" onValue={onValue} />
        <button type="reset">Reset</button>
      </form>,
    );
    await userEvent.type(minutes(), "5");
    expect(onValue).toHaveBeenLastCalledWith("14:305");
    expect(data()).toEqual([["start", "14:30"]]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(data()).toEqual([["start", "14:30"]]);
  });

  it("shows a server's error until the value changes", async () => {
    render(
      <Form errors={{ start: "Taken." }}>
        <Starts defaultValue="14:30" />
      </Form>,
    );
    expect(error()).toBe("Taken.");
    expect(hours()).toHaveAttribute("aria-invalid", "true");
    await userEvent.type(minutes(), "1");
    await waitFor(() => expect(error()).toBeUndefined());
  });

  it.each([
    ["with a button", <input key="b" type="submit" />, 1],
    ["without one", null, 1],
    ["not without one beside another input", <input key="i" aria-label="Title" />, 0],
  ])("sends the form once on Enter, %s", async (_name, beside, times) => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Time name="start" value="14:30" />
        {beside}
      </form>,
    );
    await userEvent.type(minutes(), "{Enter}");
    expect(onSubmit).toHaveBeenCalledTimes(times);
  });

  it("doesn't send on an Enter that a part or an input method has used", () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Time name="start" value="14:30" />
      </form>,
    );
    fireEvent.keyDown(hours(), { key: "Enter", isComposing: true });
    hours().addEventListener("keydown", (event) => event.preventDefault());
    fireEvent.keyDown(hours(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("takes part in the browser's own check, out of reach of Tab and screen readers", async () => {
    render(
      <form>
        <Time name="start" required />
      </form>,
    );
    expect(theForm().checkValidity()).toBe(false);
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    act(() => (theForm().querySelector(":invalid[aria-hidden]") as HTMLElement).focus());
    await waitFor(() => expect(hours()).toHaveFocus());
    await userEvent.tab();
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("renders on a server and hydrates without a word", async () => {
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = (
      <StrictMode>
        <Starts defaultValue="14:30" required />
      </StrictMode>
    );
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(page);
    expect(container.querySelector("input[type=hidden]")).toHaveValue("14:30");
    const root = await act(async () => hydrateRoot(container, page));
    expect(screen.getByRole("group", { name: "Starts at" })).toBeInTheDocument();
    expect(complaint).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
    complaint.mockRestore();
  });
});
