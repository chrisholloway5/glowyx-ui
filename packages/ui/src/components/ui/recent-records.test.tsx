import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type RecentRecord, RecentRecords, useRecentRecords } from "./recent-records.js";

const now = Date.parse("2026-05-10T12:00:00Z");
const record = (id: string, title: string, over: Partial<RecentRecord> = {}): RecentRecord => ({
  id,
  kind: "order",
  title,
  href: `/orders/${id}`,
  at: now - Number(id) * 3_600_000,
  ...over,
});
const three = [record("1", "Nordwind"), record("2", "Harbour"), record("3", "Meadow")];

beforeEach(() => localStorage.clear());

const links = () => screen.getAllByRole("link").map((link) => link.textContent);
const said = () => screen.queryAllByRole("status").map((node) => node.textContent);
const button = (name: string) => screen.getByRole("button", { name });
const cross = (title: string) => button(`Remove ${title} from recent records`);

function App({ start = three }: { start?: RecentRecord[] }) {
  const [records, setRecords] = useState(start);
  return (
    <RecentRecords
      variant="list"
      locale="en-US"
      now={now}
      records={records}
      onRemove={(id) => setRecords((all) => all.filter((one) => one.id !== id))}
      onPinnedChange={(id, pinned) =>
        setRecords((all) => all.map((one) => (one.id === id ? { ...one, pinned } : one)))
      }
    />
  );
}

