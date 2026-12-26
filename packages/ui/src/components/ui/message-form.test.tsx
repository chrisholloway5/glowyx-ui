import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { FileUpload } from "./file-upload.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import {
  MessageForm,
  type MessageFormAnswer,
  MessageFormFields,
  type MessageFormProps,
  type MessageFormSend,
  MessageFormSent,
  type MessageFormValues,
  useMessageForm,
} from "./message-form.js";
import { PhoneInput } from "./phone-input.js";

const form = () => screen.getByRole("form", { name: "Send message" });
const field = (name: string | RegExp) => screen.getByRole("textbox", { name });
const button = () => screen.getByRole("button", { name: "Send message" });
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

const ines = { name: "Ines Duarte", email: "ines@example.com", message: "Is the shop open?" };

async function fill({ name, email, message }: Partial<typeof ines> = ines) {
  if (name) await userEvent.type(field("Name"), name);
  if (email) await userEvent.type(field("Email address"), email);
  if (message) await userEvent.type(field("Message"), message);
}

/** What the link of the prepared email holds. */
function mail() {
  const href = screen.getByRole("link", { name: "hello@example.com" }).getAttribute("href") ?? "";
  const url = new URL(href);
  const read = (name: string) => url.searchParams.get(name)?.replaceAll("\r\n", "\n");
  return { to: url.pathname, subject: read("subject"), body: read("body") };
}

/** Asks for an order's number only when it is about an order. */
function Router({ onSend, onValuesChange }: Pick<MessageFormProps, "onSend" | "onValuesChange">) {
  const [topic, setTopic] = useState<unknown>("Order");
  return (
    <MessageForm
      onSend={onSend}
      topics={["Order", "Other"]}
      fields={
        topic === "Order"
          ? ["topic", { name: "order", label: "Order number" }, "message"]
          : ["topic", "message"]
      }
      defaultValues={{ topic: "Order" }}
      onValuesChange={(values, details) => {
        setTopic(values.topic);
        onValuesChange?.(values, details);
      }}
    />
  );
}

/** Keeps the values itself, and has its own say in them. */
function Kept() {
  const [values, setValues] = useState<MessageFormValues>({ name: "Ines" });
  return (
    <>
      <MessageForm
        values={values}
        onValuesChange={(next, { name }) =>
          setValues({ ...next, last: name, name: String(next.name).toUpperCase() })
        }
      />
      <output>{JSON.stringify(values)}</output>
    </>
  );
}

function Question({ onSend }: { onSend: MessageFormSend }) {
  const { status, values, errors, message, submit, reset } = useMessageForm(onSend);
  if (status === "done") return <MessageFormSent email={values.email} onAgain={reset} />;
  return (
    <Form errors={errors} onFormSubmit={submit}>
      <MessageFormFields fields={["message"]} />
      <MessageFormFields fields={["email"]} labels={{ email: "Where to?" }} />
      <p>{message}</p>
      <button type="submit">{status}</button>
    </Form>
  );
}

