import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { EmailField } from "./email-field.js";
import { Field, FieldError } from "./field.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import {
  SignupForm,
  type SignupFormAnswer,
  SignupFormDone,
  SignupFormNote,
  type SignupFormProps,
  type SignupFormSubscribe,
  type SignupFormValues,
  useSignupForm,
} from "./signup-form.js";

const form = () => screen.getByRole("form", { name: "Subscribe" });
const field = () => screen.getByRole("textbox", { name: "Email address" });
const button = () => screen.getByRole("button", { name: "Subscribe" });
const part = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);

/** A promise that the test settles itself. */
function later<Value>() {
  let resolve: (value: Value) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<Value>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const send = async (text: string) => {
  await userEvent.type(field(), text);
  await userEvent.click(button());
};

afterEach(() => vi.restoreAllMocks());

describe("SignupForm", () => {
  it("is one named field and one button", async () => {
    const { container } = render(<SignupForm />);
    expect(form()).toBeVisible();
    expect(field()).toHaveAttribute("type", "email");
    expect(field()).toHaveAttribute("autocomplete", "email");
    expect(field()).toHaveAttribute("placeholder", "name@example.com");
    expect(button()).toHaveAttribute("type", "submit");
    await expectNoA11yViolations(container);
  });

  it("sends the address once and without the spaces around it", async () => {
    const answer = later<SignupFormAnswer | undefined>();
    const onSubscribe = vi.fn(() => answer.promise);
    render(<SignupForm onSubscribe={onSubscribe} />);
    await userEvent.type(field(), "  ines+news@example.berlin {Enter}{Enter}");
    expect(onSubscribe).toHaveBeenCalledOnce();
    expect(onSubscribe).toHaveBeenCalledWith(
      { email: "ines+news@example.berlin" },
      { signal: expect.any(AbortSignal), formData: expect.any(FormData) },
    );
    await userEvent.click(button());
    expect(onSubscribe).toHaveBeenCalledOnce();
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(form()).toHaveAttribute("data-status", "pending");
    await act(async () => answer.resolve(undefined));
    expect(form()).toHaveAttribute("data-status", "done");
    expect(screen.getByText(/We'll write to/)).toHaveTextContent(
      "Thank you. We'll write to ines+news@example.berlin.",
    );
  });

  it("says that a link has to be pressed, takes the focus there, and leads back to the address", async () => {
    render(<SignupForm onSubscribe={async () => ({ confirm: true })} />);
    await send("ines@example.com");
    const answer = await screen.findByText(/We've sent a link to/);
    expect(answer).toHaveTextContent("We've sent a link to ines@example.com. Press it to finish.");
    await waitFor(() => expect(answer).toHaveFocus());
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Subscribe" })).toBeNull();
    await expectNoA11yViolations(document.body);

    await userEvent.click(screen.getByRole("button", { name: "Change it" }));
    expect(screen.queryByText(/We've sent a link/)).toBeNull();
    expect(field()).toHaveValue("ines@example.com");
    expect(field()).toHaveFocus();
    // The whole address is marked: the next key begins a new one, an arrow mends this one.
    await userEvent.clear(field());
    await send("ines@example.org");
    expect(await screen.findByText(/We've sent a link to/)).toHaveTextContent("ines@example.org");
  });

  it("can be pressed while it is empty, and says what is missing", async () => {
    const onSubscribe = vi.fn();
    render(<SignupForm onSubscribe={onSubscribe} />);
    expect(button()).toBeEnabled();
    await userEvent.click(button());
    expect(field()).toHaveAccessibleDescription("Enter your email address.");
    expect(field()).toBeInvalid();
    expect(field()).toHaveFocus();
    expect(form()).toHaveAttribute("data-status", "idle");
    await userEvent.type(field(), "ines@");
    await userEvent.click(button());
    expect(field()).toHaveAccessibleDescription(
      "Check the address. It should look like name@example.com.",
    );
    expect(onSubscribe).not.toHaveBeenCalled();
    await userEvent.type(field(), "example.com");
    expect(field()).not.toHaveAttribute("aria-invalid");
    expect(field()).toHaveAccessibleDescription("");
  });

  it("shows a refusal at the field, keeps the address and goes back there", async () => {
    const onSubscribe = vi
      .fn<() => Promise<SignupFormAnswer>>()
      .mockResolvedValueOnce({ error: "This address can't get mail." })
      .mockResolvedValue({ confirm: true });
    render(<SignupForm onSubscribe={onSubscribe} />);
    await send("ines@example.com");
    await waitFor(() =>
      expect(field()).toHaveAccessibleDescription("This address can't get mail."),
    );
    expect(form()).toHaveAttribute("data-status", "error");
    expect(field()).toBeInvalid();
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("ines@example.com");
    await userEvent.type(field(), ".de");
    expect(field()).not.toHaveAttribute("aria-invalid");
    await userEvent.click(button());
    expect(await screen.findByText(/We've sent a link to/)).toBeVisible();
  });

  it("can be pressed again after a refusal, with the same address", async () => {
    const onSubscribe = vi
      .fn<() => Promise<SignupFormAnswer>>()
      .mockResolvedValueOnce({ error: "Too many tries. Wait a minute." })
      .mockResolvedValueOnce({ error: "Too many tries. Wait a minute." })
      .mockResolvedValue({ confirm: true });
    render(<SignupForm onSubscribe={onSubscribe} />);
    await send("ines@example.com");
    const isRefused = () =>
      expect(field()).toHaveAccessibleDescription("Too many tries. Wait a minute.");
    await waitFor(isRefused);
    await userEvent.click(button());
    await waitFor(() => expect(onSubscribe).toHaveBeenCalledTimes(2));
    await waitFor(isRefused);
    expect(field()).toHaveFocus();
    await userEvent.type(field(), "{Enter}");
    expect(await screen.findByText(/We've sent a link to/)).toBeVisible();
    expect(onSubscribe).toHaveBeenCalledTimes(3);
  });

  it("takes its own words for a refusal without a reason", async () => {
    render(<SignupForm onSubscribe={() => ({ error: "" })} />);
    await send("ines@example.com");
    await waitFor(() => expect(form()).toHaveAttribute("data-status", "error"));
    expect(part("signup-form-message")).toHaveTextContent("That didn't work.");
    expect(field()).not.toHaveAttribute("aria-invalid");
  });

  it("doesn't blame the address when no answer comes", async () => {
    const onError = vi.fn();
    render(
      <SignupForm onSubscribe={() => Promise.reject(new Error("offline"))} onError={onError} />,
    );
    await send("ines@example.com");
    await waitFor(() =>
      expect(part("signup-form-message")).toHaveTextContent(
        "That didn't work. Check your connection and try again.",
      ),
    );
    expect(part("signup-form-message")).toHaveAttribute("role", "alert");
    expect(field()).not.toHaveAttribute("aria-invalid");
    expect(field()).toHaveValue("ines@example.com");
    expect(onError).toHaveBeenCalledExactlyOnceWith(new Error("offline"));
    expect(button()).toHaveFocus();
  });

  it("asks for a consent that nobody has ticked for them", async () => {
    const onSubscribe = vi.fn(async () => ({ confirm: true }));
    const { container } = render(
      <SignupForm
        onSubscribe={onSubscribe}
        consent={
          <>
            Write to me. <a href="#privacy">What we keep</a>
          </>
        }
      />,
    );
    const box = screen.getByRole("checkbox", { name: "Write to me. What we keep" });
    expect(box).not.toBeChecked();
    expect(screen.getByRole("link", { name: "What we keep" })).toBeVisible();
    await expectNoA11yViolations(container);
    await send("ines@example.com");
    expect(onSubscribe).not.toHaveBeenCalled();
    expect(box).toHaveAccessibleDescription("Tick the box to go on.");
    expect(box).toHaveFocus();
    await userEvent.click(box);
    expect(box).not.toHaveAttribute("aria-invalid");
    await userEvent.click(button());
    expect(onSubscribe).toHaveBeenCalledExactlyOnceWith(
      { email: "ines@example.com", consent: true },
      expect.anything(),
    );
  });

  it("describes the field with its note, also while something is wrong", async () => {
    render(<SignupForm note="One letter a month." privacyHref="/privacy" />);
    expect(field()).toHaveAccessibleDescription("One letter a month. Privacy");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    await userEvent.click(button());
    expect(field()).toHaveAccessibleDescription(/One letter a month\./);
    expect(field()).toHaveAccessibleDescription(/Enter your email address\./);
  });

  it("takes your words, and shows its label when asked or stacked", () => {
    const { rerender } = render(
      <SignupForm label="Correo" buttonLabel="Enviar" placeholder="nombre@example.com" />,
    );
    expect(screen.getByRole("form", { name: "Enviar" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Correo" })).toHaveAttribute(
      "placeholder",
      "nombre@example.com",
    );
    expect(screen.getByText("Correo")).toHaveClass("sr-only");
    rerender(<SignupForm label="Correo" layout="row" labelVisible />);
    expect(screen.getByText("Correo")).not.toHaveClass("sr-only");
    rerender(<SignupForm label="Correo" layout="stacked" />);
    expect(screen.getByText("Correo")).not.toHaveClass("sr-only");
    rerender(<SignupForm label="Correo" layout="stacked" labelVisible={false} />);
    expect(screen.getByText("Correo")).toHaveClass("sr-only");
  });

  it("speaks another language in every sentence", async () => {
    render(
      <SignupForm
        label="Correo"
        buttonLabel="Enviar"
        onSubscribe={async () => ({ confirm: true })}
        labels={{
          empty: "Escribe tu correo.",
          confirm: (email) => <>Enlace enviado a {email}.</>,
          wrong: "¿No es tu correo?",
          edit: "Cámbialo",
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    const input = screen.getByRole("textbox", { name: "Correo" });
    expect(input).toHaveAccessibleDescription("Escribe tu correo.");
    await userEvent.type(input, "ines@example.com{Enter}");
    expect(await screen.findByText(/Enlace enviado/)).toHaveTextContent(
      "Enlace enviado a ines@example.com.",
    );
    expect(screen.getByRole("button", { name: "Cámbialo" })).toBeVisible();
  });

  it("posts to its action without a script", () => {
    const html = renderToString(<SignupForm action="/newsletter" fieldName="EMAIL" />);
    const page = document.createElement("div");
    page.innerHTML = html;
    const sent = page.querySelector("form");
    expect(sent).toHaveAttribute("action", "/newsletter");
    expect(sent).toHaveAttribute("method", "post");
    expect(sent?.querySelector("input")).toHaveAttribute("name", "EMAIL");
    // An address never lands in the page's own address, also when a press comes before the script.
    page.innerHTML = renderToString(<SignupForm onSubscribe={async () => {}} />);
    expect(page.querySelector("form")).toHaveAttribute("method", "post");
  });

  it("keeps the browser from posting when it sends by itself", async () => {
    const onSubscribe = vi.fn(async () => {});
    const onSubmit = vi.fn();
    render(<SignupForm action="/newsletter" onSubscribe={onSubscribe} onSubmit={onSubmit} />);
    await send("ines@example.com");
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0]?.[0].defaultPrevented).toBe(true);
    expect(onSubscribe).toHaveBeenCalledOnce();
  });

  it("starts with what a server has said already, and takes no focus for it", async () => {
    const { container, rerender } = render(
      <SignupForm defaultState={{ status: "confirm", email: "ines@example.com" }} />,
    );
    expect(screen.getByText(/We've sent a link to/)).toHaveTextContent("ines@example.com");
    await act(async () => {});
    expect(document.body).toHaveFocus();
    await expectNoA11yViolations(container);
    await userEvent.click(screen.getByRole("button", { name: "Change it" }));
    expect(field()).toHaveValue("ines@example.com");

    rerender(
      <SignupForm
        key="refused"
        defaultState={{ status: "error", email: "ines@", error: "No such address." }}
      />,
    );
    expect(field()).toHaveValue("ines@");
    expect(field()).toHaveAccessibleDescription("No such address.");
    expect(field()).toBeInvalid();
  });

  it("hands over everything in the form, the trap's fields too", async () => {
    const sent: FormData[] = [];
    render(
      <SignupForm
        trap
        onSubscribe={async (_, { formData }) => {
          sent.push(formData);
        }}
      />,
    );
    await send("ines@example.com");
    expect([...(sent[0]?.keys() ?? [])].sort()).toEqual([
      "email",
      "more_details_2",
      "more_details_2_ms",
    ]);
  });

  it("lets another control take the field's place", async () => {
    const onSubscribe = vi.fn(async () => ({ confirm: true }));
    render(
      <SignupForm onSubscribe={onSubscribe}>
        <EmailField size="lg" />
      </SignupForm>,
    );
    expect(field()).toHaveAttribute("data-slot", "email-field-input");
    expect(field()).toHaveAttribute("name", "email");
    await userEvent.click(button());
    expect(field()).toHaveAccessibleDescription("Enter your email address.");
    await userEvent.type(field(), "ines");
    await userEvent.click(button());
    expect(field()).toHaveAccessibleDescription("Enter an address like name@example.com");
    await userEvent.type(field(), "@example.com");
    await userEvent.click(button());
    expect(onSubscribe).toHaveBeenCalledExactlyOnceWith(
      { email: "ines@example.com" },
      expect.anything(),
    );
    // The answer names the address of that control too, and leads back to it.
    expect(await screen.findByText(/We've sent a link to/)).toHaveTextContent("ines@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Change it" }));
    expect(field()).toHaveFocus();
  });

  it("lets go of the request when it leaves the page", async () => {
    let signal: AbortSignal | undefined;
    const { unmount } = render(
      <SignupForm
        onSubscribe={(_, details) => {
          signal = details.signal;
          return new Promise(() => {});
        }}
      />,
    );
    await send("ines@example.com");
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
  });

  it("passes on props, a class and a ref", () => {
    const ref = createRef<HTMLFormElement>();
    const props: SignupFormProps = { layout: "row", size: "lg", id: "letter" };
    render(<SignupForm {...props} ref={ref} className="max-w-sm p-8" aria-label="Letter" />);
    const root = screen.getByRole("form", { name: "Letter" });
    expect(ref.current).toBe(root);
    expect(root).toHaveAttribute("id", "letter");
    expect(root).toHaveAttribute("data-slot", "signup-form");
    expect(root).toHaveAttribute("data-layout", "row");
    expect(root).toHaveAttribute("data-size", "lg");
    expect(root).toHaveClass("max-w-sm", "p-8");
    // A title of the page's own names it instead.
    render(
      <>
        <h2 id="title">Our letter</h2>
        <SignupForm aria-labelledby="title" />
      </>,
    );
    expect(screen.getByRole("form", { name: "Our letter" })).not.toHaveAttribute("aria-label");
  });
});

describe("SignupFormNote and SignupFormDone", () => {
  it("stand on their own", async () => {
    const onEdit = vi.fn();
    const note = createRef<HTMLElement>();
    const done = createRef<HTMLElement>();
    const { container } = render(
      <>
        <SignupFormNote ref={note} className="mt-9" privacyHref="/privacy" privacyLabel="Rules">
          Four letters a year.
        </SignupFormNote>
        <SignupFormDone
          ref={done}
          className="mt-8"
          status="done"
          email="ines@example.com"
          onEdit={onEdit}
        />
      </>,
    );
    expect(note.current).toHaveTextContent("Four letters a year. Rules");
    expect(note.current).toHaveClass("mt-9");
    expect(done.current).toHaveTextContent(/^Thank you\. We'll write to ines@example\.com\./);
    expect(done.current).toHaveTextContent(/Not your address\? Change it$/);
    expect(done.current).toHaveClass("mt-8");
    expect(done.current).toHaveAttribute("data-slot", "signup-form-done");
    expect(document.body).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Change it" }));
    expect(onEdit).toHaveBeenCalledOnce();
    await expectNoA11yViolations(container);
  });

  it("offers no way back where there is none, and takes the focus when asked", async () => {
    render(<SignupFormDone email="ines@example.com" focusOnMount />);
    expect(screen.queryByRole("button")).toBeNull();
    await waitFor(() => expect(screen.getByText(/We've sent a link to/)).toHaveFocus());
  });

  it("writes an address as text", () => {
    render(<SignupFormDone email="<img src=x onerror=alert(1)>" />);
    expect(document.querySelector("img")).toBeNull();
    expect(part("signup-form-email")).toHaveTextContent("<img src=x onerror=alert(1)>");
  });
});

/** A layout of one's own: boxes to tick, and the field below them. */
function Topics({ onSubscribe }: { onSubscribe: SignupFormSubscribe }) {
  const signup = useSignupForm(onSubscribe);
  if (signup.status === "confirm" || signup.status === "done") {
    return (
      <SignupFormDone
        status={signup.status}
        email={signup.email}
        onEdit={signup.edit}
        focusOnMount
      />
    );
  }
  return (
    <Form<SignupFormValues>
      errors={signup.errors}
      onFormSubmit={(values, details) => signup.submit({ ...values, topics: ["design"] }, details)}
    >
      <Field name="email">
        <Input aria-label="Email" defaultValue={signup.email} />
        <FieldError />
      </Field>
      <button type="submit" disabled={signup.status === "pending"}>
        Send
      </button>
      <p role="status">{signup.error}</p>
    </Form>
  );
}

/** One that sends without a form. */
function Alone({ onSubscribe }: { onSubscribe: SignupFormSubscribe }) {
  const signup = useSignupForm(onSubscribe);
  return (
    <button
      type="button"
      onClick={() => signup.submit({ email: " ines@example.com ", topics: ["a", "b"] })}
    >
      {signup.status}
    </button>
  );
}

describe("useSignupForm", () => {
  it("holds the state of a layout of your own", async () => {
    const onSubscribe = vi
      .fn<() => Promise<SignupFormAnswer>>()
      .mockResolvedValueOnce({ error: "Try another." })
      .mockResolvedValue({ confirm: true });
    render(<Topics onSubscribe={onSubscribe} />);
    const input = screen.getByRole("textbox", { name: "Email" });
    await userEvent.type(input, "ines@example.com{Enter}");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Try another."));
    expect(input).toHaveAccessibleDescription("Try another.");
    expect(input).toHaveFocus();
    await userEvent.type(input, "{End}.au");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText(/We've sent a link/)).toHaveTextContent("ines@example.com.au");
    expect(onSubscribe).toHaveBeenLastCalledWith(
      { email: "ines@example.com.au", topics: ["design"] },
      expect.anything(),
    );
    await userEvent.click(screen.getByRole("button", { name: "Change it" }));
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("ines@example.com.au");
  });

  it("makes the FormData itself where there is no form", async () => {
    const sent: [string, FormDataEntryValue][] = [];
    render(
      <Alone
        onSubscribe={async (_, { formData }) => {
          sent.push(...formData.entries());
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "idle" }));
    expect(await screen.findByRole("button", { name: "done" })).toBeVisible();
    expect(sent).toEqual([
      ["email", "ines@example.com"],
      ["topics", "a"],
      ["topics", "b"],
    ]);
  });
});
