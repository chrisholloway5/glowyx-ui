import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ecCertificate,
  ecKey,
  oldCertificate,
  rsaCertificate,
  rsaKey,
  rsaKeyOne,
} from "../../../test/certificates.js";
import { type CertificateInfo, readCertificate } from "../../lib/certificate-field-read.js";
import { CertificateField, type CertificateFieldProps } from "./certificate-field.js";
import { Field as AppField, FieldLabel } from "./field.js";

const now = "2027-03-01T12:00:00Z";
const server = readCertificate(ecCertificate) as CertificateInfo;

function Field(props: CertificateFieldProps) {
  return <CertificateField locale="en-US" timeZone="UTC" now={now} {...props} />;
}

const box = (name = "Certificate") => screen.getByRole<HTMLTextAreaElement>("textbox", { name });
const queryBox = (name = "Certificate") => screen.queryByRole("textbox", { name });
const slot = (name: string) => document.querySelector(`[data-slot=certificate-field-${name}]`);

/** The reader comes after the first draw. */
const ready = () => act(async () => void (await import("../../lib/certificate-field-read.js")));

async function paste(text: string, name?: string) {
  await ready();
  fireEvent.change(box(name), { target: { value: text } });
}

/** A file whose text comes when the test says so. */
function lateFile() {
  let send = (_text: string) => {};
  const file = new File(["x"], "site.pem");
  Object.defineProperty(file, "text", {
    value: () => new Promise<string>((resolve) => (send = resolve)),
  });
  return { file, send: (text: string) => act(async () => send(text)) };
}

const choose = (file: File, at = 0) =>
  fireEvent.change(document.querySelectorAll("input[type=file]")[at] as Element, {
    target: { files: [file] },
  });

