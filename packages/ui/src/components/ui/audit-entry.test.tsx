import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { covered } from "../../lib/audit-entry-raw.js";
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
    for (const text of [
      "Ana Silva",
      "For \u2068Ben Ode\u2069",
      "Porto",
      "203.0.113.7",
      "Back office 4.2",
    ]) {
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
    expect(await navigator.clipboard.readText()).toBe(
      '{\n  "id": "e1",\n  "big": 9007199254740993,\n  "self": "[circular]"\n}',
    );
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
    // Alt and an arrow is the browser's way back: one press too many mustn't leave the page.
    expect(fireEvent.keyDown(article, { key: "ArrowRight", altKey: true })).toBe(false);
  });

  it("says the action of the entry that a press brought", async () => {
    const user = userEvent.setup();
    const props = { locale: "en-US", next: () => {} };
    const { rerender } = render(<AuditEntry entry={entry} {...props} />);
    await user.click(screen.getByRole("button", { name: "Next entry" }));
    rerender(<AuditEntry entry={{ ...entry, id: "e2", action: "Sent an invoice" }} {...props} />);
    await waitFor(() =>
      expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain(
        "Sent an invoice, Dec 24, 2026, 11:30:05 PM UTC",
      ),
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

  it("steps to addresses by link and by Alt and an arrow", async () => {
    const { container } = render(<AuditEntry entry={base} previous="#before" next="#after" />);
    const step = (way: string) =>
      container.querySelector(`[data-slot=audit-entry-${way}]`) as HTMLElement;
    expect(step("previous").tagName).toBe("A");
    expect(step("previous").firstElementChild?.tagName).toBe("svg");
    expect(step("next").lastElementChild?.tagName).toBe("svg");
    expect(step("previous").querySelectorAll("svg")).toHaveLength(1);
    expect(step("next").querySelectorAll("svg")).toHaveLength(1);
    fireEvent.keyDown(screen.getByRole("article"), { key: "ArrowRight", altKey: true });
    await waitFor(() => expect(window.location.hash).toBe("#after"));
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

describe("from one entry to the next", () => {
  const raw = { id: "e1", list: [1, 2] };
  const long = "A long value. ".repeat(20);
  const first: AuditEntryData = { ...entry, raw, changes: [{ label: "Text", after: long }] };
  const second: AuditEntryData = { ...first, id: "e2", at: "2026-12-25T08:00:00Z" };
  const go = () => {};

  it("keeps the focus when the raw record it was in has gone", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AuditEntry entry={first} previous={go} next={go} />);
    await user.click(screen.getByRole("button", { name: "Raw record" }));
    const item = (await screen.findAllByRole("treeitem"))[0] as HTMLElement;
    act(() => item.focus());
    rerender(<AuditEntry entry={second} previous={go} next={go} />);
    expect(screen.queryByRole("tree")).toBeNull();
    expect(screen.getByRole("button", { name: "Previous entry" })).toHaveFocus();
  });

  it("keeps the focus in an entry without steps, which somebody else changes", () => {
    const { rerender } = render(<AuditEntry entry={first} />);
    act(() => screen.getByRole("button", { name: "Copy the record" }).focus());
    rerender(<AuditEntry entry={{ ...first, raw: undefined }} />);
    expect(screen.getByRole("article")).toHaveFocus();
  });

  it("begins anew: nothing is unfolded, and nothing copied", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<AuditEntry entry={first} />);
    await user.click(screen.getByRole("button", { name: "Copy the record" }));
    await waitFor(() => expect(document.querySelector("[data-copied]")).not.toBeNull());
    await user.click(screen.getByRole("button", { name: "Raw record" }));
    rerender(<AuditEntry entry={second} />);
    expect(document.querySelector("[data-copied]")).toBeNull();
    expect(screen.queryByRole("tree")).toBeNull();
    // Back at the first it is closed as well.
    rerender(<AuditEntry entry={first} />);
    expect(screen.getByRole("button", { name: "Raw record" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("tells two entries of the same action apart, and says nothing nobody asked for", async () => {
    const user = userEvent.setup();
    const said = () => screen.getAllByRole("status").map((one) => one.textContent);
    const { rerender } = render(<AuditEntry entry={first} locale="en-US" next={go} />);
    rerender(<AuditEntry entry={second} locale="en-US" next={go} />);
    await act(() => new Promise((done) => setTimeout(done, 200)));
    expect(said().join("")).toBe("");
    await user.click(screen.getByRole("button", { name: "Next entry" }));
    rerender(<AuditEntry entry={{ ...first, id: "e3" }} locale="en-US" next={go} />);
    await waitFor(() =>
      expect(said()).toContain("Changed the price, Dec 24, 2026, 11:30:05 PM UTC"),
    );
  });

  it("says nothing while the next one is on its way, and says it once", async () => {
    const said = () =>
      screen
        .getAllByRole("status")
        .map((one) => one.textContent)
        .join("");
    const wait = () => act(() => new Promise((done) => setTimeout(done, 200)));
    const view = (id: string, action: string) => (
      <AuditEntry entry={{ ...entry, id, action }} locale="en-US" next={go} />
    );
    const { rerender } = render(view("1", "First"));
    fireEvent.click(screen.getByRole("button", { name: "Next entry" }));
    rerender(view("1", "First"));
    await wait();
    expect(said()).toBe("");
    rerender(view("2", "Second"));
    await wait();
    expect(said()).toContain("Second");
    // Somebody else brings this one.
    rerender(view("3", "Third"));
    await wait();
    expect(said()).not.toContain("Third");
  });

  it("leaves other keys alone, and what somebody else has taken", () => {
    const next = vi.fn();
    render(<AuditEntry entry={first} previous={next} next={next} />);
    const article = screen.getByRole("article");
    const taken = { key: "ArrowRight", altKey: true };
    for (const keys of [
      { ...taken, ctrlKey: true },
      { ...taken, metaKey: true },
    ]) {
      expect(fireEvent.keyDown(article, keys)).toBe(true);
    }
    expect(fireEvent.keyDown(article, { key: "a", altKey: true })).toBe(true);
    const button = screen.getByRole("button", { name: "Next entry" });
    button.addEventListener("keydown", (event) => event.preventDefault());
    fireEvent.keyDown(button, taken);
    expect(next).not.toHaveBeenCalled();
  });

  it("stays on the page at the last entry, and leaves the keys alone without steps", () => {
    const { rerender } = render(<AuditEntry entry={first} next={go} />);
    const article = screen.getByRole("article");
    expect(fireEvent.keyDown(article, { key: "ArrowLeft", altKey: true })).toBe(false);
    rerender(<AuditEntry entry={first} />);
    expect(fireEvent.keyDown(article, { key: "ArrowLeft", altKey: true })).toBe(true);
  });

  it("goes to an address the way a press on its link does", () => {
    const pressed = vi.fn((event: Event) => event.preventDefault());
    render(<AuditEntry entry={first} next="/log/e2" />);
    screen.getByRole("link", { name: "Next entry" }).addEventListener("click", pressed);
    fireEvent.keyDown(screen.getByRole("article"), { key: "ArrowRight", altKey: true });
    expect(pressed).toHaveBeenCalledTimes(1);
  });
});

describe("what stands in it", () => {
  const row = (change: NonNullable<AuditEntryData["changes"]>[number]) => {
    render(<AuditEntry entry={{ ...entry, changes: [change] }} />);
    return screen.getAllByRole("row").at(-1) as HTMLElement;
  };
  const copied = async (raw: unknown, changes = entry.changes) => {
    const user = userEvent.setup();
    render(<AuditEntry entry={{ ...entry, raw, changes }} />);
    await user.click(screen.getByRole("button", { name: "Copy the record" }));
    await waitFor(() => expect(document.querySelector("[data-copied]")).not.toBeNull());
    return navigator.clipboard.readText();
  };

  it("says yes and no, and 0", () => {
    expect(row({ label: "Two-step sign-in", before: false, after: true })).toHaveTextContent(
      "Two-step sign-inNoYes",
    );
    expect(row({ label: "Stock", before: 0, after: 12 })).toHaveTextContent("Stock012");
  });

  it("keeps the line breaks of a value", () => {
    const cell = row({ label: "Note", before: "a b", after: "a\nb" }).lastElementChild;
    expect(cell?.querySelector("bdi")).toHaveClass("whitespace-pre-wrap");
  });

  it("covers the hidden values in the raw record too", async () => {
    const raw = {
      key: "new-secret-value",
      note: "was old-secret-value until today",
      deep: [{ key: "old-secret-value" }],
      price: 64,
      written: "80 €",
      when: new Date(0),
    };
    const text = await copied(raw);
    expect(text).not.toContain("secret-value");
    expect(JSON.parse(text)).toMatchObject({
      key: "Changed, not shown",
      price: 64,
      // Of a change that isn't hidden.
      written: "80 €",
      when: "1970-01-01T00:00:00.000Z",
    });
    fireEvent.click(screen.getByRole("button", { name: "Raw record" }));
    await screen.findByRole("tree");
    expect(document.body).not.toHaveTextContent("secret-value");
    expect(raw.key).toBe("new-secret-value");
  });

  it("covers a hidden number, but not what only holds it", async () => {
    const changes = [{ label: "Pay", before: 12, after: 5200, hidden: true }];
    expect(JSON.parse(await copied({ old: 12, pay: 5200, at: "12:30" }, changes))).toEqual({
      old: "Changed, not shown",
      pay: "Changed, not shown",
      at: "12:30",
    });
  });

  it("copies what stands in it twice, and a text as it is", async () => {
    const shared = { town: "Porto" };
    expect(JSON.parse(await copied({ from: shared, to: shared, list: [shared] }))).toEqual({
      from: shared,
      to: shared,
      list: [shared],
    });
  });

  it("copies a text without quotes", async () => {
    expect(await copied("2026-12-24 price 64")).toBe("2026-12-24 price 64");
  });

  it("covers no more than the secrets", () => {
    const raw = { empty: "", on: "true", big: 5200n, none: null };
    const hidden = (before: ReactNode, after: ReactNode) => [
      { label: "Key", before, after, hidden: true },
    ];
    expect(covered(raw, hidden("", true), "x")).toBe(raw);
    expect(covered(raw, hidden("", 5200), "x")).toEqual({ ...raw, big: "x" });
    expect(covered(raw, [{ label: "Key", after: 5200 }], "x")).toBe(raw);
  });

  it("covers a text that is no JSON, a key, and a secret that begins like another", async () => {
    const changes = [{ label: "Key", before: "abcd", after: "abcdef", hidden: true }];
    expect(await copied("key=abcdef;old=abcd", changes)).toBe(
      "key=Changed, not shown;old=Changed, not shown",
    );
  });

  it("covers a JSON text without breaking it, also where a key is __proto__", async () => {
    const changes = [{ label: "Pay", before: 'a"b', after: 5200, hidden: true }];
    const text = await copied(
      '{"pay":5200,"old":"a\\"b","5200":1,"__proto__":{"x":5200}}',
      changes,
    );
    expect(text).not.toMatch(/5200|a\\"b/);
    expect(Object.keys(JSON.parse(text))).toContain("__proto__");
  });

  it("covers a circle and a record of 20,000 levels", async () => {
    const changes = [{ label: "Key", after: "secret", hidden: true }];
    const raw: Record<string, unknown> = { key: "secret" };
    raw.self = raw;
    let deep: unknown = "secret";
    for (let level = 0; level < 20_000; level += 1) deep = [deep];
    raw.deep = deep;
    const text = await copied(raw, changes);
    expect(text).not.toContain("secret");
    expect(text).toContain('"self": "[circular]"');
  });

  it("has a word of yours for everything in it", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("no"));
    if ("write" in navigator.clipboard) {
      vi.spyOn(navigator.clipboard, "write").mockRejectedValue(new Error("no"));
    }
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    render(
      <AuditEntry
        entry={{ ...entry, raw: { a: 1 }, changes: [{ label: "Text", after: "a\nb\nc\nd\ne" }] }}
        labels={{ notCopied: "Nicht kopiert", more: "Mehr", tree: { keys: () => "ein Feld" } }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Copy the record" }));
    expect((await screen.findAllByText("Nicht kopiert")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Raw record" }));
    expect(await screen.findByRole("tree")).toHaveTextContent("ein Feld");
  });

  it("keeps the direction of a name in the words around it", () => {
    render(<AuditEntry entry={{ ...entry, actor: { name: "Ana", onBehalfOf: "نور" } }} />);
    expect(screen.getByRole("article")).toHaveTextContent("For \u2068نور\u2069");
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
