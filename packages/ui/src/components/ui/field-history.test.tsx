import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { FieldHistory, type FieldHistoryEntry, type FieldHistoryPage } from "./field-history.js";

const now = "2026-05-10T12:00:00Z";
const entries: FieldHistoryEntry[] = [
  { id: "old", value: 900, by: "Ben", at: "2025-03-01T10:00:00Z", reason: "First price" },
  { id: "new", value: 1500, by: "Ana", at: "2026-05-09T10:00:00Z" },
  { id: "mid", value: 1200, by: "Ana", at: "2026-05-03T10:00:00Z" },
  { id: "same", value: 1500, at: "2026-04-01T10:00:00Z" },
  { id: "none", value: "", at: "2024-01-01T10:00:00Z" },
];
const settings = { label: "Price", locale: "en-US", timeZone: "UTC", now } as const;

const said = () => screen.queryAllByRole("status").map((node) => node.textContent);
const trigger = () => screen.getByRole("button", { name: "History of Price" });
const open = () => userEvent.click(trigger());
const later = <T,>() => {
  let yes!: (value: T) => void;
  let no!: (error?: unknown) => void;
  const promise = new Promise<T>((resolve, reject) => {
    yes = resolve;
    no = reject;
  });
  return { promise, yes, no };
};
const values = () =>
  screen.getAllByRole("listitem").map((item) => item.firstElementChild?.textContent);
const back = (name = "Bring back 1,200 from May 3") => screen.getByRole("button", { name });

