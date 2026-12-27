import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { AuditEntry, type AuditEntryData } from "./audit-entry.js";

const entry: AuditEntryData = {
  id: "e1",
  at: "2026-12-24T23:30:05Z",
  action: "Changed the price",
  actor: { name: "Ana Silva", detail: "Manager", onBehalfOf: "Ben Ode" },
  subject: { label: "Winter coat", href: "/products/12" },
  place: { address: "203.0.113.7", town: "Porto" },
  client: "Back office 4.2",
  changes: [
    { label: "Price", before: "80 €", after: "64 €" },
    { label: "Access key", before: "old-secret-value", after: "new-secret-value", hidden: true },
  ],
};

const when = () => document.querySelector("time")?.textContent;

describe("AuditEntry", () => {
  it("writes the same moment with its zone in two zones", () => {
    const { rerender } = render(<AuditEntry entry={entry} locale="en-US" />);
    expect(when()).toBe("Dec 24, 2026, 11:30:05 PM UTC");
    rerender(<AuditEntry entry={entry} locale="en-US" timeZone="Asia/Tokyo" />);
    expect(when()).toBe("Dec 25, 2026, 08:30:05 AM GMT+9");
    expect(document.querySelector("time")).toHaveAttribute("datetime", "2026-12-24T23:30:05.000Z");
  });

  it("says who, for whom, from where and by which app", () => {
    render(<AuditEntry entry={entry} locale="en-US" />);
    const article = screen.getByRole("article", { name: "Changed the price" });
    for (const text of ["Ana Silva", "For Ben Ode", "Porto", "203.0.113.7", "Back office 4.2"]) {
      expect(article).toHaveTextContent(text);
    }
    expect(screen.getByRole("link", { name: "Winter coat" })).toHaveAttribute(
      "href",
      "/products/12",
    );
  });

  it("keeps hidden values out of the HTML", () => {
    const html = renderToString(<AuditEntry entry={entry} />);
    expect(html).not.toContain("secret-value");
    expect(html).toContain("Changed, not shown");
  });

  it("shows the changes as a table with Before and After", () => {
    render(<AuditEntry entry={entry} />);
    const table = screen.getByRole("table", { name: "Changes" });
    expect(within(table).getByRole("columnheader", { name: "Before" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "After" })).toBeInTheDocument();
    expect(within(table).getByRole("row", { name: "Price 80 € 64 €" })).toBeInTheDocument();
  });

  it("says Nothing for a value that wasn't there", () => {
    render(<AuditEntry entry={{ ...entry, changes: [{ label: "Note", after: "Sold" }] }} />);
    expect(screen.getByRole("row", { name: "Note Nothing Sold" })).toBeInTheDocument();
  });

  it("does not draw the raw record until it is opened", async () => {
    const user = userEvent.setup();
    const raw = Object.fromEntries(Array.from({ length: 1000 }, (_, i) => [`key${i}`, { n: i }]));
    render(<AuditEntry entry={{ ...entry, raw }} />);
    expect(screen.queryByRole("tree")).toBeNull();
    expect(document.body).not.toHaveTextContent("key1");
    await user.click(screen.getByRole("button", { name: "Raw record" }));
    expect(await screen.findByRole("tree", { name: "Raw record" })).toBeInTheDocument();
  });

  it("copies the raw record and says so", async () => {
    const user = userEvent.setup();
    const raw: Record<string, unknown> = { id: "e1", big: 9007199254740993n };
    raw.self = raw;
    render(<AuditEntry entry={{ ...entry, raw }} />);
    await user.click(screen.getByRole("button", { name: "Copy the record" }));
    await waitFor(async () => expect(await navigator.clipboard.readText()).not.toBe(""));
    expect(JSON.parse(await navigator.clipboard.readText())).toEqual({
      id: "e1",
      big: "9007199254740993",
      self: "[circle]",
    });
    await waitFor(() => expect(screen.getAllByText("Copied").length).toBeGreaterThan(0));
  });

  it("says refused in words", () => {
    render(<AuditEntry entry={{ ...entry, result: "refused" }} />);
    expect(document.querySelector("[data-slot=audit-entry-result]")).toHaveTextContent("Refused");
  });

  it("goes to the previous and next entry by keys", () => {
    const previous = vi.fn();
    const next = vi.fn();
    const { rerender } = render(<AuditEntry entry={entry} previous={previous} next={next} />);
    const article = screen.getByRole("article");
    fireEvent.keyDown(article, { key: "ArrowLeft", altKey: true });
    fireEvent.keyDown(article, { key: "ArrowRight", altKey: true });
    expect(previous).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledTimes(1);
    expect(fireEvent.keyDown(article, { key: "ArrowLeft" })).toBe(true);
    expect(previous).toHaveBeenCalledTimes(1);
    rerender(<AuditEntry entry={entry} previous={previous} />);
    expect(screen.getByRole("button", { name: "Next entry" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(fireEvent.keyDown(article, { key: "ArrowRight", altKey: true })).toBe(true);
  });

  it("says the action of the entry that a press brought", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AuditEntry entry={entry} next={() => {}} />);
    await user.click(screen.getByRole("button", { name: "Next entry" }));
    rerender(
      <AuditEntry entry={{ ...entry, id: "e2", action: "Sent an invoice" }} next={() => {}} />,
    );
    await waitFor(() =>
      expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain("Sent an invoice"),
    );
    expect(screen.getByRole("button", { name: "Next entry" })).toHaveFocus();
  });

  it("draws text with HTML in it as text", () => {
    const bad = "<img src=x onerror=alert(1)>";
    const { container } = render(
      <AuditEntry
        entry={{ ...entry, action: bad, changes: [{ label: bad, before: bad, after: bad }] }}
      />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("heading", { name: bad })).toBeInTheDocument();
  });

  it("makes no link of an address that runs a script", () => {
    render(
      <AuditEntry
        entry={{ ...entry, subject: { label: "Coat", href: "javascript:alert(1)" } }}
        href={"java\nscript:alert(1)"}
        next="javascript:alert(1)"
      />,
    );
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("leaves out place, app and raw record when compact", () => {
    render(<AuditEntry entry={{ ...entry, raw: {} }} variant="compact" />);
    expect(screen.queryByText("Porto")).toBeNull();
    expect(screen.queryByRole("button", { name: "Copy the record" })).toBeNull();
  });

  const base: AuditEntryData = {
    id: "1",
    at: "2026-12-24T10:40:12Z",
    action: "Changed",
    actor: { name: "Ana" },
  };

  it("writes a time that can't be read as it is", () => {
    render(<AuditEntry entry={{ ...base, at: "yesterday" }} />);
    expect(screen.getByText("yesterday")).toBeInTheDocument();
  });

  it("says who acted and how it went, and links the record", () => {
    const { container, rerender } = render(<AuditEntry entry={base} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(container).not.toHaveTextContent("(");
    expect(container.querySelector(".lucide-ban")).toBeNull();
    rerender(
      <AuditEntry
        entry={{
          ...base,
          result: "refused",
          actor: { name: "Sync", kind: "system", detail: "nightly" },
        }}
        href="/log/1"
      />,
    );
    expect(container).toHaveTextContent("Sync (system)");
    expect(container).toHaveTextContent("nightly");
    expect(container.querySelector(".lucide-ban")).not.toBeNull();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/log/1");
  });

  it("steps to addresses by link and by Alt and an arrow", () => {
    const { container } = render(<AuditEntry entry={base} previous="#before" next="#after" />);
    const step = (way: string) =>
      container.querySelector(`[data-slot=audit-entry-${way}]`) as HTMLElement;
    expect(step("previous").tagName).toBe("A");
    expect(step("previous").firstElementChild?.tagName).toBe("svg");
    expect(step("next").lastElementChild?.tagName).toBe("svg");
    expect(step("previous").querySelectorAll("svg")).toHaveLength(1);
    expect(step("next").querySelectorAll("svg")).toHaveLength(1);
    fireEvent.keyDown(screen.getByRole("article"), { key: "ArrowRight", altKey: true });
    expect(window.location.hash).toBe("#after");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<AuditEntry ref={ref} className="opacity-50" entry={entry} />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("has no axe violations", async () => {
    render(<AuditEntry entry={{ ...entry, raw: { a: 1 } }} href="/log/e1" next={() => {}} />);
    await expectNoA11yViolations(document.body);
  });
});

it("hydrates for a German reader without a difference", async () => {
  const page = (
    <AuditEntry
      entry={{ id: "1", at: "2026-12-24T10:40:12Z", action: "Changed", actor: { name: "Ana" } }}
    />
  );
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
  expect(container).toHaveTextContent("Dez");
  await act(async () => root.unmount());
  vi.restoreAllMocks();
});