describe("RecentRecords", () => {
  it("lists pinned above the others, newest first, and leaves out the current one", () => {
    render(
      <RecentRecords
        variant="list"
        current="1"
        kinds={{ order: { label: "Order", icon: <svg /> } }}
        records={[...three, record("4", "Zebra", { pinned: true, detail: "Berlin" })]}
      />,
    );
    expect(links()).toEqual(["Zebra", "Harbour", "Meadow"]);
    expect(screen.getByRole("list", { name: "Pinned" })).toHaveTextContent("Zebra");
    expect(screen.getByRole("list", { name: "Lately" })).toHaveTextContent("Harbour");
    expect(screen.getByRole("link", { name: "Zebra" })).toHaveAccessibleDescription(
      "Order, Berlin",
    );
    // Without handlers there is nothing that would do nothing.
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says that nothing was opened", () => {
    render(<RecentRecords variant="list" records={[]} />);
    expect(screen.getByText("Nothing opened yet")).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("drops an address that runs a script", () => {
    const bad = record("9", "Bad", { href: "javascript:alert(1)" });
    render(<RecentRecords variant="list" records={[bad, ...three]} />);
    expect(links()).toEqual(["Nordwind", "Harbour", "Meadow"]);
  });

  it("searches among them, and says how many match", async () => {
    render(
      <RecentRecords
        variant="list"
        locale="en-US"
        kinds={{ order: { label: "Invoice" } }}
        records={[...three, record("4", "Ash", { detail: "Harbour road" })]}
      />,
    );
    const search = screen.getByRole("searchbox", { name: "Search recent records" });
    await userEvent.type(search, "harbour");
    expect(links()).toEqual(["Harbour", "Ash"]);
    await waitFor(() => expect(said()).toContain("2 records"));
    await userEvent.type(search, " road");
    await waitFor(() => expect(said()).toContain("1 record"));
    await userEvent.clear(search);
    await userEvent.type(search, "invoice");
    expect(links()).toHaveLength(4);
    await userEvent.type(search, "zz");
    expect(screen.getByText("Nothing matches", { selector: "p" })).toBeInTheDocument();
    await waitFor(() => expect(said()).toContain("Nothing matches"));
  });

  it("pins with a toggle button, says it, and keeps the focus on it", async () => {
    render(<App />);
    const pin = button("Pin Harbour");
    expect(pin).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(pin);
    expect(links()[0]).toBe("Harbour");
    expect(button("Pin Harbour")).toHaveAttribute("aria-pressed", "true");
    expect(button("Pin Harbour")).toHaveFocus();
    await waitFor(() => expect(said()).toContain("Harbour pinned"));
    await userEvent.click(button("Pin Harbour"));
    expect(button("Pin Harbour")).toHaveFocus();
    await waitFor(() => expect(said()).toContain("Harbour unpinned"));
  });

  it("keeps the focus after removing, on the next row's link", async () => {
    render(<App />);
    await userEvent.click(cross("Harbour"));
    expect(screen.getByRole("link", { name: "Meadow" })).toHaveFocus();
    await waitFor(() => expect(said()).toContain("Harbour removed"));
    await userEvent.click(cross("Meadow"));
    expect(screen.getByRole("link", { name: "Nordwind" })).toHaveFocus();
    await userEvent.click(cross("Nordwind"));
    expect(screen.getByText("Nothing opened yet")).toHaveFocus();
  });

  it("doesn't take the second half of a double press for the next row", () => {
    const removed = vi.fn();
    render(<RecentRecords variant="list" records={three} onRemove={removed} />);
    fireEvent.click(cross("Harbour"), { detail: 2 });
    expect(removed).not.toHaveBeenCalled();
    fireEvent.click(cross("Harbour"), { detail: 1 });
    expect(removed).toHaveBeenCalledWith("2", expect.objectContaining({ kind: "order" }));
  });

  it("goes to the search when no row is left for the words", async () => {
    render(<App />);
    await userEvent.type(screen.getByRole("searchbox"), "Harbour");
    await userEvent.click(cross("Harbour"));
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });

  it("keeps what it has in the browser, and follows another tab", async () => {
    const stored = (records: RecentRecord[]) => JSON.stringify({ at: Date.now(), value: records });
    localStorage.setItem("recent", stored([...three, { id: 1 } as never]));
    render(<RecentRecords variant="list" storageKey="recent" now={now} />);
    expect(links()).toEqual(["Nordwind", "Harbour", "Meadow"]);
    act(() => screen.getByRole("link", { name: "Harbour" }).focus());
    localStorage.setItem("recent", stored([three[0], three[2]] as RecentRecord[]));
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "recent" }));
    });
    expect(links()).toEqual(["Nordwind", "Meadow"]);
    expect(screen.getByRole("link", { name: "Meadow" })).toHaveFocus();
    await userEvent.click(button("Pin Meadow"));
    expect(links()).toEqual(["Meadow", "Nordwind"]);
    await userEvent.click(cross("Nordwind"));
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("recent") ?? "{}").value).toEqual([
        { ...three[2], pinned: true },
      ]),
    );
  });

  it("leaves the browser alone for records it is given", async () => {
    localStorage.setItem("mine", JSON.stringify({ at: Date.now(), value: three }));
    const removed = vi.fn();
    const pinned = vi.fn();
    const given = [record("7", "Seven")];
    render(
      <RecentRecords
        variant="list"
        storageKey="mine"
        records={given}
        onRemove={removed}
        onPinnedChange={pinned}
      />,
    );
    expect(links()).toEqual(["Seven"]);
    await userEvent.click(button("Pin Seven"));
    await userEvent.click(cross("Seven"));
    expect(pinned).toHaveBeenCalledWith("7", true, expect.objectContaining({ kind: "order" }));
    expect(removed).toHaveBeenCalledWith("7", expect.objectContaining({ kind: "order" }));
    expect(JSON.parse(localStorage.getItem("mine") ?? "{}").value).toEqual(three);
    expect(
      renderToString(<RecentRecords variant="list" storageKey="mine" records={given} />),
    ).toContain("Seven");
    expect(renderToString(<RecentRecords variant="list" />)).toContain("Nothing opened yet");
  });

  it("leaves out each stored record that lacks something", () => {
    const whole = three[0] as RecentRecord;
    const broken = [
      null,
      { ...whole, id: 4 },
      { ...whole, id: "b", kind: undefined },
      { ...whole, id: "c", title: 1 },
      { ...whole, id: "d", href: undefined },
      { ...whole, id: "e", at: "yesterday" },
      { ...whole, id: "f", href: "javascript:alert(1)" },
    ];
    localStorage.setItem("broken", JSON.stringify({ at: Date.now(), value: [...broken, whole] }));
    expect(renderHook(() => useRecentRecords("broken")).result.current.records).toEqual([whole]);
  });

  it("starts with an empty search every time it opens", async () => {
    render(<RecentRecords records={three} />);
    await userEvent.click(button("Recent"));
    await userEvent.type(screen.getByRole("searchbox"), "harb");
    await userEvent.keyboard("{Escape}{Escape}");
    await waitFor(() => expect(screen.queryByRole("searchbox")).toBeNull());
    await userEvent.click(button("Recent"));
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("tells the app too when it keeps them itself", async () => {
    localStorage.setItem("recent", JSON.stringify({ at: Date.now(), value: three }));
    const pinned = vi.fn();
    const removed = vi.fn();
    render(
      <RecentRecords
        variant="list"
        storageKey="recent"
        onPinnedChange={pinned}
        onRemove={removed}
      />,
    );
    await userEvent.click(button("Pin Meadow"));
    await userEvent.click(cross("Harbour"));
    expect(pinned).toHaveBeenCalledWith("3", true, expect.objectContaining({ kind: "order" }));
    expect(removed).toHaveBeenCalledWith("2", expect.objectContaining({ kind: "order" }));
  });

  it("opens from a button, and closes when a link is followed", async () => {
    render(<RecentRecords records={three} size="sm" />);
    await userEvent.click(button("Recent"));
    expect(screen.getByRole("heading", { name: "Recent records" })).toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox"), "Mea");
    fireEvent.click(screen.getByRole("link"), { ctrlKey: true });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await userEvent.click(button("Recent"));
    // It begins anew, without the words of last time.
    expect(links()).toHaveLength(3);
  });

  it("draws the same on the server and in the browser, without a jump to empty", async () => {
    localStorage.setItem("recent", JSON.stringify({ at: Date.now(), value: three }));
    const element = <RecentRecords variant="list" storageKey="recent" />;
    const html = renderToString(element);
    expect(html).not.toContain("Nordwind");
    expect(html).not.toContain("Nothing opened yet");
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = html;
    const failed = vi.fn();
    const root = await act(async () =>
      hydrateRoot(container, element, { onRecoverableError: failed }),
    );
    onTestFinished(() => {
      act(() => root.unmount());
      container.remove();
    });
    expect(failed).not.toHaveBeenCalled();
    expect(container).toHaveTextContent("Nordwind");
  });

  it("speaks another language", () => {
    render(
      <RecentRecords
        variant="list"
        records={three}
        onRemove={() => {}}
        labels={{ search: "Suchen", lately: "Zuletzt", remove: (title) => `${title} entfernen` }}
      />,
    );
    expect(screen.getByRole("searchbox", { name: "Suchen" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Zuletzt" })).toBeInTheDocument();
    expect(button("Nordwind entfernen")).toBeInTheDocument();
  });

  it("keeps the app's own handlers, role and name", () => {
    const onFocus = vi.fn();
    const { container } = render(
      <RecentRecords records={three} onFocus={onFocus} aria-label="Mine" role="group" />,
    );
    fireEvent.focus(button("Recent"));
    expect(onFocus).toHaveBeenCalled();
    expect(container.firstElementChild).toHaveAttribute("aria-label", "Mine");
    expect(container.firstElementChild).toHaveAttribute("role", "group");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(<RecentRecords ref={ref} className="opacity-50" />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("has no axe violations", async () => {
    render(<App />);
    await expectNoA11yViolations(document.body);
  });
});

function Seen({ id }: { id: string }) {
  const { visit, records } = useRecentRecords("s");
  useEffect(() => visit({ id, kind: "order", title: "A", href: "/a" }), [visit, id]);
  return <p>{records.length}</p>;
}

describe("useRecentRecords", () => {
  // A key of its own for each test: what waits to be written is kept by key.
  let tests = 0;
  const stored = () => {
    tests += 1;
    const key = `k${tests}`;
    return renderHook(() => useRecentRecords(key, { max: 2 }));
  };
  const titles = (records: RecentRecord[]) => records.map((one) => one.title);
  const visit = (id: string, title: string, kind = "order") => ({
    id,
    kind,
    title,
    href: `/x/${id}`,
  });

  it("moves a record up and doesn't double it", () => {
    vi.useFakeTimers({ now });
    onTestFinished(() => void vi.useRealTimers());
    const { result } = stored();
    act(() => result.current.visit(visit("1", "A")));
    vi.advanceTimersByTime(1000);
    act(() => result.current.visit(visit("2", "B")));
    vi.advanceTimersByTime(1000);
    act(() => result.current.visit(visit("1", "A2")));
    expect(titles(result.current.records)).toEqual(["A2", "B"]);
  });

  it("keeps pinned ones beyond max, and what was pinned stays so on the next visit", () => {
    vi.useFakeTimers({ now });
    onTestFinished(() => void vi.useRealTimers());
    const { result } = stored();
    act(() => result.current.visit(visit("1", "A")));
    act(() => result.current.pin("1", true));
    for (const id of ["2", "3", "4"]) {
      vi.advanceTimersByTime(1000);
      act(() => result.current.visit(visit(id, id)));
    }
    expect(titles(result.current.records)).toEqual(["4", "3", "A"]);
    act(() => result.current.visit(visit("1", "A")));
    expect(result.current.records.find((one) => one.id === "1")?.pinned).toBe(true);
  });

  it("tells records of two kinds with one id apart", () => {
    const { result } = stored();
    act(() => result.current.visit(visit("7", "Order 7")));
    act(() => result.current.visit(visit("7", "Invoice 7", "invoice")));
    act(() => result.current.pin("7", true, "invoice"));
    expect(result.current.records.filter((one) => one.pinned).map((one) => one.kind)).toEqual([
      "invoice",
    ]);
    act(() => result.current.remove("7", "order"));
    expect(titles(result.current.records)).toEqual(["Invoice 7"]);
    act(() => result.current.visit(visit("7", "Order 7")));
    act(() => result.current.remove("7"));
    expect(result.current.records).toEqual([]);
  });

  it("forgets all, and takes no address that runs a script", async () => {
    const { result } = stored();
    act(() => result.current.visit({ ...visit("1", "A"), href: "javascript:alert(1)" }));
    expect(result.current.records).toEqual([]);
    act(() => result.current.visit(visit("1", "A")));
    act(() => result.current.clear());
    expect(result.current.records).toEqual([]);
  });

  it("counts one visit of an effect under StrictMode", () => {
    render(
      <StrictMode>
        <Seen id="1" />
      </StrictMode>,
    );
    expect(screen.getByRole("paragraph")).toHaveTextContent("1");
  });

  it("leaves out what another hand has written", () => {
    localStorage.setItem("odd", JSON.stringify({ at: Date.now(), value: { no: "list" } }));
    expect(renderHook(() => useRecentRecords("odd")).result.current.records).toEqual([]);
  });
});

describe("RecentRecords, while it is searched and across kinds", () => {
  it("says what was removed while one searches, and not only how many are left", async () => {
    render(<App start={[...three, record("4", "Meadow Farm")]} />);
    await userEvent.type(screen.getByRole("searchbox"), "Meadow");
    await waitFor(() => expect(said()).toContain("2 records"));
    await userEvent.click(cross("Meadow"));
    await waitFor(() => expect(said()).toContain("Meadow removed"));
  });

  it("tells the app which kind it is, and hides the open one of its kind only", async () => {
    const onRemove = vi.fn();
    const onPinnedChange = vi.fn();
    const invoice = record("1", "Invoice", { kind: "invoice" });
    const view = render(
      <RecentRecords
        variant="list"
        records={[...three, invoice]}
        onRemove={onRemove}
        onPinnedChange={onPinnedChange}
      />,
    );
    await userEvent.click(cross("Invoice"));
    expect(onRemove).toHaveBeenCalledWith("1", invoice);
    await userEvent.click(button("Pin Invoice"));
    expect(onPinnedChange).toHaveBeenCalledWith("1", true, invoice);
    view.rerender(
      <RecentRecords
        variant="list"
        records={[...three, invoice]}
        current={{ id: "1", kind: "order" }}
      />,
    );
    expect(links()).toEqual(["Invoice", "Harbour", "Meadow"]);
  });
});
