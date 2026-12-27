import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { errorReport, hideSecrets } from "../../lib/error-report.js";
import { ErrorDetails } from "./error-details.js";

const report = () => document.querySelector("[data-slot=error-details-report]")?.textContent ?? "";

describe("ErrorDetails", () => {
  it("writes six kinds of thrown things", () => {
    const write = (error: unknown) => errorReport({ error });
    expect(write(new TypeError("no total"))).toContain("Message: TypeError: no total");
    expect(write("lost the line")).toBe("Message: lost the line");
    expect(write(null)).toBe("Message: null");
    expect(write(504)).toBe("Message: 504");
    expect(write({ status: 500 })).toBe('Message: {"status":500}');
    const hostile = {
      get message(): string {
        throw new Error("no");
      },
      toJSON() {
        throw new Error("no");
      },
      toString() {
        throw new Error("no");
      },
    };
    expect(write(hostile)).toBe("Message: An error that can't be written as text.");
    expect(write(undefined)).toBe("");
  });

  it("writes the trace once, with its message", () => {
    const error = new Error("broke");
    error.stack = "Error: broke\n    at total (cart.js:4:2)";
    expect(errorReport({ error })).toBe(
      "Message: Error: broke\nTrace:\n    at total (cart.js:4:2)",
    );
  });

  it("covers a mail address, a bearer token and a token in an address", () => {
    const error = new Error(
      "GET /api/me?token=abc123def&page=2 for ana.silva@example.com with Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig",
    );
    error.stack = 'at load ({"password":"hunter2"}) card 4111 1111 1111 1111';
    const text = errorReport({ error, facts: [{ label: "Page", value: "/u?key=k99secret" }] });
    for (const secret of ["abc123def", "ana.silva", "eyJ", "hunter2", "4111", "k99secret"]) {
      expect(text).not.toContain(secret);
    }
    expect(text).toContain("page=2");
    expect(text).toContain("Bearer [hidden]");
  });

  it("leaves dates, versions and addresses of scripts readable", () => {
    const plain =
      "2026-12-27 lodash@4.17.21 at run (https://example.com/node_modules/@acme/pay/index.js:12:345)";
    expect(hideSecrets(plain)).toBe(plain);
  });

  it.each([
    ["a line of settings", "password: hunter2pass", "hunter2pass"],
    ["quotes with spaces", 'password="correct horse battery"', "horse"],
    ["an object as JavaScript writes it", "{ user: 'ana', password: 'hunter 2' }", "hunter"],
    ["JSON in a text of JSON", String.raw`{"body":"{\"password\":\"hunter2\"}"}`, "hunter2"],
    ["a quote in a password", String.raw`{"password":"a\"hunter2","page":2}`, "hunter2"],
    ["a number", '{"password":123456,"page":2}', "123456"],
    ["a list of headers", "x-api-key: k99value\naccept: */*", "k99value"],
    ["headers as JSON", '{"X-Api-Key":"k99value","Accept":"*"}', "k99value"],
    ["a cookie", "Cookie: sid=k99value; theme=dark", "k99value"],
    ["a scheme of its own", "Authorization: Digest username=ana, response=k99value", "k99value"],
    ["the address of a database", "postgres://app:hunter2@localhost:5432/shop", "hunter2"],
    ["the address of a page", "https://ana:hunter2@db.example.com/a", "hunter2"],
    ["a cloud key", "denied for AKIAIOSFODNN7EXAMPLE", "AKIA"],
    ["an address in an address", "GET /find?user=ana.silva%40example.com&page=2", "silva"],
    ["a phone number with brackets", "call +1 (555) 123-4567 now", "4567"],
    ["a text that is cut", `{"password":"${"hunter2 ".repeat(9)}`, "hunter2"],
    [
      "a private key",
      "-----BEGIN RSA PRIVATE KEY-----\nMIIB+Og/Bxk99\n-----END RSA PRIVATE KEY-----",
      "k99",
    ],
  ])("covers the secret in %s", (_, text, secret) => {
    expect(hideSecrets(text)).not.toContain(secret);
  });

  it.each([
    "Error code: ENOENT, no such file",
    "Unexpected key: total in cart.js:4:2",
    "The password is too short",
    "SyntaxError: Unexpected token: punc",
    "at tokenize (https://example.com/token/index.js:12:345)",
    "10:30:05 in 1.204 ms, 3 of 12 (part 4)",
    "monkey=7&page=2",
    "Basic validation failed for error_code=42",
    "if (token === undefined) return token => 1",
  ])("leaves readable: %s", (text) => {
    expect(hideSecrets(text)).toBe(text);
  });

  it.each([
    ["one word", "a".repeat(200_000)],
    ["words with a line between", "a-".repeat(100_000)],
    ["names without a value", "token".repeat(40_000)],
    ["spaces after a name", `token${" ".repeat(200_000)}`],
    ["quotes that don't end", `password="`.repeat(20_000)],
    ["lines before quotes", `password=${"\\\\".repeat(100_000)}`],
    ["slashes", "/".repeat(200_000)],
    ["addresses that don't end", "//a:".repeat(50_000)],
    ["percent signs", "%40".repeat(70_000)],
    ["keys that don't end", "-----BEGIN PRIVATE KEY-----".repeat(8000)],
    ["brackets", "(1) ".repeat(50_000)],
    ["tokens in a row", "eyJ-".repeat(50_000)],
  ])("goes through %s in a moment", (_, text) => {
    const started = performance.now();
    hideSecrets(text);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it("cuts a very long fact, and takes one that is no text", () => {
    const facts = [
      { label: "Page", value: "a ".repeat(100_000) },
      { label: "Count", value: 3 as unknown as string },
      { label: "Password", value: "hunter2" },
    ];
    const text = errorReport({ facts });
    expect(text.length).toBeLessThan(30_000);
    expect(text).toContain("Count: 3");
    expect(text).not.toContain("hunter2");
  });

  it("goes through a very long text in a moment", () => {
    const started = performance.now();
    hideSecrets("a".repeat(100_000));
    hideSecrets("1 ".repeat(50_000));
    expect(performance.now() - started).toBeLessThan(2000);
  });

  it("lets hide say what is private", () => {
    const hide = (text: string) => text.replaceAll("Mira", "somebody");
    expect(errorReport({ error: "Mira's file", hide })).toBe("Message: somebody's file");
  });

  it("follows a chain of causes and stops at a circle", () => {
    const first = new Error("first") as Error & { cause?: unknown };
    const second = new Error("second") as Error & { cause?: unknown };
    first.stack = second.stack = undefined as never;
    first.cause = second;
    second.cause = first;
    expect(errorReport({ error: first })).toBe("Message: Error: first\nCaused by: Error: second");
    let chain: unknown = "cause 9";
    for (let depth = 8; depth >= 0; depth -= 1) chain = { message: `cause ${depth}`, cause: chain };
    const text = errorReport({ error: chain });
    expect(text).toContain("cause 5");
    expect(text).not.toContain("cause 6");
  });

  it("keeps the number outside and the details closed", async () => {
    const user = userEvent.setup();
    render(<ErrorDetails code="4F2A" error={new Error("broke")} />);
    expect(screen.getByText("4F2A")).toBeVisible();
    const trigger = screen.getByRole("button", { name: "Technical details" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(document.body).not.toHaveTextContent("broke");
    await user.click(trigger);
    expect(report()).toContain("Error: broke");
    expect(document.querySelector("pre")).toHaveAttribute("dir", "ltr");
  });

  it("copies what it shows", async () => {
    const user = userEvent.setup();
    render(
      <ErrorDetails
        code="4F2A"
        error={new Error("for ana@example.com")}
        at="2026-12-27T10:00:00Z"
        locale="en-US"
        timeZone="UTC"
        facts={[{ label: "Version", value: "2.4.0" }]}
        defaultOpen
      />,
    );
    await user.click(screen.getByRole("button", { name: "Copy for support" }));
    await waitFor(async () => expect(await navigator.clipboard.readText()).not.toBe(""));
    const copied = await navigator.clipboard.readText();
    expect(copied).toBe(report());
    expect(copied).toContain("Time: Dec 27, 2026, 10:00:00 AM UTC");
    expect(copied).toContain("Version: 2.4.0");
    expect(copied).not.toContain("ana@");
    await waitFor(() => expect(screen.getAllByText("Copied").length).toBeGreaterThan(0));
  });

  it("writes a time that can't be read as it is", () => {
    expect(errorReport({ at: "soon" })).toBe("Time: soon");
  });

  it("marks the state of the sending and says it aloud", async () => {
    const user = userEvent.setup();
    let answer: (value: unknown) => void = () => {};
    let refuse = false;
    const onSend = () =>
      new Promise((resolve, reject) => {
        answer = refuse ? () => reject(new Error("no")) : resolve;
      });
    const { rerender } = render(<ErrorDetails code="1" onSend={onSend} />);
    const button = () => screen.getByRole("button", { name: /report|Sent/ });
    const said = () =>
      [...document.querySelectorAll("[role=status]")].map((node) => node.textContent).join("");
    expect(button()).toHaveAttribute("data-state", "idle");
    refuse = true;
    await user.click(button());
    expect(button()).toHaveAttribute("data-state", "sending");
    act(() => answer(undefined));
    await waitFor(() => expect(button()).toHaveAttribute("data-state", "failed"));
    const result = () => document.querySelector("[data-slot=error-details-result]");
    expect(result()).toHaveAttribute("data-state", "failed");
    await waitFor(() => expect(said()).toContain("Not sent"));
    refuse = false;
    await user.click(button());
    act(() => answer(undefined));
    await waitFor(() => expect(button()).toHaveAttribute("data-state", "sent"));
    expect(result()).toHaveAttribute("data-state", "sent");
    expect(button().querySelector("svg")).not.toBeNull();
    await waitFor(() => expect(said()).toContain("Sent, number 1"));
    rerender(<ErrorDetails code="2" onSend={onSend} />);
    await waitFor(() => expect(button()).toHaveAttribute("data-state", "idle"));
  });

  it("sends, says sent with the number, and says a refusal", async () => {
    const user = userEvent.setup();
    let fail = true;
    const onSend = vi.fn(async () => {
      if (fail) throw new Error("offline");
    });
    render(<ErrorDetails code="4F2A" error="broke" onSend={onSend} />);
    const button = screen.getByRole("button", { name: "Send the report" });
    await user.click(button);
    await screen.findByText("Not sent. Try again, or copy it instead.", {
      selector: "[data-slot=error-details-result] span",
    });
    expect(button).toHaveFocus();
    fail = false;
    await user.click(button);
    await screen.findByText("Sent, number 4F2A", {
      selector: "[data-slot=error-details-result] span",
    });
    expect(onSend).toHaveBeenLastCalledWith("Error number: 4F2A\nMessage: broke");
    expect(button).toHaveAccessibleName("Sent");
    expect(button).toHaveFocus();
    await user.click(button);
    expect(onSend).toHaveBeenCalledTimes(2);
  });

  it("forgets that it was sent when another fault comes", async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    const { rerender } = render(<ErrorDetails code="4F2A" onSend={onSend} />);
    await user.click(screen.getByRole("button", { name: "Send the report" }));
    await screen.findByRole("button", { name: "Sent" });
    rerender(<ErrorDetails code="9C11" onSend={onSend} />);
    await screen.findByRole("button", { name: "Send the report" });
  });

  it("forgets it also for the same words at another time", async () => {
    const user = userEvent.setup();
    const view = (at: string) => (
      <ErrorDetails error="offline" at={at} locale="en-US" onSend={() => {}} />
    );
    const { rerender } = render(view("2026-12-27T10:00:00Z"));
    await user.click(screen.getByRole("button", { name: "Send the report" }));
    await screen.findByRole("button", { name: "Sent" });
    // The same fault, drawn again.
    rerender(view("2026-12-27T10:00:00Z"));
    expect(screen.getByRole("button", { name: "Sent" })).toBeInTheDocument();
    rerender(view("2026-12-27T10:05:00Z"));
    await screen.findByRole("button", { name: "Send the report" });
  });

  it("says Sent once when there is no number", async () => {
    const user = userEvent.setup();
    render(<ErrorDetails error="offline" onSend={() => {}} />);
    await user.click(screen.getByRole("button", { name: "Send the report" }));
    await screen.findByRole("button", { name: "Sent" });
    expect(document.querySelector("[data-slot=error-details-result]")).toBeNull();
  });

  it("keeps the focus when the button to send is taken away", () => {
    const { rerender } = render(<ErrorDetails error="offline" onSend={() => {}} />);
    act(() => screen.getByRole("button", { name: "Send the report" }).focus());
    rerender(<ErrorDetails error="offline" />);
    expect(screen.getByRole("button", { name: "Copy for support" })).toHaveFocus();
  });

  it("offers only the number without an error", () => {
    render(<ErrorDetails code="4F2A" defaultOpen />);
    expect(report()).toBe("Error number: 4F2A");
  });

  it("tells who controls it about opening", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<ErrorDetails open={false} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Technical details" }));
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
    expect(screen.getByRole("button", { name: "Technical details" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<ErrorDetails ref={ref} className="opacity-50" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<ErrorDetails code="1" defaultOpen />)).toContain("Error number");
  });

  it("has no axe violations", async () => {
    render(<ErrorDetails code="4F2A" error={new Error("broke")} onSend={() => {}} defaultOpen />);
    await expectNoA11yViolations(document.body);
  });
});

it("hydrates for a German reader without a difference", async () => {
  const page = <ErrorDetails error={new Error("no")} at="2026-12-24T10:00:00Z" />;
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  document.body.append(container);
  onTestFinished(() => container.remove());
  // A call with no locale formats in German, as a visitor's browser might.
  for (const name of ["NumberFormat", "DateTimeFormat"] as const) {
    const Original = Intl[name] as unknown as new (l?: Intl.LocalesArgument, o?: object) => object;
    class German extends Original {
      constructor(locales?: Intl.LocalesArgument, options?: object) {
        super(locales ?? "de-DE", options);
      }
    }
    vi.spyOn(Intl, name).mockImplementation(German as never);
  }
  const onRecoverableError = vi.fn();
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }));
  await act(async () => {});
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(consoleError).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Technical details" }));
  expect(container).toHaveTextContent("24.12.2026");
  await act(async () => root.unmount());
  vi.restoreAllMocks();
});
