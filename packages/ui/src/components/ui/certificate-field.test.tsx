import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ecCertificate,
  ecKey,
  oldCertificate,
  rsaCertificate,
  rsaKey,
  rsaKeyOne,
} from "../../../test/certificates.js";
import { passTime } from "../../../test/pass-time.js";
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

const said = () =>
  document.querySelector("[data-slot=certificate-field] > [data-slot=announcer]")?.textContent;
const ends = { from: "2026-01-01T00:00:00Z", to: "2036-01-01T00:00:00Z" };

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
    configurable: true,
    writable: true,
    value: () => new Promise<string>((resolve) => (send = resolve)),
  });
  return { file, send: (text: string) => act(async () => send(text)) };
}

/** The fields start again once the browser has emptied its own. */
const reset = (form: HTMLFormElement | null) =>
  act(async () => {
    form?.reset();
    await new Promise((done) => setTimeout(done, 20));
  });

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
    vi.useFakeTimers({ toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    const at = async (time: string, props?: CertificateFieldProps) => {
      vi.setSystemTime(new Date(time));
      const view = render(<Field value={{ certificate: rsaCertificate }} {...props} />);
      await ready();
      const text = slot("state")?.textContent;
      view.unmount();
      return text;
    };
    expect(await at("2035-12-20T00:00:00Z")).toBe("Ends in 12 days");
    expect(await at("2035-12-20T00:00:00Z", { warnDays: 5 })).toBeUndefined();
    expect(await at("2036-01-01T00:00:01Z")).toBe("Ended on January 1, 2036");
    expect(await at("2025-12-31T00:00:00Z")).toBe("Not valid before January 1, 2026");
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
    await reset(container.querySelector("form"));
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

  it("drops a file that was chosen before the form was reset", async () => {
    const { container } = render(
      <form>
        <Field />
      </form>,
    );
    const { file, send } = lateFile();
    await ready();
    choose(file);
    await reset(container.querySelector("form"));
    await send(rsaCertificate);
    expect(slot("facts")).toBeNull();
  });

  it("says so when the reader of certificates doesn't load, and sends the text all the same", async () => {
    vi.doMock("../../lib/certificate-field-read.js", () => {
      throw new Error("no network");
    });
    onTestFinished(() => vi.doUnmock("../../lib/certificate-field-read.js"));
    const { container } = render(<Field name="c" />);
    fireEvent.change(box(), { target: { value: rsaCertificate } });
    await waitFor(() => expect(slot("no-reader")).toHaveTextContent("It can't be read here"));
    expect(box()).toBeValid();
    expect(container.querySelector<HTMLTextAreaElement>("textarea[hidden]")?.value).toBe(
      rsaCertificate,
    );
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
    await reset(form);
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

  it("still sends the default after a reset", async () => {
    const { container } = render(
      <form>
        <Field name="c" defaultValue={{ certificate: rsaCertificate }} />
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    await reset(form);
    expect(new FormData(form).get("c")).toBe(rsaCertificate);
  });

  it("tells the app when the current one is kept after all, and forgets what was entered", async () => {
    const onValueChange = vi.fn();
    render(<Field stored={server} parts={["certificate", "key"]} onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    await paste(rsaCertificate);
    await paste(rsaKey, "Private key");
    const late = lateFile();
    fireEvent.click(screen.getByRole("button", { name: "Replace certificate" }));
    choose(late.file);
    fireEvent.click(screen.getByRole("button", { name: "Keep the current one" }));
    expect(onValueChange.mock.lastCall).toEqual([{}, { info: undefined }]);
    onValueChange.mockClear();
    await late.send(rsaCertificate);
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(box().value).toBe("");
    expect(box("Private key").value).toBe("");
  });

  it("shows what the server has once it has the new one, and starts empty on the next Replace", async () => {
    const parts = ["certificate", "key"] as const;
    const view = render(<Field stored={server} parts={parts} />);
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    await paste(rsaCertificate);
    await paste(rsaKey, "Private key");
    const next = readCertificate(rsaCertificate) as CertificateInfo;
    // The same facts in a new object are no news: somebody is still at work.
    view.rerender(<Field stored={{ ...server }} parts={parts} />);
    expect(slot("key-added")).not.toBeNull();
    view.rerender(<Field stored={next} parts={parts} />);
    expect(slot("key-added")).toBeNull();
    expect(screen.queryByRole("button", { name: "Keep the current one" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(box("Private key").value).toBe("");
  });

  it("starts empty on Replace after the first certificate was stored", async () => {
    const view = render(<Field parts={["certificate", "key"]} />);
    await paste(rsaCertificate);
    await paste(rsaKey, "Private key");
    const stored = readCertificate(rsaCertificate) as CertificateInfo;
    // As another program writes the number.
    const serial = `0x${stored.serial.replaceAll(":", "").toLowerCase()}`;
    view.rerender(<Field parts={["certificate", "key"]} stored={{ ...stored, serial }} />);
    expect(slot("key-added")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(slot("key-added")).toBeNull();
    expect(box("Private key").value).toBe("");
  });

  it("takes nothing away from somebody who types when the server's facts come late", async () => {
    const view = render(<Field parts={["certificate", "key"]} />);
    await paste("half a certificate");
    view.rerender(<Field parts={["certificate", "key"]} stored={server} />);
    expect(box().value).toBe("half a certificate");
    fireEvent.click(screen.getByRole("button", { name: "Keep the current one" }));
    expect(slot("facts")).toHaveTextContent("Örebro Ljus");
  });

  it("writes no key into the HTML, not even half of one that was pasted", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<Field parts={["key"]} onValueChange={onValueChange} />);
    const half = rsaKey.slice(0, 300);
    await paste(half, "Private key");
    expect(box("Private key").value).toBe(half);
    expect(container.innerHTML).not.toContain(half.slice(40, 80));
    expect(onValueChange.mock.lastCall?.[0]).toEqual({ key: half });
  });

  it("goes back to the app's text when the app takes no other", async () => {
    render(<Field parts={["certificate", "key"]} value={{ certificate: "a" }} />);
    await paste("half", "Private key");
    expect(box("Private key").value).toBe("");
    await paste("b");
    expect(box().value).toBe("a");
  });

  it("keeps both of two files that arrive in the same moment", async () => {
    const onValueChange = vi.fn();
    render(<Field parts={["certificate", "key"]} onValueChange={onValueChange} />);
    await ready();
    const [first, second] = [lateFile(), lateFile()];
    choose(first.file, 0);
    choose(second.file, 1);
    await act(async () => {
      void first.send(rsaCertificate);
      void second.send(rsaKey);
    });
    expect(slot("fit")).toHaveTextContent("The key fits the certificate");
    expect(onValueChange.mock.lastCall?.[0]).toEqual({ certificate: rsaCertificate, key: rsaKey });
  });

  it.each([
    ["Certificate", 0, "\0\u0001\uFFFDsecret bytes", "This isn't a certificate in PEM form"],
    ["Private key", 1, "0\uFFFDsecret bytes", "This isn't a private key in PEM form"],
    ["Private key", 1, rsaCertificate, "This is a certificate, not a key"],
  ])(
    "writes nothing of a wrong file into %s, and says what is wrong",
    async (name, at, text, words) => {
      const onValueChange = vi.fn();
      const { container } = render(
        <Field parts={["certificate", "key"]} onValueChange={onValueChange} />,
      );
      const { file, send } = lateFile();
      await ready();
      choose(file, at);
      await send(text);
      expect(box(name).value).toBe("");
      expect(container.innerHTML).not.toContain("secret bytes");
      expect(onValueChange).not.toHaveBeenCalled();
      expect(slot("problem")).toHaveTextContent(words);
      await waitFor(() => expect(said()).toContain(words));
    },
  );

  it("doesn't read a file that is far too large to be one", async () => {
    render(<Field />);
    const { file } = lateFile();
    const text = vi.spyOn(file, "text");
    Object.defineProperty(file, "size", { value: 2_000_000 });
    choose(file);
    expect(text).not.toHaveBeenCalled();
    expect(slot("problem")).toHaveTextContent("This isn't a certificate in PEM form");
  });

  it.each([
    ["without its lines", rsaKey.split("\n").slice(1, -2).join("\n")],
    ["that is cut", rsaKey.slice(0, 300)],
  ])("never writes a key %s that the app gives", async (_, key) => {
    const field = <Field name="tls" parts={["certificate", "key"]} defaultValue={{ key }} />;
    expect(renderToString(field)).not.toContain(key.slice(40, 80));
    const { container } = render(field);
    await ready();
    expect(box("Private key").value).toBe("");
    expect(container.innerHTML).not.toContain(key.slice(40, 80));
    expect(slot("problem")).toHaveTextContent("This isn't a private key in PEM form");
  });

  it("doesn't let the button for a file read out the text of the field", async () => {
    render(<Field parts={["key"]} />);
    await paste("half a secret", "Private key");
    const button = screen.getByRole("button", { name: "Choose a file" });
    expect(button).toHaveAccessibleDescription("Private key");
    const described = document.getElementById(button.getAttribute("aria-describedby") as string);
    expect(described?.tagName).toBe("LABEL");
  });

  it("asks the browser not to keep the texts that are sent", () => {
    const { container } = render(<Field name="tls" parts={["certificate", "key"]} />);
    for (const field of container.querySelectorAll("textarea")) {
      expect(field).toHaveAttribute("autocomplete", "off");
    }
  });

  it("says that a key was added and whether it fits, and keeps the focus in its part", async () => {
    render(<Field parts={["certificate", "key"]} />);
    await paste(rsaCertificate);
    act(() => box("Private key").focus());
    await paste(ecKey, "Private key");
    const part = document.querySelector("[data-part=key]") as HTMLElement;
    expect(part).toContainElement(document.activeElement as HTMLElement);
    // Not a button: whoever pressed Enter to be sure would take the key away again.
    expect(document.activeElement?.tagName).not.toBe("BUTTON");
    await waitFor(() =>
      expect(said()).toBe(
        "Private key added. It isn't shown again. The key doesn't fit the certificate",
      ),
    );
  });

  it("says aloud what is wrong with a text, and nothing that was there from the start", async () => {
    const view = render(<Field defaultValue={{ certificate: rsaCertificate }} />);
    await ready();
    await act(async () => void (await new Promise((done) => setTimeout(done, 200))));
    expect(said()).toBe("");
    view.unmount();
    render(<Field />);
    await paste(rsaKey);
    await waitFor(() => expect(said()).toBe("This is a key, not a certificate"));
  });

  it("says that a key was left out where none is asked for, and when half of one came along", async () => {
    const view = render(<Field />);
    await paste(`${rsaCertificate}${rsaKey}`);
    expect(slot("left-out")).toHaveTextContent("A private key stood in the text. It was left out.");
    view.unmount();
    const onValueChange = vi.fn();
    render(<Field parts={["certificate", "key"]} onValueChange={onValueChange} />);
    await paste(`${rsaCertificate}${rsaKey.slice(0, 200)}`);
    expect(onValueChange.mock.lastCall?.[0]).toEqual({ certificate: rsaCertificate });
    expect(slot("left-out")).not.toBeNull();
    await paste(rsaKey, "Private key");
    expect(slot("left-out")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Replace certificate" }));
    expect(slot("left-out")).toBeNull();
  });

  it("takes a key out of the field for a certificate, whatever kind it is", async () => {
    const { container } = render(<Field />);
    for (const kind of ["EC ", "ENCRYPTED ", "OPENSSH ", "PGP "]) {
      const label = `${kind}${["PRIVATE", "KEY"].join(" ")}${kind === "PGP " ? " BLOCK" : ""}`;
      await paste(`-----BEGIN ${label}-----\nsecretbytes\n-----END ${label}-----`);
      expect(box().value, kind).toBe("");
      expect(container.innerHTML, kind).not.toContain("secretbytes");
      expect(slot("problem")).toHaveTextContent("This is a key, not a certificate");
    }
  });

  it("reads a text of nothing but first lines at once", async () => {
    render(<Field parts={["key"]} />);
    const many = `-----BEGIN ${["PRIVATE", "KEY"].join(" ")}-----\n`.repeat(20_000);
    const start = performance.now();
    await paste(many, "Private key");
    expect(performance.now() - start).toBeLessThan(2000);
  });

  it("says Unknown for a day of the server's that is none, and calls nothing good", async () => {
    render(<Field stored={{ ...server, from: "", to: "soon" }} />);
    expect(slot("facts")).toHaveTextContent("Valid fromUnknown");
    expect(slot("facts")).toHaveTextContent("Valid untilUnknown");
    expect(slot("state")).toBeNull();
  });

  it("says that it has ended while the page stays open", async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    vi.setSystemTime(new Date("2035-12-31T23:30:00Z"));
    render(<CertificateField locale="en-US" timeZone="UTC" stored={{ ...server, ...ends }} />);
    expect(slot("state")).toHaveTextContent("Ends in less than a day");
    await passTime(40 * 60_000, 60_000);
    expect(slot("state")).toHaveTextContent("Ended on January 1, 2036");
  });

  it("goes on from the server's clock to the reader's", async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    vi.setSystemTime(new Date("2040-01-01T00:00:00Z"));
    const field = (
      <CertificateField locale="en-US" timeZone="UTC" stored={{ ...server, ...ends }} now={now} />
    );
    expect(renderToString(field)).not.toContain("Ended");
    render(field);
    await passTime(1000);
    expect(slot("state")).toHaveTextContent("Ended");
  });

  it("counts whole days, not begun ones", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    onTestFinished(() => void vi.useRealTimers());
    const at = (time: string) => {
      vi.setSystemTime(new Date(time));
      const view = render(
        <CertificateField locale="en-US" timeZone="UTC" stored={{ ...server, ...ends }} />,
      );
      const text = slot("state")?.textContent;
      view.unmount();
      return text;
    };
    expect(at("2035-12-30T23:59:59Z")).toBe("Ends in 1 day");
    expect(at("2035-12-31T00:00:01Z")).toBe("Ends in less than a day");
    expect(at("2035-12-02T00:00:00Z")).toBe("Ends in 30 days");
    expect(at("2035-12-01T23:59:59Z")).toBeUndefined();
    expect(at("2036-01-01T00:00:00Z")).toBe("Ends in less than a day");
  });

  it("gives the facts to the app when the text came before the reader", async () => {
    const onValueChange = vi.fn();
    render(<Field onValueChange={onValueChange} />);
    fireEvent.change(box(), { target: { value: rsaCertificate } });
    await ready();
    expect(onValueChange.mock.lastCall?.[1].info.subject).toBe("app.example.com");
    await waitFor(() => expect(said()).toContain("Certificate for app.example.com"));
  });

  it("knows an address and a name with other letters, however they are written", async () => {
    const names = ["2001:db8:0:0:0:0:0:1", "xn--mller-kva.example", "*.xn--mller-kva.example"];
    const view = render(<Field stored={{ ...server, names }} expectedName="2001:DB8::1" />);
    for (const name of [
      "2001:DB8::1",
      "müller.example",
      "shop.Müller.example",
      "müller.example.",
    ]) {
      view.rerender(<Field stored={{ ...server, names }} expectedName={name} />);
      expect(slot("name"), name).toBeNull();
    }
    for (const name of ["2001:db8::2", "xmüller.example", "a.b.müller.example", "a b"]) {
      view.rerender(<Field stored={{ ...server, names }} expectedName={name} />);
      expect(slot("name"), name).not.toBeNull();
    }
  });

  it("is reset only when the form is, not when the app calls it off", async () => {
    const { container } = render(
      <form onReset={(event) => event.preventDefault()}>
        <Field name="c" />
      </form>,
    );
    await paste(rsaCertificate);
    const form = container.querySelector("form") as HTMLFormElement;
    await reset(form);
    expect(slot("facts")).not.toBeNull();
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
