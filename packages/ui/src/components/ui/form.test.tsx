import type { Form as BaseForm } from "@base-ui/react/form";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { FormNamesContext } from "../../hooks/form-names-context.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form, type FormProps } from "./form.js";
import { Input } from "./input.js";
import { OTPField } from "./otp-field.js";

function Code() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Form errors={errors} onFormSubmit={() => setErrors({ code: "That isn't the code." })}>
      <Field name="code">
        <FieldLabel>Code</FieldLabel>
        <OTPField length={2} autoSubmit />
        <FieldError />
      </Field>
    </Form>
  );
}

/** A server that answers when somebody presses "Answer", which doesn't take the focus. */
function Slow({ children }: { children: ReactNode }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <Form errors={errors} onFormSubmit={() => {}}>
      <Field name="it">
        <FieldLabel>It</FieldLabel>
        {children}
        <FieldError />
      </Field>
      <a href="/help">Help</a>
      <button type="button" onClick={() => setErrors({ it: "That isn't right." })}>
        Answer
      </button>
    </Form>
  );
}

function Fields() {
  return (
    <>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input required />
        <FieldError match="valueMissing">Enter your name.</FieldError>
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" required />
        <FieldError match="valueMissing">Enter your email.</FieldError>
        <FieldError match="typeMismatch">Enter an email address, like you@example.com.</FieldError>
      </Field>
      <Field name="terms">
        <FieldLabel>
          <Checkbox required /> I agree to the terms
        </FieldLabel>
        <FieldError match="valueMissing">Agree to the terms to go on.</FieldError>
      </Field>
      <Button type="submit">Sign up</Button>
    </>
  );
}

/** A form whose server turns the email down. */
function SignUp() {
  const [errors, setErrors] = useState({});
  return (
    <Form
      errors={errors}
      onFormSubmit={async () => {
        await Promise.resolve();
        setErrors({ email: "This email has an account already." });
      }}
    >
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input />
        <FieldError />
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldError />
      </Field>
      <Button type="submit">Sign up</Button>
    </Form>
  );
}

/** A server that takes a moment, and finds something else wrong each time. */
function Picky() {
  const [errors, setErrors] = useState({});
  const [count, setCount] = useState(0);
  return (
    <Form
      errors={errors}
      onFormSubmit={async () => {
        setCount(count + 1);
        await new Promise((resolve) => setTimeout(resolve, 20));
        setErrors(count === 0 ? { name: "Too short." } : { email: "Taken." });
      }}
    >
      {["name", "email"].map((name) => (
        <Field key={name} name={name}>
          <FieldLabel>{name}</FieldLabel>
          <Input defaultValue="a" />
          <FieldError />
        </Field>
      ))}
      <Button type="submit">Send</Button>
    </Form>
  );
}

const forTheSecond = { "guests[1]": "Not a guest of ours." };

/** Fields that get their numbers anew with a submit, as those of a Repeater do. */
function Guests() {
  const names = useContext(FormNamesContext);
  const [guests, setGuests] = useState([
    { id: "Ada", number: 0 },
    { id: "Bo", number: 1 },
    { id: "Cy", number: 2 },
  ]);
  useEffect(() => {
    const count = () =>
      flushSync(() => setGuests((all) => all.map((guest, number) => ({ ...guest, number }))));
    names?.add(count);
    return () => void names?.delete(count);
  }, [names]);
  return (
    <>
      {guests.map(({ id, number }) => (
        <Field key={id} name={`guests[${number}]`}>
          <FieldLabel>{id}</FieldLabel>
          <Input defaultValue={id} />
          <FieldError />
        </Field>
      ))}
      <button type="button" onClick={() => setGuests((all) => all.filter(({ id }) => id !== "Bo"))}>
        Remove Bo
      </button>
    </>
  );
}

/** A form that a reset leaves without errors, as Form's page describes. */
function Resettable({ onFormSubmit }: { onFormSubmit: (values: object) => void }) {
  const [round, setRound] = useState(0);
  const [errors, setErrors] = useState({});
  return (
    <Form
      key={round}
      errors={errors}
      onReset={() => {
        setRound(round + 1);
        setErrors({});
      }}
      onFormSubmit={(values) => {
        onFormSubmit(values);
        setErrors({ email: "This email has an account already." });
      }}
    >
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input defaultValue="ada" />
        <FieldError />
      </Field>
      <Button type="submit">Sign up</Button>
      <Button type="reset">Reset</Button>
    </Form>
  );
}