describe("CertificateField", () => {
  it("says whose a pasted certificate is, who gave it out, how long it holds and for what", async () => {
    const onValueChange = vi.fn();
    render(<Field onValueChange={onValueChange} />);
    await paste(rsaCertificate);
    const facts = slot("facts") as HTMLElement;
    expect(facts).toHaveTextContent("app.example.com");
    expect(facts).toHaveTextContent("*.api.example.com");
    expect(facts).toHaveTextContent("January 1, 2036");
    expect(facts).toHaveTextContent("40:CE:CE");
    expect(queryBox()).toBeNull();
    expect(onValueChange.mock.lastCall?.[0]).toEqual({ certificate: rsaCertificate });
    expect(onValueChange.mock.lastCall?.[1].info.subject).toBe("app.example.com");
    await screen.findByText(
      "Certificate for app.example.com from app.example.com, valid until January 1, 2036",
    );
  });

  it("takes a file", async () => {
    render(<Field />);
    const { file, send } = lateFile();
    await ready();
    choose(file);
    await send(rsaCertificate);
    expect(slot("facts")).toHaveTextContent("app.example.com");
  });

  it("says that a file can't be read", async () => {
    render(<Field />);
    const file = new File(["x"], "site.pem");
    Object.defineProperty(file, "text", { value: () => Promise.reject(new Error("gone")) });
    choose(file);
    await waitFor(() => expect(slot("problem")).toHaveTextContent("This file couldn't be read"));
  });

  it("doesn't fill from a file that is read after the person typed", async () => {
    const onValueChange = vi.fn();
    render(<Field onValueChange={onValueChange} />);
    const { file, send } = lateFile();
    await ready();
    choose(file);
    await paste("typed meanwhile");
    await send(rsaCertificate);
    expect(box().value).toBe("typed meanwhile");
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("takes the later of two files", async () => {
    render(<Field />);
    const first = lateFile();
    const second = lateFile();
    await ready();
    choose(first.file);
    choose(second.file);
    await second.send(ecCertificate);
    await first.send(rsaCertificate);
    expect(slot("facts")).toHaveTextContent("Örebro Ljus");
  });

  it("drops a late file when the value came from outside, and after it is gone", async () => {
    const onValueChange = vi.fn();
    const view = render(<Field value={{}} onValueChange={onValueChange} />);
    const { file, send } = lateFile();
    await ready();
    choose(file);
    view.rerender(<Field value={{ certificate: "new" }} onValueChange={onValueChange} />);
    await send(rsaCertificate);
    expect(onValueChange).not.toHaveBeenCalled();

    const late = lateFile();
    choose(late.file);
    view.unmount();
    await late.send(rsaCertificate);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("drops a late file when it became disabled meanwhile", async () => {
    const onValueChange = vi.fn();
    const view = render(<Field onValueChange={onValueChange} />);
    const { file, send } = lateFile();
    choose(file);
    view.rerender(<Field disabled onValueChange={onValueChange} />);
    await send(rsaCertificate);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("says that a key is not a certificate, and keeps none of it", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<Field onValueChange={onValueChange} />);
    await paste(rsaKey);
    expect(slot("problem")).toHaveTextContent("This is a key, not a certificate");
    expect(container.innerHTML).not.toContain("PRIVATE");
    expect(box().value).toBe("");
    expect(onValueChange.mock.lastCall?.[0]).toEqual({ certificate: "" });
  });

  it("moves a key that came with the certificate to the key", async () => {
    const onValueChange = vi.fn();
    render(<Field parts={["certificate", "key"]} onValueChange={onValueChange} />);
    await paste(`${rsaCertificate}${rsaKey}`);
    const [value] = onValueChange.mock.lastCall ?? [];
    expect(value.certificate).toBe(rsaCertificate);
    expect(value.key).toBe(rsaKey);
    expect(slot("fit")).toHaveTextContent("The key fits the certificate");
  });

  it("says what isn't a certificate once the line has ended or the field is left", async () => {
    render(<Field />);
    await paste("hello");
    expect(slot("problem")).toBeNull();
    fireEvent.blur(box());
    expect(slot("problem")).toHaveTextContent("This isn't a certificate in PEM form");
    expect(box()).toBeInvalid();
    await paste(rsaCertificate.replace("MII", "!!!"));
    expect(slot("problem")).toHaveTextContent("This certificate can't be read");
  });

  it("counts a chain", async () => {
    render(<Field />);
    await paste(`${rsaCertificate}${ecCertificate}`);
    expect(slot("chain")).toHaveTextContent("2 certificates. The first one counts.");
  });

  it("says when it ends soon, has ended or doesn't hold yet", async () => {
    const value = { certificate: rsaCertificate };
    const view = render(<Field value={value} now="2035-12-20T00:00:00Z" />);
    await ready();
    expect(slot("state")).toHaveTextContent("Ends in 12 days");
    view.rerender(<Field value={value} now="2035-12-20T00:00:00Z" warnDays={5} />);
    expect(slot("state")).toBeNull();
    view.rerender(<Field value={value} now="2036-01-01T00:00:01Z" />);
    expect(slot("state")).toHaveTextContent("Ended on January 1, 2036");
    view.rerender(<Field value={value} now="2025-12-31T00:00:00Z" />);
    expect(slot("state")).toHaveTextContent("Not valid before January 1, 2026");
  });

  it("looks at the clock of the reader without now", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2040-01-01T00:00:00Z"));
    render(<CertificateField locale="en-US" value={{ certificate: rsaCertificate }} />);
    await ready();
    expect(slot("state")).toHaveTextContent("Ended");
    vi.useRealTimers();
  });

  it("says when the expected name is not covered", async () => {
    const value = { certificate: rsaCertificate };
    const view = render(<Field value={value} expectedName="shop.example.com" />);
    await ready();
    expect(slot("name")).toHaveTextContent("It doesn't cover shop.example.com");
    for (const name of ["APP.example.com", "v2.api.example.com", "192.0.2.10"]) {
      view.rerender(<Field value={value} expectedName={name} />);
      expect(slot("name")).toBeNull();
    }
    view.rerender(<Field value={value} expectedName="a.b.api.example.com" />);
    expect(slot("name")).not.toBeNull();
  });

  it("says whether the key fits", async () => {
    const view = render(
      <Field parts={["certificate", "key"]} value={{ certificate: rsaCertificate }} />,
    );
    await ready();
    expect(slot("fit")).toBeNull();
    const rerender = (key: string) =>
      view.rerender(
        <Field parts={["certificate", "key"]} value={{ certificate: rsaCertificate, key }} />,
      );
    rerender(rsaKeyOne);
    expect(slot("fit")).toHaveTextContent("The key fits the certificate");
    rerender(ecKey);
    expect(slot("fit")).toHaveTextContent("The key doesn't fit the certificate");
    rerender("-----BEGIN ENCRYPTED PRIVATE KEY-----\nAAAA\n-----END ENCRYPTED PRIVATE KEY-----");
    expect(slot("fit")).toHaveTextContent("Not checked whether the key fits");
    expect(slot("key-added")).toHaveTextContent("locked with a password");
  });

  it("never shows the key again, and sends it with the form", async () => {
    const { container } = render(
      <form>
        <Field name="tls" parts={["certificate", "key"]} />
      </form>,
    );
    await paste(rsaCertificate);
    await paste(rsaKey, "Private key");
    expect(slot("key-added")).toHaveTextContent("Private key added");
    expect(queryBox("Private key")).toBeNull();
    expect(container.innerHTML).not.toContain("PRIVATE");
    const data = new FormData(container.querySelector("form") as HTMLFormElement);
    expect(data.get("tls.certificate")).toBe(rsaCertificate);
    expect(data.get("tls.key")).toBe(rsaKey);
  });

  it("writes no key on a server or after a new load", () => {
    const html = renderToString(
      <Field name="tls" parts={["certificate", "key"]} defaultValue={{ key: rsaKey }} />,
    );
    expect(html).not.toContain("PRIVATE");
    expect(renderToString(<Field defaultValue={{ certificate: rsaKey }} />)).not.toContain(
      "PRIVATE",
    );
  });

  it("says that the certificate was given where the key belongs", async () => {
    render(<Field parts={["key"]} />);
    await paste(rsaCertificate, "Private key");
    fireEvent.blur(box("Private key"));
    expect(slot("problem")).toHaveTextContent("This is a certificate, not a key");
    await paste("hello", "Private key");
    fireEvent.blur(box("Private key"));
    expect(slot("problem")).toHaveTextContent("This isn't a private key in PEM form");
  });

  it("gives the one part the plain name", async () => {
    const { container } = render(
      <form>
        <Field name="cert" defaultValue={{ certificate: rsaCertificate }} />
      </form>,
    );
    const data = new FormData(container.querySelector("form") as HTMLFormElement);
    expect(data.get("cert")).toBe(rsaCertificate);
  });

  it("goes back to the default when the form is reset", async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <form>
        <Field onValueChange={onValueChange} />
      </form>,
    );
    await paste(rsaCertificate);
    act(() => (container.querySelector("form") as HTMLFormElement).reset());
    expect(box().value).toBe("");
  });

  it("empties a part on Replace and puts the focus in its field", async () => {
    const user = userEvent.setup();
    render(<Field />);
    await paste(rsaCertificate);
    await user.click(screen.getByRole("button", { name: "Replace certificate" }));
    expect(box()).toHaveFocus();
    expect(box().value).toBe("");
  });

  it("shows only facts of what the server has, until Replace", async () => {
    const user = userEvent.setup();
    render(<Field stored={{ ...server, fingerprint: "AB:CD" }} />);
    expect(slot("facts")).toHaveTextContent("Örebro Ljus");
    expect(slot("facts")).toHaveTextContent("AB:CD");
    expect(queryBox()).toBeNull();
    await user.click(screen.getByRole("button", { name: "Replace" }));
    expect(box()).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Keep the current one" }));
    expect(slot("facts")).toHaveTextContent("Örebro Ljus");
    expect(screen.getByRole("button", { name: "Replace" })).toHaveFocus();
  });

  it("keeps the focus when the server's certificate goes while Replace has it", async () => {
    const view = render(<Field stored={server} />);
    act(() => screen.getByRole("button", { name: "Replace" }).focus());
    view.rerender(<Field />);
    expect(box()).toHaveFocus();
  });

  it("keeps the focus when it becomes read-only while Replace has it", async () => {
    const view = render(<Field stored={server} />);
    act(() => screen.getByRole("button", { name: "Replace" }).focus());
    view.rerender(<Field stored={server} readOnly />);
    expect(screen.queryByRole("button", { name: "Replace" })).toBeNull();
    expect(slot("root") ?? document.querySelector("[data-slot=certificate-field]")).toHaveFocus();
  });

  it("asks for what is required, and takes disabled and read-only", () => {
    const view = render(<Field required parts={["certificate", "key"]} />);
    expect(box()).toBeRequired();
    expect(box("Private key")).toBeRequired();
    view.rerender(<Field disabled />);
    expect(box()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Choose a file" })).toBeDisabled();
    view.rerender(<Field readOnly />);
    expect(box()).toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: "Choose a file" })).toBeNull();
  });

  it("keeps its own names inside a Field", () => {
    render(
      <AppField>
        <FieldLabel>Server</FieldLabel>
        <Field parts={["certificate", "key"]} />
      </AppField>,
    );
    expect(box().id).not.toBe(box("Private key").id);
  });

  it("doesn't fill from a late file though the text is as it was again", async () => {
    render(<Field />);
    const { file, send } = lateFile();
    await ready();
    choose(file);
    await paste("a");
    await paste("");
    await send(rsaCertificate);
    expect(box().value).toBe("");
  });

  it("says nothing about a late file that can't be read once another was chosen", async () => {
    render(<Field />);
    let fail = () => {};
    const first = new File(["x"], "a.pem");
    Object.defineProperty(first, "text", {
      value: () => new Promise((_, reject) => (fail = () => reject(new Error("gone")))),
    });
    choose(first);
    choose(lateFile().file);
    await act(async () => fail());
    expect(slot("problem")).toBeNull();
  });

  it("shows no problem for an emptied or untouched field, and hides one while typing again", async () => {
    render(<Field />);
    fireEvent.blur(box());
    expect(slot("problem")).toBeNull();
    await paste(rsaCertificate);
    fireEvent.click(screen.getByRole("button", { name: "Replace certificate" }));
    expect(slot("problem")).toBeNull();
    await paste("hel");
    fireEvent.blur(box());
    await paste("hell");
    expect(slot("problem")).toBeNull();
  });

  it("puts the focus in the field of the part that is replaced", async () => {
    const user = userEvent.setup();
    render(<Field parts={["certificate", "key"]} />);
    await paste(rsaCertificate);
    await paste(rsaKey, "Private key");
    expect(slot("key-added")).not.toHaveTextContent("password");
    await user.click(screen.getByRole("button", { name: "Replace private key" }));
    expect(box("Private key")).toHaveFocus();
  });

  it("writes the serial left to right with a copy button, and unknown where there is no name", async () => {
    render(<Field value={{ certificate: oldCertificate }} />);
    await ready();
    const facts = slot("facts") as HTMLElement;
    expect(facts).toHaveTextContent("NamesUnknown");
    expect(facts.querySelectorAll("button")).toHaveLength(1);
    expect(facts.querySelectorAll("bdi[dir=ltr]")).toHaveLength(1);
    expect(slot("chain")).toBeNull();
    expect(slot("fit")).toBeNull();
  });

  it("asks nothing about a key or a chain that it doesn't take or show", async () => {
    render(<Field value={{ certificate: rsaCertificate, key: rsaKey }} />);
    await ready();
    expect(slot("fit")).toBeNull();
    expect(document.querySelector("textarea[hidden]")).toBeNull();
  });

  it("shows nothing of the entered chain beside what the server has", async () => {
    const value = { certificate: `${rsaCertificate}${ecCertificate}`, key: rsaKey };
    render(<Field stored={server} value={value} parts={["certificate", "key"]} />);
    await ready();
    expect(slot("chain")).toBeNull();
    expect(slot("fit")).toBeNull();
  });

  it("takes Replace and Keep out of use when disabled, and Keep away when read-only", () => {
    const view = render(<Field stored={server} disabled />);
    expect(screen.getByRole("button", { name: "Replace" })).toBeDisabled();
    view.rerender(<Field stored={server} />);
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    view.rerender(<Field stored={server} disabled />);
    expect(screen.getByRole("button", { name: "Keep the current one" })).toBeDisabled();
    view.rerender(<Field stored={server} readOnly />);
    expect(screen.queryByRole("button", { name: "Keep the current one" })).toBeNull();
  });

  it("drops a late file when it became read-only, and forgets a refused text on reset", async () => {
    const onValueChange = vi.fn();
    const view = render(
      <form>
        <Field onValueChange={onValueChange} />
      </form>,
    );
    const form = view.container.querySelector("form") as HTMLFormElement;
    await paste(rsaKey);
    expect(slot("problem")).not.toBeNull();
    act(() => form.reset());
    expect(slot("problem")).toBeNull();
    onValueChange.mockClear();
    const { file, send } = lateFile();
    choose(file);
    view.rerender(
      <form>
        <Field readOnly onValueChange={onValueChange} />
      </form>,
    );
    await send(rsaCertificate);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("still sends the default after a reset", () => {
    const { container } = render(
      <form>
        <Field name="c" defaultValue={{ certificate: rsaCertificate }} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    act(() => form.reset());
    expect(new FormData(form).get("c")).toBe(rsaCertificate);
  });

  it("takes the words of another language", async () => {
    render(<Field labels={{ certificate: "Zertifikat" }} />);
    expect(box("Zertifikat")).toBeVisible();
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<CertificateField ref={ref} className="opacity-50" size="lg" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(container.firstElementChild).toHaveAttribute("data-size", "lg");
  });

  it("has no axe violations", async () => {
    render(<Field parts={["certificate", "key"]} value={{ certificate: rsaCertificate }} />);
    await ready();
    await expectNoA11yViolations(document.body);
  });
});