/** Sends without a form. */
function Bare({ onSend }: { onSend: MessageFormSend }) {
  const { submit } = useMessageForm(onSend);
  const values = { message: "Hello", tags: ["a", "b"], agreed: true, no: false, nothing: null };
  return (
    <button type="button" onClick={() => submit(values)}>
      Go
    </button>
  );
}

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("MessageForm", () => {
  it("asks for a name, an address and the message, and knows what the browser may fill in", async () => {
    const { container } = render(<MessageForm />);
    expect(form()).toBeVisible();
    expect(field("Name")).toHaveAttribute("autocomplete", "name");
    expect(field("Email address")).toHaveAttribute("autocomplete", "email");
    expect(field("Email address")).toHaveAttribute("type", "email");
    expect(field("Message").tagName).toBe("TEXTAREA");
    expect(screen.getAllByRole("textbox").every((one) => one.hasAttribute("required"))).toBe(true);
    expect(button()).toHaveAttribute("type", "submit");
    await expectNoA11yViolations(container);
  });

  it("sends once, and the button stays what it is", async () => {
    const answer = later<MessageFormAnswer>();
    const onSend = vi.fn(() => answer.promise);
    const onSent = vi.fn();
    render(<MessageForm onSend={onSend} onSent={onSent} />);
    await fill({ ...ines, email: " ines@example.com " });
    await userEvent.dblClick(button());
    await userEvent.type(field("Name"), "{Enter}");
    expect(onSend).toHaveBeenCalledExactlyOnceWith(ines, {
      signal: expect.any(AbortSignal),
      formData: expect.any(FormData),
    });
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(form()).toHaveAttribute("data-status", "pending");
    expect(onSent).not.toHaveBeenCalled();
    await act(async () => answer.resolve(undefined));
    expect(onSent).toHaveBeenCalledExactlyOnceWith(ines);
    expect(form()).toHaveAttribute("data-status", "done");
  });

  it("says all that is missing at once, goes to the first, and takes back what is right", async () => {
    const onSend = vi.fn();
    render(<MessageForm onSend={onSend} />);
    await userEvent.click(button());
    expect(field("Name")).toHaveAccessibleDescription("Enter your name.");
    expect(field("Email address")).toHaveAccessibleDescription("Enter your email address.");
    expect(field("Message")).toHaveAccessibleDescription(/Write your message\./);
    expect(field("Name")).toHaveFocus();
    await userEvent.type(field("Name"), "I");
    expect(field("Name")).not.toHaveAttribute("aria-invalid");
    expect(field("Email address")).toHaveAttribute("aria-invalid", "true");
    // A space is no message.
    await userEvent.type(field("Message"), " ");
    expect(field("Message")).toHaveAccessibleDescription(/Write your message\./);
    await userEvent.type(field("Email address"), "ines@");
    await userEvent.click(button());
    expect(field("Email address")).toHaveAccessibleDescription(
      "Check the address. It should look like name@example.com.",
    );
    expect(onSend).not.toHaveBeenCalled();
  });

  it("marks what may stay empty, and says why it asks", async () => {
    const onSend = vi.fn();
    render(
      <MessageForm
        onSend={onSend}
        fields={[
          "email",
          { name: "phone", description: "Only for questions about the delivery." },
          "company",
          "message",
        ]}
      />,
    );
    const phone = field("Phone number (optional)");
    expect(phone).toHaveAttribute("type", "tel");
    expect(phone).toHaveAttribute("autocomplete", "tel");
    expect(phone).toHaveAccessibleDescription("Only for questions about the delivery.");
    expect(field("Company (optional)")).toHaveAttribute("autocomplete", "organization");
    await fill({ email: ines.email, message: ines.message });
    await userEvent.click(button());
    expect(onSend.mock.calls[0]?.[0]).toEqual({
      email: "ines@example.com",
      phone: "",
      company: "",
      message: "Is the shop open?",
    });
  });

  it("offers topics, whose answer can be taken back", async () => {
    const onSend = vi.fn();
    render(
      <MessageForm onSend={onSend} topics={["An order", { value: "press", label: "Press" }]} />,
    );
    const topic = screen.getByRole("combobox", { name: "What is it about? (optional)" });
    expect(within(topic).getAllByRole("option")).toHaveLength(3);
    expect(topic).toHaveValue("");
    await userEvent.selectOptions(topic, "Press");
    expect(within(topic).getByRole("option", { name: "No answer" })).toBeInTheDocument();
    await fill();
    await userEvent.click(button());
    expect(onSend.mock.calls[0]?.[0]).toEqual({ ...ines, topic: "press" });
  });

  it("draws fields of your own", async () => {
    const onSend = vi.fn();
    const { container } = render(
      <MessageForm
        onSend={onSend}
        fields={[
          { name: "email", label: "Work email" },
          {
            name: "order",
            label: "Order number",
            requiredMessage: "It is in your mail.",
            required: true,
          },
          {
            name: "size",
            label: "Team size",
            kind: "select",
            options: ["1–10", "More"],
            required: true,
          },
          {
            name: "terms",
            label: (
              <>
                I agree to the <a href="#terms">terms</a>
              </>
            ),
            kind: "checkbox",
            required: true,
          },
          { name: "site", label: "Website", kind: "url", placeholder: "https://" },
        ]}
      />,
    );
    await expectNoA11yViolations(container);
    await userEvent.click(button());
    expect(field("Order number")).toHaveAccessibleDescription("It is in your mail.");
    expect(screen.getByRole("combobox", { name: "Team size" })).toHaveAccessibleDescription(
      "Choose an answer.",
    );
    const terms = screen.getByRole("checkbox", { name: "I agree to the terms" });
    expect(terms).toHaveAccessibleDescription("Tick the box to go on.");
    await userEvent.type(field("Work email"), ines.email);
    await userEvent.type(field("Order number"), "77");
    await userEvent.selectOptions(screen.getByRole("combobox"), "More");
    await userEvent.click(terms);
    await userEvent.click(button());
    expect(onSend.mock.calls[0]?.[0]).toEqual({
      email: ines.email,
      order: "77",
      size: "More",
      terms: true,
      site: "",
    });
  });

  it("counts the message near its limit and refuses one that is too long", async () => {
    const onSend = vi.fn();
    render(<MessageForm onSend={onSend} maxMessage={20} defaultValues={{ message: "Hello" }} />);
    expect(field("Message")).toHaveAccessibleDescription("Up to 20 characters");
    expect(field("Message")).not.toHaveAttribute("maxlength");
    expect(part("character-count")).not.toHaveAttribute("data-near");
    await userEvent.clear(field("Message"));
    await fill({ ...ines, message: "Is the shop open today?" });
    expect(part("character-count")).toHaveTextContent("3 characters too many");
    await userEvent.click(button());
    expect(field("Message")).toHaveAccessibleDescription(/too long/);
    expect(field("Message")).toHaveFocus();
    expect(onSend).not.toHaveBeenCalled();
    await userEvent.type(field("Message"), "{Backspace>7/}");
    await userEvent.click(button());
    expect(onSend).toHaveBeenCalledOnce();
  });

  it("puts a server's errors at their fields and the others above the button", async () => {
    const onSend = vi.fn(async () => ({
      errors: { email: "This address can't get mail.", captcha: "Too many messages today." },
    }));
    render(<MessageForm onSend={onSend} mailTo="hello@example.com" />);
    await fill();
    await userEvent.click(button());
    await waitFor(() =>
      expect(field("Email address")).toHaveAccessibleDescription("This address can't get mail."),
    );
    expect(field("Email address")).toHaveFocus();
    expect(form()).toHaveAttribute("data-status", "error");
    expect(
      screen
        .getAllByRole("alert")
        .map((one) => one.textContent)
        .join(""),
    ).toContain("Too many messages today.");
    expect(field("Message")).toHaveValue(ines.message);
    await userEvent.type(field("Email address"), "{Backspace}{Backspace}{Backspace}de");
    expect(field("Email address")).not.toHaveAttribute("aria-invalid");
  });

  it("offers no email for what a field can mend", async () => {
    render(
      <MessageForm
        onSend={async () => ({ errors: { email: "No such address." } })}
        mailTo="hello@example.com"
      />,
    );
    await fill();
    await userEvent.click(button());
    await waitFor(() => expect(field("Email address")).toBeInvalid());
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("keeps every word when no answer comes, and offers them as an email", async () => {
    const onError = vi.fn();
    const onSend = vi
      .fn<() => Promise<MessageFormAnswer>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);
    render(
      <MessageForm
        onSend={onSend}
        onError={onError}
        mailTo="hello@example.com"
        topics={["An order", "Press"]}
      />,
    );
    await userEvent.selectOptions(screen.getByRole("combobox"), "Press");
    await fill();
    await userEvent.click(button());
    expect(await screen.findByText(/Your message wasn't sent\./)).toBeVisible();
    expect(onError).toHaveBeenCalledExactlyOnceWith(new Error("offline"));
    expect(button()).toHaveFocus();
    for (const name of ["Name", "Email address", "Message"]) {
      expect(field(name)).not.toHaveAttribute("aria-invalid");
    }
    expect(field("Name")).toHaveValue(ines.name);
    expect(field("Email address")).toHaveValue(ines.email);
    expect(field("Message")).toHaveValue(ines.message);
    expect(mail()).toEqual({
      to: "hello@example.com",
      subject: "Press",
      body: "Name: Ines Duarte\nEmail address: ines@example.com\n\nIs the shop open?",
    });
    // It holds what the form holds now, not what was sent.
    await userEvent.type(field("Message"), " Today?");
    expect(mail().body).toContain("Is the shop open? Today?");
    await userEvent.click(button());
    expect(await screen.findByText("We have your message")).toBeVisible();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("says why a server refuses, and offers no email without an address for it", async () => {
    render(
      <MessageForm onSend={async () => ({ ok: false, message: "We are closed until Monday." })} />,
    );
    await fill();
    await userEvent.click(button());
    expect(await screen.findByText("We are closed until Monday.")).toBeVisible();
    expect(screen.queryByRole("link")).toBeNull();
    expect(form()).toHaveAttribute("data-status", "error");
  });

  for (const answer of [undefined, {}, { ok: true }, { errors: {} }] as MessageFormAnswer[]) {
    it(`takes ${JSON.stringify(answer)} for a success`, async () => {
      render(<MessageForm onSend={async () => answer} />);
      await fill();
      await userEvent.click(button());
      expect(await screen.findByText("We have your message")).toBeVisible();
    });
  }

  it("answers in the form's place, with the address and what comes next", async () => {
    render(<MessageForm onSend={async () => {}} reply="We answer within two working days." />);
    // Known before one writes.
    expect(screen.getByText("We answer within two working days.")).toBeVisible();
    await fill();
    await userEvent.click(button());
    const title = await screen.findByRole("heading", { name: "We have your message", level: 2 });
    await waitFor(() => expect(title).toHaveFocus());
    expect(part("message-form-sent")).toHaveTextContent(
      "The answer goes to ines@example.com. We answer within two working days.",
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
    await expectNoA11yViolations(document.body);
  });

  it("begins anew with an empty form", async () => {
    const onSend = vi.fn(async () => {});
    render(
      <MessageForm onSend={onSend} defaultValues={{ message: "About: prints" }}>
        <Input name="extra" aria-label="Extra" />
      </MessageForm>,
    );
    await fill({ ...ines, message: "!" });
    await userEvent.type(field("Extra"), "more");
    await userEvent.click(button());
    await userEvent.click(await screen.findByRole("button", { name: "Send another" }));
    await waitFor(() => expect(field("Name")).toHaveFocus());
    expect(form()).toHaveAttribute("data-status", "idle");
    expect(field("Name")).toHaveValue("");
    expect(field("Email address")).toHaveValue("");
    expect(field("Extra")).toHaveValue("");
    // What you gave it to begin with is there again.
    expect(field("Message")).toHaveValue("About: prints");
    expect(field("Name")).not.toHaveAttribute("aria-invalid");
    await fill();
    await userEvent.click(button());
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(2));
  });

  it("has more to say after sending, and names no address that it doesn't know", async () => {
    render(
      <MessageForm
        onSend={async () => {}}
        fields={["message"]}
        sentDetails={({ message }) => <blockquote>{message}</blockquote>}
      />,
    );
    await fill({ message: ines.message });
    await userEvent.click(button());
    expect(await screen.findByText(ines.message, { selector: "blockquote" })).toBeVisible();
    expect(part("message-form-sent")).not.toHaveTextContent("The answer goes to");
  });

  it("posts to its action without a script", () => {
    const page = document.createElement("div");
    const draw = (props: MessageFormProps) => {
      page.innerHTML = renderToString(<MessageForm {...props} />);
      return page.querySelector("form") as HTMLFormElement;
    };
    const sent = draw({ action: "/contact" });
    expect(sent).toHaveAttribute("action", "/contact");
    expect(sent).toHaveAttribute("method", "post");
    // The browser itself says what is missing then.
    expect(sent).not.toHaveAttribute("novalidate");
    expect([...sent.elements].map((one) => (one as HTMLInputElement).name).filter(Boolean)).toEqual(
      ["name", "email", "message"],
    );
    expect(sent).not.toHaveAttribute("enctype");
    expect(draw({ action: "/contact", fields: ["files"] })).toHaveAttribute(
      "enctype",
      "multipart/form-data",
    );
    // Nothing that was typed ever lands in the page's address.
    expect(draw({ onSend: async () => {} })).toHaveAttribute("method", "post");
  });

  it("starts with what a server has said already", async () => {
    const { container, rerender } = render(
      <MessageForm
        defaultState={{
          status: "error",
          values: { ...ines, email: "ines@" },
          errors: { email: "No such address." },
        }}
      />,
    );
    expect(field("Name")).toHaveValue(ines.name);
    expect(field("Email address")).toHaveValue("ines@");
    expect(field("Email address")).toHaveAccessibleDescription("No such address.");
    expect(document.body).toHaveFocus();

    rerender(
      <MessageForm
        key="failed"
        mailTo="hello@example.com"
        defaultState={{ status: "error", values: ines, message: "Too many messages." }}
      />,
    );
    expect(screen.getByText("Too many messages.")).toBeVisible();
    expect(mail().body).toContain(ines.message);

    rerender(<MessageForm key="done" defaultState={{ status: "done", values: ines }} />);
    expect(part("message-form-sent")).toHaveTextContent("The answer goes to ines@example.com.");
    await act(async () => {});
    expect(document.body).toHaveFocus();
    await expectNoA11yViolations(container);
    // The form behind it isn't the one that was sent.
    await userEvent.click(screen.getByRole("button", { name: "Send another" }));
    await waitFor(() => expect(field("Name")).toHaveValue(""));
  });

  it("tells that there is no connection before anybody presses", async () => {
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    render(<MessageForm onSend={async () => {}} />);
    expect(await screen.findByText(/You're offline\./)).toBeVisible();
    onLine.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event("online")));
    expect(screen.queryByText(/You're offline\./)).toBeNull();
  });

  it("lists the errors on top from the fourth on", async () => {
    render(
      <MessageForm
        onSend={async () => {}}
        fields={["name", { name: "company", required: true }, "email", "message"]}
      />,
    );
    await userEvent.click(button());
    const summary = await screen.findByRole("group", { name: "Check these answers" });
    expect(
      within(summary)
        .getAllByRole("link")
        .map((one) => one.textContent),
    ).toEqual([
      "Name: Enter your name.",
      "Company: Enter your company.",
      "Email address: Enter your email address.",
      "Message: Write your message.",
    ]);
    expect(field("Name")).toHaveFocus();
  });

  it("keeps what was typed while the fields change, and sends only those that show", async () => {
    const onSend = vi.fn();
    const seen: MessageFormValues[] = [];
    render(<Router onSend={onSend} onValuesChange={(values) => seen.push(values)} />);
    await userEvent.type(field(/Order number/), "77");
    await userEvent.type(field("Message"), "Hello");
    const topic = screen.getByRole("combobox");
    topic.focus();
    await userEvent.selectOptions(topic, "Other");
    expect(screen.queryByRole("textbox", { name: /Order number/ })).toBeNull();
    // It stands alone in its row now, and somebody is still in it.
    expect(topic).toHaveFocus();
    expect(field("Message")).toHaveValue("Hello");
    await userEvent.selectOptions(screen.getByRole("combobox"), "Order");
    expect(field(/Order number/)).toHaveValue("77");
    await userEvent.selectOptions(screen.getByRole("combobox"), "Other");
    await userEvent.click(button());
    expect(onSend.mock.calls[0]?.[0]).toEqual({ topic: "Other", message: "Hello" });
    expect(seen.at(-1)).toEqual({ topic: "Other", order: "77", message: "Hello" });
  });

  it("leaves the values to you if you want them", async () => {
    const { container } = render(<Kept />);
    await userEvent.type(field("Name"), "s");
    expect(field("Name")).toHaveValue("INESS");
    expect(container.querySelector("output")).toHaveTextContent('{"name":"INESS","last":"name"}');
  });

  it("asks for files with the browser's own field, or with one of yours", async () => {
    const onSend = vi.fn();
    const { rerender } = render(
      <MessageForm
        onSend={onSend}
        fields={["message", { name: "files", props: { accept: "image/*" } }]}
      />,
    );
    const files = screen.getByLabelText("Files (optional)");
    expect(files).toHaveAttribute("type", "file");
    expect(files).toHaveAttribute("multiple");
    expect(files).toHaveAttribute("accept", "image/*");
    await fill({ message: ines.message });
    await userEvent.click(button());
    // Not the empty file that a browser sends for a field that nobody used.
    expect(onSend.mock.calls[0]?.[0]).toEqual({ message: ines.message, files: [] });

    rerender(
      <MessageForm
        key="upload"
        onSend={onSend}
        controls={{ files: FileUpload }}
        fields={["message", "files"]}
      />,
    );
    expect(document.querySelector("[data-slot=file-upload]")).toBeVisible();
    // As many as the browser's own field takes.
    expect(document.querySelector("[data-slot=file-upload-picker]")).toHaveAttribute("multiple");
    await fill({ message: ines.message });
    await userEvent.click(button());
    expect(onSend.mock.calls[1]?.[0]).toEqual({ message: ines.message, files: [] });
  });

  it("takes controls of your own", async () => {
    const onSend = vi.fn();
    render(
      <MessageForm
        onSend={onSend}
        controls={{ tel: PhoneInput }}
        fields={[{ name: "phone", props: { defaultCountry: "PT" } }, "message"]}
      />,
    );
    const phone = field("Phone number (optional)");
    expect(phone).toHaveAttribute("data-slot", "phone-input-number");
    await userEvent.type(phone, "912345678");
    await fill({ message: ines.message });
    await userEvent.click(button());
    expect(onSend.mock.calls[0]?.[0]).toEqual({
      phone: "+351912345678",
      message: ines.message,
    });
  });

  it("takes fields of yours between its own and the button", async () => {
    const onSend = vi.fn();
    const onSubmit = vi.fn();
    render(
      <MessageForm onSend={onSend} onSubmit={onSubmit} trap>
        <p>Read our hours first.</p>
      </MessageForm>,
    );
    const words = screen.getByText("Read our hours first.");
    expect(field("Message").compareDocumentPosition(words)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(words.compareDocumentPosition(button())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    await fill();
    await userEvent.click(button());
    expect(onSubmit).toHaveBeenCalledOnce();
    const formData: FormData | undefined = onSend.mock.calls[0]?.[1].formData;
    expect([...(formData?.keys() ?? [])]).toEqual(
      expect.arrayContaining(["more_details_2", "more_details_2_ms", "name", "email", "message"]),
    );
  });

  it("speaks another language in every sentence", async () => {
    render(
      <MessageForm
        onSend={() => Promise.reject(new Error("offline"))}
        onError={() => {}}
        sendLabel="Enviar"
        mailTo="hello@example.com"
        fields={["email", "phone", "message"]}
        labels={{
          email: "Correo",
          phone: "Teléfono",
          message: "Mensaje",
          optional: "(opcional)",
          missing: (name) => (name === "email" ? "Escribe tu correo." : "Escribe algo."),
          failed: "No se ha enviado.",
          mail: (address) => <>O por correo a {address}.</>,
          subject: "Mensaje de la página",
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(field("Correo")).toHaveAccessibleDescription("Escribe tu correo.");
    expect(field("Teléfono (opcional)")).toBeVisible();
    await userEvent.type(field("Correo"), ines.email);
    await userEvent.type(field("Mensaje"), "Hola");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByText("No se ha enviado.")).toBeVisible();
    expect(screen.getByText(/O por correo a/)).toHaveTextContent(
      "O por correo a hello@example.com.",
    );
    expect(mail()).toEqual({
      to: "hello@example.com",
      subject: "Mensaje de la página",
      body: "Correo: ines@example.com\n\nHola",
    });
  });

  it("goes back to its first values when it is reset, and forgets what a server said", async () => {
    render(
      <MessageForm
        onSend={async () => ({ message: "Too many messages." })}
        defaultValues={{ name: "Ines" }}
      >
        <button type="reset">Empty</button>
      </MessageForm>,
    );
    await fill({ email: ines.email, message: ines.message });
    await userEvent.click(button());
    expect(await screen.findByText("Too many messages.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Empty" }));
    await waitFor(() => expect(field("Message")).toHaveValue(""));
    expect(field("Name")).toHaveValue("Ines");
    expect(screen.queryByText("Too many messages.")).toBeNull();
  });

  it("lets go of the request when it leaves the page", async () => {
    let signal: AbortSignal | undefined;
    const { unmount } = render(
      <MessageForm
        onSend={(_, details) => {
          signal = details.signal;
          return new Promise(() => {});
        }}
      />,
    );
    await fill();
    await userEvent.click(button());
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
  });

  it("keeps what was typed before React woke the page", async () => {
    const onSend = vi.fn();
    const page = <MessageForm onSend={onSend} topics={["An order", "Press"]} />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    await fill();
    await userEvent.selectOptions(screen.getByRole("combobox"), "Press");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = await act(async () => hydrateRoot(container, page));
    onTestFinished(() => {
      act(() => root.unmount());
      container.remove();
    });
    expect(consoleError).not.toHaveBeenCalled();
    expect(field("Name")).toHaveValue(ines.name);
    expect(field("Message")).toHaveValue(ines.message);
    await userEvent.type(field("Message"), "!");
    await userEvent.click(button());
    expect(onSend.mock.calls[0]?.[0]).toEqual({
      ...ines,
      message: `${ines.message}!`,
      topic: "Press",
    });
  });

  it("passes on props, a class and a ref", () => {
    const ref = createRef<HTMLFormElement>();
    render(<MessageForm ref={ref} id="contact" className="max-w-lg" layout="stacked" size="lg" />);
    expect(ref.current).toBe(form());
    expect(form()).toHaveAttribute("id", "contact");
    expect(form()).toHaveAttribute("data-slot", "message-form");
    expect(form()).toHaveAttribute("data-layout", "stacked");
    expect(form()).toHaveAttribute("data-size", "lg");
    expect(form()).toHaveClass("max-w-lg");
  });
});

describe("a draft", () => {
  const draft = (props?: MessageFormProps) => <MessageForm keepDraft="contact" {...props} />;

  it("survives a reload, and is gone once it was sent", async () => {
    const { unmount } = render(draft());
    await fill();
    unmount();
    const again = render(draft({ onSend: async () => {} }));
    await waitFor(() => expect(field("Message")).toHaveValue(ines.message));
    expect(field("Name")).toHaveValue(ines.name);
    await userEvent.click(button());
    expect(await screen.findByText("We have your message")).toBeVisible();
    expect(sessionStorage).toHaveLength(0);
    again.unmount();
    render(draft());
    await act(async () => {});
    expect(field("Message")).toHaveValue("");
  });

  it("is kept under its name and never without one", async () => {
    const { unmount } = render(draft({ keepDraft: false }));
    await fill();
    unmount();
    expect(sessionStorage).toHaveLength(0);
    const second = render(draft());
    await fill({ message: "Hello" });
    second.unmount();
    render(draft({ keepDraft: "another" }));
    await act(async () => {});
    expect(field("Message")).toHaveValue("");
  });

  it("gives way to what somebody has typed already", async () => {
    const { unmount } = render(draft());
    await fill();
    unmount();
    const container = document.createElement("div");
    container.innerHTML = renderToString(draft());
    document.body.append(container);
    await userEvent.type(field("Message"), "Quite another thing");
    const root = await act(async () => hydrateRoot(container, draft()));
    onTestFinished(() => {
      act(() => root.unmount());
      container.remove();
    });
    await waitFor(() => expect(field("Name")).toHaveValue(ines.name));
    expect(field("Message")).toHaveValue("Quite another thing");
  });
});

describe("a layout of your own", () => {
  it("stands on the hook and the parts", async () => {
    const answer = later<MessageFormAnswer>();
    const onSend = vi.fn((_: MessageFormValues) => answer.promise);
    render(<Question onSend={onSend} />);
    await userEvent.type(field("Message"), "How long?");
    await userEvent.type(field("Where to?"), ines.email);
    await userEvent.click(screen.getByRole("button", { name: "idle" }));
    expect(screen.getByRole("button", { name: "pending" })).toBeVisible();
    expect(onSend.mock.calls[0]?.[0]).toEqual({ message: "How long?", email: ines.email });
    await act(async () => answer.resolve({ errors: { email: "Unknown.", other: "Closed." } }));
    expect(field("Where to?")).toHaveAccessibleDescription("Unknown.");
    expect(screen.getByText("Closed.")).toBeVisible();
    expect(screen.getByRole("button", { name: "error" })).toBeVisible();
  });

  it("makes the form's data of the values where there is no form", async () => {
    const seen: [string, FormDataEntryValue][] = [];
    render(
      <Bare
        onSend={(_, { formData }) => {
          seen.push(...formData.entries());
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(seen).toEqual([
      ["message", "Hello"],
      ["tags", "a"],
      ["tags", "b"],
      ["agreed", "on"],
    ]);
  });

  it("draws the answer alone", async () => {
    const onAgain = vi.fn();
    const ref = createRef<HTMLElement>();
    const { container, rerender } = render(
      <MessageFormSent
        ref={ref}
        className="mt-8"
        email="<img src=x onerror=alert(1)>"
        reply="We answer on Monday."
        headingLevel={3}
        onAgain={onAgain}
      >
        <p>Your number is 77.</p>
      </MessageFormSent>,
    );
    expect(ref.current).toHaveClass("mt-8");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("We have your message");
    expect(ref.current).toHaveTextContent("The answer goes to <img src=x onerror=alert(1)>.");
    expect(ref.current?.querySelector("img")).toBeNull();
    expect(screen.getByText("Your number is 77.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Send another" }));
    expect(onAgain).toHaveBeenCalledOnce();
    expect(document.body).not.toBe(ref.current);
    await expectNoA11yViolations(container);
    rerender(<MessageFormSent />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container).toHaveTextContent(/^We have your message$/);
  });
});