let answer: (errors: Record<string, string>) => void = () => {};
let drawAnew = () => {};

/** A server that answers when it is told to, and an app that hears of each letter. */
function Late({ onSend, ownCheck }: { onSend: (values: object) => void; ownCheck?: boolean }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [name, setName] = useState("a");
  const [, setTimes] = useState(0);
  useEffect(() => {
    answer = setErrors;
    drawAnew = () => setTimes((times) => times + 1);
  }, []);
  // An app that checks by itself writes its errors straight into the call.
  const own = { name: name.length > 3 ? "Too long." : "" };
  return (
    <Form errors={ownCheck ? own : errors} onFormSubmit={onSend}>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input value={name} onValueChange={setName} />
        <FieldError />
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input defaultValue="ada" />
        <FieldError />
      </Field>
      <Button type="submit">Sign up</Button>
    </Form>
  );
}

/** What comes from outside comes in a task of its own, never in that of a key. */
const later = (what: () => void) =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    what();
  });

const field = (name: string) => screen.getByRole("textbox", { name });
const submit = () => userEvent.click(screen.getByRole("button", { name: "Sign up" }));

describe("Form", () => {
  it("shows every failed constraint on submit, focuses the first and sends nothing", async () => {
    const onSubmit = vi.fn();
    const onFormSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit} onFormSubmit={onFormSubmit}>
        <Fields />
      </Form>,
    );
    await submit();
    expect(field("Name")).toHaveAttribute("aria-invalid", "true");
    expect(field("Name")).toHaveAccessibleDescription("Enter your name.");
    expect(field("Email")).toHaveAccessibleDescription("Enter your email.");
    expect(screen.getByRole("checkbox")).toHaveAccessibleDescription(
      "Agree to the terms to go on.",
    );
    expect(field("Name")).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onFormSubmit).not.toHaveBeenCalled();
  });

  it("gives onFormSubmit the values by field name, and checks again while the person types", async () => {
    const onFormSubmit = vi.fn();
    render(
      <Form onFormSubmit={onFormSubmit}>
        <Fields />
      </Form>,
    );
    await userEvent.type(field("Name"), "Ada");
    await userEvent.type(field("Email"), "ada");
    await userEvent.click(screen.getByRole("checkbox"));
    await submit();
    expect(field("Email")).toHaveAccessibleDescription(
      "Enter an email address, like you@example.com.",
    );
    expect(field("Email")).toHaveFocus();
    await userEvent.clear(field("Email"));
    await userEvent.type(field("Email"), "ada@example.com");
    expect(field("Email")).not.toHaveAttribute("aria-invalid");
    await submit();
    expect(onFormSubmit).toHaveBeenCalledTimes(1);
    expect(onFormSubmit.mock.calls[0]?.[0]).toEqual({
      name: "Ada",
      email: "ada@example.com",
      terms: true,
    });
  });

  it("shows a server's errors in their fields, focuses the first, and drops one as it is edited", async () => {
    render(<SignUp />);
    await submit();
    expect(await screen.findByText("This email has an account already.")).toBeVisible();
    expect(field("Email")).toHaveFocus();
    expect(field("Email")).toHaveAttribute("aria-invalid", "true");
    expect(field("Email")).toHaveAccessibleDescription("This email has an account already.");
    expect(field("Name")).not.toHaveAttribute("aria-invalid");
    await userEvent.type(field("Email"), "x");
    expect(field("Email")).not.toHaveAttribute("aria-invalid");
    await waitFor(() =>
      expect(screen.queryByText("This email has an account already.")).toBeNull(),
    );
  });

  it("says the error of the field that Enter was pressed in, once for each submit", async () => {
    const { container } = render(<SignUp />);
    const spoken = container.querySelector("[aria-live=polite]");
    await userEvent.type(field("Email"), "ada@example.com{Enter}");
    // Not by its text alone: on a busy machine the live region has said it by now.
    const error = { selector: "[data-slot=field-error]" };
    expect(await screen.findByText("This email has an account already.", error)).toBeVisible();
    expect(field("Email")).toHaveFocus();
    await waitFor(() => expect(spoken).toHaveTextContent("This email has an account already."));
    // The server's error still stands in the way, and is said again: the region is emptied first.
    // It can be full again before the next line runs, so its changes are recorded.
    const changes: (string | null)[] = [];
    const recorder = new MutationObserver(() => changes.push(spoken?.textContent ?? null));
    recorder.observe(spoken as Element, { childList: true });
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(changes).toEqual(["", "This email has an account already."]));
    recorder.disconnect();
  });

  it("says the error of a code, whose last digit has sent it from within the boxes", async () => {
    const { container } = render(<Code />);
    const [first] = screen.getAllByRole("textbox");
    await userEvent.click(first as HTMLElement);
    await userEvent.keyboard("12");
    await waitFor(() => expect(first).toHaveFocus());
    // Only the group has the description, and the focus was in the group all the time.
    const spoken = container.querySelector("[aria-live=polite]");
    await waitFor(() => expect(spoken).toHaveTextContent("That isn't the code."));
  });

  it("doesn't say again what is read as the focus comes back from elsewhere", async () => {
    for (const [control, keys] of [
      [<OTPField key="code" length={2} autoSubmit />, "12"],
      [<Input key="text" />, "12{Enter}"],
    ] as const) {
      const { container, unmount } = render(<Slow>{control}</Slow>);
      const [first] = screen.getAllByRole("textbox");
      await userEvent.click(first as HTMLElement);
      await userEvent.keyboard(keys);
      // The server is slow, and meanwhile somebody looks for help.
      act(() => screen.getByRole("link").focus());
      fireEvent.click(screen.getByText("Answer"));
      await waitFor(() => expect(first).toHaveFocus());
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(container.querySelector("[aria-live=polite]")).toBeEmptyDOMElement();
      unmount();
    }
  });

  it("says nothing when the focus moves to the first wrong field", async () => {
    const { container } = render(
      <Form>
        <Fields />
      </Form>,
    );
    await submit();
    expect(field("Name")).toHaveFocus();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(container.querySelector("[aria-live=polite]")).toBeEmptyDOMElement();
  });

  // The two patterns that Form's page gives.
  it("shows an own message from validate and a server's error in one empty FieldError", async () => {
    render(
      <Form errors={{ email: "This email has an account already." }}>
        <Field name="email" validate={(value) => (value ? null : "Enter your email.")}>
          <FieldLabel>Email</FieldLabel>
          <Input />
          <FieldError />
        </Field>
        <Button type="submit">Sign up</Button>
      </Form>,
    );
    expect(field("Email")).toHaveAccessibleDescription("This email has an account already.");
    await userEvent.type(field("Email"), "a");
    await userEvent.clear(field("Email"));
    await submit();
    expect(field("Email")).toHaveAccessibleDescription("Enter your email.");
  });

  it("moves the focus to what a server finds wrong, also the second time", async () => {
    const user = userEvent.setup();
    render(<Picky />);
    await user.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(field("name")).toHaveFocus());
    expect(field("name")).toBeInvalid();
    await user.keyboard("Ada");
    expect(field("name")).toBeValid();
    await user.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(field("email")).toHaveFocus());
    expect(field("email")).toBeInvalid();
    expect(field("name")).toBeValid();
  });

  it("keeps an error for a field that has gone from the one that takes over its name", async () => {
    const user = userEvent.setup();
    const sent = vi.fn();
    render(
      <Form
        errors={forTheSecond}
        onSubmit={(event) => {
          event.preventDefault();
          sent([...new FormData(event.currentTarget)]);
        }}
      >
        <Guests />
        <Button type="submit">Send</Button>
      </Form>,
    );
    expect(screen.getByRole("textbox", { name: "Bo" })).toBeInvalid();
    await user.click(screen.getByRole("button", { name: "Remove Bo" }));
    await user.click(screen.getByRole("button", { name: "Send" }));
    // Cy is the second now, and that before the form is read.
    expect(sent).toHaveBeenLastCalledWith([
      ["guests[0]", "Ada"],
      ["guests[1]", "Cy"],
    ]);
    expect(screen.getByRole("textbox", { name: "Cy" })).toBeValid();
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(sent).toHaveBeenCalledTimes(2);
  });

  it("sends again after a late answer about a value that was mended meanwhile", async () => {
    const onSend = vi.fn();
    render(<Late onSend={onSend} />);
    await submit();
    await userEvent.type(field("Name"), "bc");
    // Pressed once more meanwhile, which an app lets pass while it waits.
    await submit();
    await later(() => answer({ name: "Too short." }));
    expect(field("Name")).toHaveAccessibleDescription("Too short.");
    await submit();
    expect(onSend).toHaveBeenCalledTimes(3);
    expect(onSend.mock.lastCall?.[0]).toEqual({ name: "abc", email: "ada" });
    expect(field("Name")).toBeValid();
  });

  it("goes on holding back what is as it was sent, also beside a late answer", async () => {
    const onSend = vi.fn();
    render(<Late onSend={onSend} />);
    await submit();
    await userEvent.type(field("Name"), "bc");
    await later(() => answer({ name: "Too short.", email: "Taken." }));
    await submit();
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(field("Name")).toBeValid();
    expect(field("Email")).toBeInvalid();
    expect(field("Email")).toHaveFocus();
    await userEvent.type(field("Email"), "x");
    await submit();
    expect(onSend).toHaveBeenCalledTimes(2);
  });

  it("sends nothing while the app itself finds a value wrong as it is typed", async () => {
    const onSend = vi.fn();
    render(<Late onSend={onSend} ownCheck />);
    await submit();
    await userEvent.type(field("Name"), "bcd");
    expect(field("Name")).toBeInvalid();
    // The app is drawn anew for another reason, with an object that says the same.
    await later(() => drawAnew());
    await submit();
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(field("Name")).toBeInvalid();
  });

  it("starts clean after a reset that gives it a new key and no errors", async () => {
    const onFormSubmit = vi.fn();
    render(<Resettable onFormSubmit={onFormSubmit} />);
    await userEvent.type(field("Email"), "x");
    await submit();
    expect(field("Email")).toHaveAttribute("aria-invalid", "true");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(field("Email")).not.toHaveAttribute("aria-invalid");
    expect(field("Email")).toHaveValue("ada");
    expect(screen.queryByText("This email has an account already.")).toBeNull();
    await submit();
    expect(onFormSubmit).toHaveBeenCalledTimes(2);
  });

  it("sets data-slot, merges className last, forwards ref and spreads the rest", () => {
    const ref = createRef<HTMLFormElement>();
    const onSubmitCapture = vi.fn();
    render(
      <Form
        ref={ref}
        className="gap-8"
        onSubmitCapture={onSubmitCapture}
        aria-label="Sign up"
        id="sign-up"
      />,
    );
    const form = screen.getByRole("form", { name: "Sign up" });
    expect(ref.current).toBe(form);
    expect(form).toHaveAttribute("data-slot", "form");
    expect(form).toHaveAttribute("id", "sign-up");
    expect(form).toHaveClass("flex", "flex-col", "gap-8");
    expect(form).not.toHaveClass("gap-6");
    fireEvent.submit(form);
    expect(onSubmitCapture).toHaveBeenCalledTimes(1);
  });

  it("types onFormSubmit's values as its caller says", () => {
    interface Values {
      email: string;
      guests: number | null;
    }
    render(
      <Form<Values>
        onFormSubmit={(values) => {
          expectTypeOf(values).toEqualTypeOf<Values>();
        }}
      />,
    );
    render(
      <Form
        onFormSubmit={(values: Values) => {
          expectTypeOf(values.guests).toEqualTypeOf<number | null>();
        }}
      />,
    );
    expectTypeOf<FormProps<Values>["onFormSubmit"]>()
      .extract<(...args: never[]) => void>()
      .parameter(0)
      .toEqualTypeOf<Values>();
  });

  it("leaves the values open when its caller doesn't say what they are, as Base UI does", () => {
    render(
      <Form
        onFormSubmit={(values) => {
          expectTypeOf(values).toEqualTypeOf<BaseForm.Values>();
          expectTypeOf(values.email).toBeAny();
        }}
      />,
    );
    expectTypeOf<FormProps>().toEqualTypeOf<BaseForm.Props>();
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Form>
          <Fields />
        </Form>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations, before and after a failed submit", async () => {
    const { container } = render(
      <Form>
        <Fields />
      </Form>,
    );
    await expectNoA11yViolations(container);
    await submit();
    await expectNoA11yViolations(container);
  });
});