describe("FieldHistory", () => {
  it("names its button by the field, and opens a list newest first", async () => {
    render(<FieldHistory {...settings} entries={entries} />);
    expect(screen.queryByRole("list")).toBeNull();
    await open();
    expect(screen.getByRole("heading", { name: "History of Price" })).toBeInTheDocument();
    expect(values()).toEqual(["1,500", "1,200", "1,500", "900", "empty"]);
    const rows = screen.getAllByRole("listitem");
    expect(rows[1]).toHaveTextContent("by Ana · May 3, 2026");
    expect(rows[3]).toHaveTextContent("First price");
    // Nothing to bring back without a way to do it.
    expect(screen.queryByRole("button", { name: /Bring back/ })).toBeNull();
  });

  it("has no Bring back for the value of today, and the year in a date of another year", async () => {
    render(
      <FieldHistory
        {...settings}
        entries={[...entries, { id: "x", value: 1, at: "2026-01-01T00:00:00Z", restorable: false }]}
        onRestore={() => {}}
      />,
    );
    await open();
    expect(
      screen
        .getAllByRole("button", { name: /Bring back/ })
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual([
      "Bring back 1,200 from May 3",
      "Bring back 900 from March 1, 2025",
      "Bring back empty from January 1, 2024",
    ]);
  });

  it("names a value that has no text by its date, and leaves a date it can't read out", async () => {
    render(
      <FieldHistory
        {...settings}
        onRestore={() => {}}
        entries={[
          { id: "a", value: "b", at: now },
          { id: "c", value: <em>bold</em>, at: "2026-05-01T00:00:00Z" },
          { id: "d", value: "e", at: "nonsense" },
        ]}
      />,
    );
    await open();
    expect(back("Bring back the value from May 1")).toBeInTheDocument();
    expect(back("Bring back e")).toBeInTheDocument();
    expect(values()).toEqual(["b", "bold", "e"]);
  });

  it("uses the button it is given, and tells of opening and closing", async () => {
    const changed = vi.fn();
    render(
      <FieldHistory {...settings} entries={[]} onOpenChange={changed}>
        <button type="button">Older values</button>
      </FieldHistory>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Older values" }));
    expect(screen.getByText("Never changed")).toBeInTheDocument();
    expect(changed).toHaveBeenLastCalledWith(true);
    await userEvent.keyboard("{Escape}");
    expect(changed).toHaveBeenLastCalledWith(false);
  });

  it("loads once for two openings, and drops nothing that was asked for", async () => {
    const answer = later<FieldHistoryPage>();
    const load = vi.fn(() => answer.promise);
    render(<FieldHistory {...settings} load={load} />);
    expect(load).not.toHaveBeenCalled();
    await open();
    expect(screen.getByText("Loading history")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await open();
    await act(async () => answer.yes({ entries }));
    expect(values()).toHaveLength(5);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("loads once under StrictMode when it starts open", async () => {
    const load = vi.fn(async () => ({ entries }));
    render(
      <StrictMode>
        <FieldHistory {...settings} load={load} defaultOpen />
      </StrictMode>,
    );
    expect(await screen.findByRole("list")).toBeInTheDocument();
    expect(values()).toHaveLength(5);
  });

  it("forgets what was loaded or is waited for when the record changes", async () => {
    const first = later<FieldHistoryPage>();
    const signals: AbortSignal[] = [];
    const load = vi.fn(({ signal }: { signal: AbortSignal }) => {
      signals.push(signal);
      return signals.length === 1
        ? first.promise
        : Promise.resolve({ entries: [{ id: "n", value: "new record", at: now }] });
    });
    const view = render(<FieldHistory {...settings} load={load} resetKey="a" open />);
    view.rerender(<FieldHistory {...settings} load={load} resetKey="b" open />);
    expect(signals[0]?.aborted).toBe(true);
    await waitFor(() => expect(values()).toEqual(["new record"]));
    await act(async () => first.yes({ entries }));
    expect(values()).toEqual(["new record"]);
  });

  it("says that it failed, and tries again", async () => {
    let fail = true;
    const load = vi.fn(async () => {
      if (fail) throw new Error("off");
      return { entries };
    });
    render(<FieldHistory {...settings} load={load} />);
    await open();
    expect(await screen.findByText("The history could not be loaded")).toBeInTheDocument();
    await waitFor(() => expect(said()).toContain("The history could not be loaded"));
    fail = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("list")).toBeInTheDocument();
  });

  it("asks for more, and keeps the place", async () => {
    const cursors: (string | null)[] = [];
    const load = vi.fn(async ({ cursor }: { cursor: string | null }) => {
      cursors.push(cursor);
      return cursor === null
        ? { entries: entries.slice(1, 3), cursor: "2" }
        : { entries: [entries[0] as FieldHistoryEntry] };
    });
    render(<FieldHistory {...settings} load={load} />);
    await open();
    const more = await screen.findByRole("button", { name: "Load more" });
    await userEvent.click(more);
    await waitFor(() => expect(values()).toEqual(["1,500", "1,200", "900"]));
    expect(cursors).toEqual([null, "2"]);
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
  });

  it("leaves what it has when more could not be had", async () => {
    const load = vi.fn(async ({ cursor }: { cursor: string | null }) => {
      if (cursor) throw new Error("off");
      return { entries: entries.slice(1, 3), cursor: "2" };
    });
    render(<FieldHistory {...settings} load={load} />);
    await open();
    await userEvent.click(await screen.findByRole("button", { name: "Load more" }));
    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(values()).toHaveLength(2);
    expect(screen.queryByText("The history could not be loaded")).toBeNull();
  });

  it("brings a value back once, and leaves the focus on the trigger", async () => {
    const answer = later<void>();
    const onRestore = vi.fn(() => answer.promise);
    render(<FieldHistory {...settings} entries={entries} onRestore={onRestore} />);
    await open();
    await userEvent.click(back());
    await userEvent.click(back());
    await userEvent.click(back("Bring back 900 from March 1, 2025"));
    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(onRestore).toHaveBeenCalledWith("mid");
    expect(back()).toHaveAttribute("aria-busy", "true");
    await act(async () => answer.yes());
    await waitFor(() => expect(screen.queryByRole("list")).toBeNull());
    await waitFor(() => expect(trigger()).toHaveFocus());
    await waitFor(() => expect(said()).toContain("Price brought back: 1,200"));
  });

  it("says a refusal under the entry, once", async () => {
    render(<FieldHistory {...settings} entries={entries} onRestore={() => Promise.reject()} />);
    await open();
    await userEvent.click(back());
    expect(await screen.findByText("That didn't work.", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByRole("list")).toBeInTheDocument();
    await waitFor(() =>
      expect(said().filter((text) => text === "That didn't work.")).toHaveLength(1),
    );
  });

  it("doesn't say a late refusal in the next opening, or close it for a late yes", async () => {
    const answers = [later<void>(), later<void>()];
    const changed = vi.fn();
    let call = 0;
    render(
      <FieldHistory
        {...settings}
        entries={entries}
        onRestore={() => answers[call++]?.promise}
        onOpenChange={changed}
      />,
    );
    await open();
    await userEvent.click(back());
    await userEvent.keyboard("{Escape}");
    await open();
    await act(async () => answers[0]?.no(new Error("Locked.")));
    expect(screen.queryByText("Locked.", { selector: "p" })).toBeNull();
    await waitFor(() => expect(said()).toContain("Locked."));
    await userEvent.click(back());
    await userEvent.keyboard("{Escape}");
    await open();
    changed.mockClear();
    await act(async () => answers[1]?.yes());
    expect(changed).not.toHaveBeenCalled();
    await waitFor(() => expect(said()).toContain("Price brought back: 1,200"));
  });

  it("says nothing of a restore on the record before", async () => {
    const answer = later<void>();
    const view = render(
      <FieldHistory
        {...settings}
        entries={entries}
        resetKey={1}
        onRestore={() => answer.promise}
      />,
    );
    await open();
    await userEvent.click(back());
    view.rerender(
      <FieldHistory
        {...settings}
        entries={entries}
        resetKey={2}
        onRestore={() => answer.promise}
      />,
    );
    expect(back()).not.toHaveAttribute("aria-busy");
    await act(async () => answer.no(new Error("Old.")));
    expect(screen.queryByText("Old.")).toBeNull();
  });

  it("loads anew after a value was brought back", async () => {
    const load = vi.fn(async () => ({ entries }));
    render(<FieldHistory {...settings} load={load} onRestore={async () => {}} />);
    await open();
    await userEvent.click(await screen.findByRole("button", { name: /May 3/ }));
    await waitFor(() => expect(screen.queryByRole("list")).toBeNull());
    await open();
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });

  it("keeps the focus when the entry goes from outside", async () => {
    const view = render(<FieldHistory {...settings} entries={entries} onRestore={() => {}} />);
    await open();
    act(() => back().focus());
    view.rerender(
      <FieldHistory
        {...settings}
        entries={entries.filter((entry) => entry.id !== "mid")}
        onRestore={() => {}}
      />,
    );
    expect(screen.getByRole("heading", { name: "History of Price" })).toHaveFocus();
  });

  it("takes null, undefined and false for empty, and puts an unreadable date last", async () => {
    render(
      <FieldHistory
        {...settings}
        entries={[
          { id: "bad", value: "unread", at: "nonsense" },
          { id: "a", value: null, at: now },
          { id: "b", value: undefined, at: "2026-05-01T00:00:00Z" },
          { id: "c", value: false, at: "2026-04-01T00:00:00Z" },
        ]}
      />,
    );
    await open();
    expect(values()).toEqual(["empty", "empty", "empty", "unread"]);
  });

  it("says a value without text is back, by its name alone", async () => {
    render(
      <FieldHistory
        {...settings}
        onRestore={() => {}}
        entries={[
          { id: "a", value: "x", at: now },
          { id: "b", value: <em>bold</em>, at: "2026-05-01T00:00:00Z" },
        ]}
      />,
    );
    await open();
    await userEvent.click(back("Bring back the value from May 1"));
    await waitFor(() => expect(said()).toContain("Price brought back"));
  });

  it("has no button for more once a page brings no cursor", async () => {
    const load = async ({ cursor }: { cursor: string | null }) =>
      cursor === null
        ? { entries: entries.slice(0, 2), cursor: "2" }
        : { entries: entries.slice(2) };
    render(<FieldHistory {...settings} load={load} />);
    await open();
    await userEvent.click(await screen.findByRole("button", { name: "Load more" }));
    await waitFor(() => expect(values()).toHaveLength(5));
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  it("shows that it loads again after a failure, and ignores a failure that comes too late", async () => {
    const answers = [
      later<FieldHistoryPage>(),
      later<FieldHistoryPage>(),
      later<FieldHistoryPage>(),
    ];
    let call = 0;
    const load = () => (answers[call++] as (typeof answers)[number]).promise;
    const view = render(<FieldHistory {...settings} load={load} resetKey={1} open />);
    await act(async () => answers[0]?.no(new Error("off")));
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("Loading history")).toBeInTheDocument();
    view.rerender(<FieldHistory {...settings} load={load} resetKey={2} open />);
    await act(async () => answers[1]?.no(new Error("late")));
    expect(screen.queryByText("The history could not be loaded", { selector: "p" })).toBeNull();
    await act(async () => answers[2]?.yes({ entries }));
    expect(values()).toHaveLength(5);
  });

  it("takes a late answer of a closing by the app for one of another opening", async () => {
    const answer = later<void>();
    const props = { ...settings, entries, onRestore: () => answer.promise };
    const view = render(<FieldHistory {...props} open />);
    await userEvent.click(back());
    view.rerender(<FieldHistory {...props} open={false} />);
    view.rerender(<FieldHistory {...props} open />);
    await act(async () => answer.no(new Error("Locked.")));
    expect(screen.queryByText("Locked.", { selector: "p" })).toBeNull();
    await waitFor(() => expect(said()).toContain("Locked."));
  });

  it("says what comes back while it is closed", async () => {
    const answers = [later<void>(), later<void>()];
    let call = 0;
    render(
      <FieldHistory {...settings} entries={entries} onRestore={() => answers[call++]?.promise} />,
    );
    await open();
    await userEvent.click(back());
    await userEvent.keyboard("{Escape}");
    await act(async () => answers[0]?.no(new Error("Locked.")));
    await waitFor(() => expect(said()).toContain("Locked."));
    await open();
    await userEvent.click(back());
    await userEvent.keyboard("{Escape}");
    await act(async () => answers[1]?.yes());
    await waitFor(() => expect(said()).toContain("Price brought back: 1,200"));
  });

  it("drops a refusal when it is tried again, and with the record", async () => {
    let tries = 0;
    const onRestore = () => (++tries === 2 ? new Promise(() => {}) : Promise.reject());
    const view = render(
      <FieldHistory {...settings} entries={entries} resetKey={1} onRestore={onRestore} />,
    );
    await open();
    const refused = () => screen.queryByText("That didn't work.", { selector: "p" });
    await userEvent.click(back());
    expect(refused()).toBeInTheDocument();
    await userEvent.click(back("Bring back 900 from March 1, 2025"));
    expect(refused()).toBeNull();
    expect(back()).toHaveAttribute("aria-disabled", "true");
    view.rerender(
      <FieldHistory {...settings} entries={entries} resetKey={2} onRestore={onRestore} />,
    );
    await userEvent.click(back());
    expect(refused()).toBeInTheDocument();
    view.rerender(
      <FieldHistory {...settings} entries={entries} resetKey={3} onRestore={onRestore} />,
    );
    expect(refused()).toBeNull();
  });

  it("says never changed with nothing at all, and writes no sign without a second half", async () => {
    const view = render(<FieldHistory {...settings} />);
    await open();
    expect(screen.getByText("Never changed")).toBeInTheDocument();
    view.rerender(
      <FieldHistory
        {...settings}
        entries={[
          { id: "a", value: "a", at: "nonsense", by: "Ana" },
          { id: "b", value: "b", at: "2025-01-02T00:00:00Z" },
        ]}
      />,
    );
    const meta = screen.getAllByRole("listitem").map((item) => item.children[1]?.textContent);
    expect(meta).toEqual(["Jan 2, 2025", "by Ana"]);
  });

  it("speaks another language", async () => {
    render(
      <FieldHistory
        label="Preis"
        locale="de-DE"
        timeZone="UTC"
        now={now}
        entries={entries}
        onRestore={() => {}}
        labels={{
          title: (label) => `Verlauf: ${label}`,
          empty: "leer",
          by: (name) => `von ${name}`,
          bringBack: "Zurückholen",
          bringBackOf: (value, date) => `${value} vom ${date} zurückholen`,
          close: "Schließen",
        }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Verlauf: Preis" }));
    expect(values()).toContain("1.200");
    expect(values()).toContain("leer");
    expect(screen.getByRole("button", { name: "1.200 vom 3. Mai zurückholen" })).toHaveTextContent(
      "Zurückholen",
    );
  });

  it("keeps the app's own handlers and label", () => {
    const onFocus = vi.fn();
    const { container } = render(
      <FieldHistory {...settings} entries={[]} onFocus={onFocus} aria-label="Mine" />,
    );
    fireEvent.focus(trigger());
    expect(onFocus).toHaveBeenCalled();
    expect(container.firstElementChild).toHaveAttribute("aria-label", "Mine");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <FieldHistory label="Price" ref={ref} className="opacity-50" entries={[]} />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<FieldHistory label="Price" entries={entries} />)).toContain(
      "History of Price",
    );
  });

  it("has no axe violations", async () => {
    render(<FieldHistory {...settings} entries={entries} onRestore={() => {}} />);
    await open();
    await expectNoA11yViolations(within(screen.getByRole("dialog")).getByRole("list"));
  });
});

describe("FieldHistory, with days", () => {
  it("puts plain days in their order, in the zone it writes in", async () => {
    render(
      <FieldHistory
        {...settings}
        timeZone="America/Los_Angeles"
        onRestore={() => {}}
        entries={[
          { id: "a", value: "first", at: "2026-04-03" },
          { id: "b", value: "now", at: "2026-05-05" },
          // The evening before in Los Angeles.
          { id: "c", value: "between", at: "2026-05-05T06:00:00Z" },
        ]}
      />,
    );
    await open();
    expect(values()).toEqual(["now", "between", "first"]);
    expect(back("Bring back first from April 3")).toBeInTheDocument();
    expect(back("Bring back between from May 4")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Bring back now/ })).toBeNull();
  });
});
