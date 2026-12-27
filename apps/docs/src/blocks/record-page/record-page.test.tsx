// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { RecordPage, type RecordPageProps } from "./record-page";
import * as data from "./record-page-data";
import { readable, written } from "./record-page-facts";
import { sampleFound, sampleNote, sampleServer } from "./record-page-sample";

const { labels } = data;
const sample = (sampleFound() as { record: data.Machine }).record;
const never = () => new Promise<never>(() => {});
const { signal } = new AbortController();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

testSectionContract(RecordPage, {
  level: 1,
  looks: [
    { first: { missing: "unknown" } },
    { first: { missing: "deleted", by: "Ida Holm", day: "2026-03-18" } },
    { first: { missing: "denied" } },
    {
      first: { record: { ...sample, state: "archived", since: { day: "2026-03-18" }, faults: [] } },
    },
    { first: { record: { ...sample, state: "out", since: { day: "2026-03-18", why: "Loud." } } } },
    { server: { ...sampleServer, open: never }, recordId: "C-20" },
  ],
  data: { ...data, first: sampleFound() },
  // Words for what this machine isn't at the moment.
  later: Object.values(data.states).map(({ label }) => label),
});

function server() {
  let now = sample;
  const save = vi.fn<NonNullable<data.RecordServer["save"]>>(async (_id, change, version) => {
    if (version < now.version) return { record: now, isSaved: false };
    now = { ...now, facts: { ...now.facts, ...change }, version: now.version + 1 };
    return { record: now, isSaved: true };
  });
  return {
    open: vi.fn<data.RecordServer["open"]>(async () => ({ record: now })),
    hours: vi.fn<data.RecordServer["hours"]>(async () => [{ month: "2026-02", hours: 449 }]),
    services: vi.fn<data.RecordServer["services"]>(async () => [
      {
        id: "S-1",
        day: "2025-11-18",
        what: "Oil and filters",
        by: "Norrby",
        hours: 900,
        cost: 1_460,
      },
    ]),
    papers: vi.fn<data.RecordServer["papers"]>(async () => [
      { id: "P-1", name: "Manual.pdf", bytes: 1_000, href: "/manual.pdf", until: null },
      { id: "P-2", name: "Leak test.pdf", bytes: 1_000, href: "/leak.pdf", until: "2020-01-31" },
    ]),
    history: vi.fn<data.RecordServer["history"]>(async (_id, { after }) =>
      after
        ? { entries: [happening("E-1", "built it")], hasMore: false }
        : { entries: [happening("E-3", "stopped it"), happening("E-2", "ran it")], hasMore: true },
    ),
    save,
    move: vi.fn<NonNullable<data.RecordServer["move"]>>(async (_id, state) => {
      now = { ...now, state, since: { day: "2026-03-18" }, version: now.version + 1 };
      return now;
    }),
    remove: vi.fn<NonNullable<data.RecordServer["remove"]>>(async () => {}),
    /** Somebody else changes it. */
    change(facts: Partial<data.Facts>) {
      now = { ...now, facts: { ...now.facts, ...facts }, version: now.version + 5 };
    },
  };
}
const happening = (id: string, did: string): data.Happening => ({
  id,
  who: "Mira Falk",
  at: "2026-03-11T09:20:00Z",
  did,
  changes: [{ fact: "cost", from: "10800", to: "11400" }],
});

let page = 0;
/** Each test has an address of its own, or what one writes late would come into the next. */
beforeEach(() => window.history.replaceState(null, "", `/record-page-${page++}`));
const at = (search: string) => window.history.replaceState(null, "", search);
const draw = async (props: RecordPageProps) => {
  const drawn = render(<RecordPage first={{ record: sample }} {...props} />);
  await act(async () => {});
  return drawn;
};
const press = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole("button", { name }));
const tab = (name: string) => screen.getByRole("link", { name: new RegExp(`^${name}`) });
/** One of the things that can be done with it, also when it stands in the menu. */
const doIt = async (name: string) => {
  const more = screen.queryByRole("button", { name: labels.more });
  if (!screen.queryByRole("button", { name }) && more) {
    await userEvent.click(more);
    return userEvent.click(await screen.findByRole("menuitem", { name }));
  }
  return press(name);
};
const contract = () => screen.getByRole("region", { name: "Service contract" });
const change = async (label: string, text: string) => {
  const box = within(contract()).getByLabelText(label);
  await userEvent.clear(box);
  if (text) await userEvent.type(box, text);
};

describe("each part by itself", () => {
  it("leaves the others standing when one can’t be loaded, and tries that one again", async () => {
    const own = server();
    own.hours.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await draw({ server: own });
    expect(await screen.findByText(labels.failed)).toBeTruthy();
    expect(screen.getByText("Oil pressure drops at a cold start")).toBeTruthy();
    expect(screen.getByText("NC-2291")).toBeTruthy();
    await press(labels.chart.retry);
    await waitFor(() => expect(screen.queryByText(labels.failed)).toBeNull());
    expect(own.hours).toHaveBeenCalledTimes(2);
    expect(own.open).not.toHaveBeenCalled();
  });

  it("asks for what is in a tab when somebody opens it, and once", async () => {
    const own = server();
    await draw({ server: own });
    expect(own.papers).not.toHaveBeenCalled();
    await userEvent.click(tab("Papers"));
    expect(await screen.findByText("Manual.pdf")).toBeTruthy();
    expect(screen.getByText(labels.expired("Jan 31, 2020"))).toBeTruthy();
    await userEvent.click(tab("Overview"));
    await userEvent.click(tab("Papers"));
    expect(screen.getByText("Manual.pdf")).toBeTruthy();
    expect(own.papers).toHaveBeenCalledTimes(1);
    expect(own.services).not.toHaveBeenCalled();
  });

  it("does the same when the chart itself can’t be fetched", async () => {
    vi.doMock("./record-page-hours", () => {
      throw new TypeError("Failed to fetch dynamically imported module");
    });
    await draw({ server: server() });
    expect(await screen.findByText(labels.failed)).toBeTruthy();
    expect(screen.getByRole("heading", { name: labels.hours })).toBeTruthy();
    vi.doUnmock("./record-page-hours");
    await press(labels.retry);
    expect(await screen.findByRole("figure", { name: new RegExp(labels.hours) })).toBeTruthy();
    expect(screen.queryByText(labels.failed)).toBeNull();
  });

  it("says so when what draws a tab can’t be fetched, and fetches it with the next press", async () => {
    vi.doMock("./record-page-parts", () => {
      throw new TypeError("Failed to fetch dynamically imported module");
    });
    at("?tab=papers");
    await draw({ server: server() });
    expect(await screen.findByText(labels.failed)).toBeTruthy();
    expect(screen.getByText("NC-2291")).toBeTruthy();
    vi.doUnmock("./record-page-parts");
    await press(labels.retry);
    expect(await screen.findByText("Manual.pdf")).toBeTruthy();
    expect(screen.queryByText(labels.failed)).toBeNull();
  });

  it("says when there is nothing in a tab", async () => {
    at("?tab=papers");
    await draw({ server: { ...server(), papers: async () => [], services: async () => [] } });
    expect(await screen.findByRole("heading", { name: labels.noPapers })).toBeTruthy();
    await userEvent.click(tab("Services"));
    expect((await screen.findAllByText(labels.noServices)).length).toBeGreaterThan(0);
  });

  it("adds older entries to the history, and says so when that fails", async () => {
    at("?tab=history");
    const own = server();
    await draw({ server: own });
    expect(await screen.findByText(/ran it/)).toBeTruthy();
    own.history.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await press(labels.feed.load);
    expect((await screen.findAllByText(labels.feed.error)).length).toBeGreaterThan(0);
    await press(labels.feed.retry);
    expect(await screen.findByText(/built it/)).toBeTruthy();
    expect(own.history.mock.calls.at(-1)?.[1].after).toBe("E-2");
    expect(screen.getByText(/stopped it/)).toBeTruthy();
  });
});

describe("the tab in the address", () => {
  it("opens there, adds an entry for each, and Back leads to the one before", async () => {
    at("?from=mail&tab=papers");
    await draw({ server: server() });
    expect(tab("Papers").getAttribute("aria-current")).toBe("page");
    await userEvent.click(tab("Services"));
    expect(window.location.search).toBe("?from=mail&tab=services");
    act(() => window.history.back());
    await waitFor(() => expect(tab("Papers").getAttribute("aria-current")).toBe("page"));
  });

  it("begins with the first tab when the address names one that isn’t there", async () => {
    at("?tab=secrets");
    await draw({ server: server() });
    expect(tab("Overview").getAttribute("aria-current")).toBe("page");
  });

  it("leaves a press with Ctrl to the browser", async () => {
    await draw({ server: server() });
    expect(tab("Papers").getAttribute("href")).toBe("?tab=papers");
    tab("Papers").addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(tab("Papers"), { ctrlKey: true });
    expect(tab("Overview").getAttribute("aria-current")).toBe("page");
  });
});

describe("when there is no record", () => {
  it.each([
    [{ missing: "unknown" }, labels.unknown("C-14"), labels.unknownText],
    [
      { missing: "deleted", by: "Ida Holm", day: "2026-03-18" },
      labels.deleted("C-14"),
      "Ida Holm deleted it on Mar 18, 2026.",
    ],
    [{ missing: "deleted" }, labels.deleted("C-14"), labels.deletedText],
    [{ missing: "denied" }, labels.denied, labels.deniedText],
  ] as [data.Found, string, string][])("says why: %o", async (found, title, text) => {
    await draw({ first: undefined, server: { ...server(), open: async () => found } });
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeTruthy();
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByRole("link", { name: labels.toList })).toBeTruthy();
    // Nothing had the focus here, so nobody takes it.
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    [{ missing: "deleted" }, labels.deleted("C-14")],
    [{ missing: "denied" }, labels.denied],
  ] as [data.Found, string][])("keeps what was being written: %o", async (found, title) => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    own.open.mockResolvedValueOnce(found);
    fireEvent(window, new Event("online"));
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeTruthy();
    const kept = screen.getByRole("region", { name: labels.unsaved });
    expect(within(kept).getByRole("term").textContent).toBe("Contract");
    expect(within(kept).getByRole("definition").textContent).toBe("NC-2292");
  });

  it("speaks of nothing that was written when nothing was", async () => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    own.open.mockResolvedValueOnce({ missing: "deleted" });
    fireEvent(window, new Event("online"));
    await screen.findByRole("heading", { level: 1, name: labels.deleted("C-14") });
    expect(screen.queryByText(labels.unsaved)).toBeNull();
  });

  it("offers to try again when it can’t be loaded", async () => {
    const own = server();
    own.open.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await draw({ first: undefined, server: own });
    expect(await screen.findByText(labels.failed)).toBeTruthy();
    await press(labels.retry);
    expect(await screen.findByRole("heading", { level: 1, name: "Compressor 14" })).toBeTruthy();
  });

  it("drops the answer about the record before", async () => {
    let late: (found: data.Found) => void = () => {};
    const own = server();
    own.open.mockImplementationOnce(() => new Promise((resolve) => (late = resolve)));
    const { rerender } = await draw({ first: undefined, server: own, recordId: "C-1" });
    own.change({ name: "The second" });
    rerender(<RecordPage server={own} recordId="C-2" />);
    expect(await screen.findByRole("heading", { name: "The second" })).toBeTruthy();
    late({ missing: "unknown" });
    await act(async () => {});
    expect(screen.getByRole("heading", { name: "The second" })).toBeTruthy();
  });

  it("looks again after a while, and keeps what stands there when that fails", async () => {
    const own = server();
    await draw({ server: own });
    const now = Date.now();
    fireEvent.blur(window);
    fireEvent.focus(window);
    expect(own.open).not.toHaveBeenCalled();
    fireEvent.blur(window);
    vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    own.open.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    fireEvent.focus(window);
    expect(await screen.findByText(labels.failedOver)).toBeTruthy();
    expect(screen.getByText("NC-2291")).toBeTruthy();
  });
});

describe("changing its facts", () => {
  it("sends only what was changed, and puts the focus where it belongs", async () => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    expect(document.activeElement).toBe(within(contract()).getByLabelText("With"));
    await change("Costs a year", "12000,5");
    await change("Runs until", "");
    await press(labels.save);
    await waitFor(() =>
      expect(own.save).toHaveBeenCalledWith(
        "C-14",
        { until: null, cost: 12_000.5 },
        sample.version,
      ),
    );
    expect(await screen.findByText("€12,000.50")).toBeTruthy();
    expect(within(contract()).getByRole("status").textContent).toBe(labels.saved);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: labels.changeGroup("Service contract") }),
    );
    // Nothing was changed, so nothing is sent.
    await press(labels.changeGroup("Machine"));
    await press(labels.save);
    expect(own.save).toHaveBeenCalledTimes(1);
  });

  it("asks for what is needed and for a number", async () => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Machine"));
    const machine = screen.getByRole("region", { name: "Machine" });
    await userEvent.clear(within(machine).getByLabelText("Serial number"));
    const power = within(machine).getByLabelText("Power (kW)");
    await userEvent.clear(power);
    await userEvent.type(power, "much");
    await press(labels.save);
    expect(await within(machine).findByText(labels.needed)).toBeTruthy();
    expect(within(machine).getByText(labels.needNumber)).toBeTruthy();
    expect(own.save).not.toHaveBeenCalled();
  });

  it("puts nothing over what somebody else has written, until people say so", async () => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    own.change({ contract: "NC-3000", partner: "Somebody" });
    await change("Contract", "NC-2292");
    await press(labels.save);
    expect(await screen.findByText(labels.taken)).toBeTruthy();
    expect(screen.getByText(labels.takenNow("NC-3000"))).toBeTruthy();
    expect((within(contract()).getByLabelText("Contract") as HTMLInputElement).value).toBe(
      "NC-2292",
    );
    await press(labels.save);
    await waitFor(() =>
      expect(own.save).toHaveBeenLastCalledWith(
        "C-14",
        { contract: "NC-2292" },
        sample.version + 5,
      ),
    );
    // What the other one has written elsewhere stays.
    expect(await screen.findByText("Somebody")).toBeTruthy();
  });

  it("asks as well when what somebody else has written came while the form was open", async () => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    own.change({ contract: "NC-3000" });
    fireEvent.blur(window);
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    fireEvent.focus(window);
    // It stands there at once, and what was written stays.
    expect(await screen.findByText(labels.takenNow("NC-3000"))).toBeTruthy();
    await press(labels.save);
    expect(await screen.findByText(labels.taken)).toBeTruthy();
    expect(own.save).not.toHaveBeenCalled();
    expect((within(contract()).getByLabelText("Contract") as HTMLInputElement).value).toBe(
      "NC-2292",
    );
    await press(labels.save);
    await waitFor(() =>
      expect(own.save).toHaveBeenLastCalledWith(
        "C-14",
        { contract: "NC-2292" },
        sample.version + 5,
      ),
    );
  });

  it("tells people of a change that came with the answer to another group", async () => {
    const own = server();
    let answer = () => {};
    own.save.mockImplementationOnce(async (_id, facts) => {
      await new Promise<void>((done) => {
        answer = done;
      });
      // Somebody else has changed the contract meanwhile, which takes nothing from this group.
      own.change({ ...facts, contract: "NC-3000" });
      return {
        ...((await own.open("C-14", { signal })) as { record: data.Machine }),
        isSaved: true,
      };
    });
    await draw({ server: own });
    await press(labels.changeGroup("Machine"));
    const machine = screen.getByRole("region", { name: "Machine" });
    await userEvent.type(within(machine).getByLabelText("Maker"), "!");
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    await userEvent.click(within(machine).getByRole("button", { name: labels.save }));
    await userEvent.click(within(contract()).getByRole("button", { name: labels.save }));
    await act(async () => answer());
    expect(await screen.findByText(labels.taken)).toBeTruthy();
    expect(screen.getByText(labels.takenNow("NC-3000"))).toBeTruthy();
    expect(own.save).toHaveBeenCalledTimes(1);
    await userEvent.click(within(contract()).getByRole("button", { name: labels.save }));
    await waitFor(() =>
      expect(own.save).toHaveBeenLastCalledWith(
        "C-14",
        { contract: "NC-2292" },
        sample.version + 5,
      ),
    );
  });

  it("blames nobody else for a change of one’s own whose answer was lost", async () => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    own.save.mockImplementationOnce(async (_id, facts) => {
      own.change(facts);
      throw new TypeError("Failed to fetch");
    });
    await press(labels.save);
    expect(await screen.findByText(labels.notSaved)).toBeTruthy();
    await press(labels.save);
    await waitFor(() => expect(within(contract()).queryByLabelText("Contract")).toBeNull());
    expect(within(contract()).getByText("NC-2292")).toBeTruthy();
    expect(screen.queryByText(labels.taken)).toBeNull();
  });

  it("counts nothing as changed that nobody has touched", async () => {
    const own = server();
    // As some servers send it.
    const facts = { ...sample.facts, partner: " Norrby", phone: null as unknown as string };
    await draw({ server: own, first: { record: { ...sample, facts } } });
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    await press(labels.save);
    await waitFor(() =>
      expect(own.save).toHaveBeenCalledWith("C-14", { contract: "NC-2292" }, sample.version),
    );
  });

  it("keeps what is written when the record goes into the archive meanwhile", async () => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    await doIt(labels.archive);
    expect(await screen.findByText(labels.isArchived("Mar 18, 2026"))).toBeTruthy();
    expect((within(contract()).getByLabelText("Contract") as HTMLInputElement).value).toBe(
      "NC-2292",
    );
    expect(screen.queryByRole("button", { name: labels.changeGroup("Machine") })).toBeNull();
    own.save.mockResolvedValueOnce({ ok: false, message: "It is in the archive." });
    await press(labels.save);
    expect(await screen.findByText("It is in the archive.")).toBeTruthy();
  });

  it("keeps what was written when it can’t be saved, and says a server’s own reason", async () => {
    const own = server();
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    own.save.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await press(labels.save);
    expect(await screen.findByText(labels.notSaved)).toBeTruthy();
    own.save.mockRejectedValueOnce(new Error("There is no such contract."));
    await press(labels.save);
    expect(await screen.findByText("There is no such contract.")).toBeTruthy();
    expect((within(contract()).getByLabelText("Contract") as HTMLInputElement).value).toBe(
      "NC-2292",
    );
  });

  it("keeps what is written while it saves, and sends that with the next press", async () => {
    const own = server();
    let answer = () => {};
    const usual = own.save.getMockImplementation();
    own.save.mockImplementationOnce(async (...asked) => {
      await new Promise<void>((done) => {
        answer = done;
      });
      return (await usual?.(...asked)) as { record: data.Machine; isSaved: boolean };
    });
    await draw({ server: own });
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    await press(labels.save);
    await userEvent.type(within(contract()).getByLabelText("Contract"), "-b");
    await act(async () => answer());
    const box = within(contract()).getByLabelText("Contract") as HTMLInputElement;
    expect(box.value).toBe("NC-2292-b");
    await press(labels.save);
    expect(own.save).toHaveBeenLastCalledWith(
      "C-14",
      { contract: "NC-2292-b" },
      sample.version + 1,
    );
    await waitFor(() => expect(within(contract()).queryByLabelText("Contract")).toBeNull());
    expect(within(contract()).getByText("NC-2292-b")).toBeTruthy();
    expect(screen.queryByText(sampleNote)).toBeNull();
  });

  it("says of the sample that it keeps nothing", async () => {
    await draw({});
    expect(screen.queryByText(sampleNote)).toBeNull();
    await doIt(labels.takeOut);
    expect(await screen.findByText(sampleNote, {}, { timeout: 5_000 })).toBeTruthy();
  });

  it("keeps a form that is open on another tab, and asks before a link leads away", async () => {
    await draw({ server: server() });
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    await userEvent.click(tab("Services"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await userEvent.click(tab("Overview"));
    expect((within(contract()).getByLabelText("Contract") as HTMLInputElement).value).toBe(
      "NC-2292",
    );
    const away = document.createElement("a");
    away.href = "/elsewhere";
    away.textContent = "Elsewhere";
    document.body.append(away);
    await userEvent.click(away);
    expect(await screen.findByRole("alertdialog", { name: labels.leave })).toBeTruthy();
    await press(labels.stay);
    away.remove();
  });

  it("asks as well before a link leads to another record at the same path", async () => {
    at("?id=C-14&tab=services");
    await draw({ server: server() });
    await userEvent.click(tab("Overview"));
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    const away = document.createElement("a");
    away.href = "?id=C-15&tab=services";
    away.textContent = "The next one";
    document.body.append(away);
    await userEvent.click(away);
    expect(await screen.findByRole("alertdialog", { name: labels.leave })).toBeTruthy();
    await press(labels.stay);
    away.remove();
  });

  it("takes twelve thousand for no twelve", () => {
    const cost = { id: "cost", label: "", kind: "money" } as const;
    expect(written(cost, "12,000", "en-US")).toBeUndefined();
    expect(written(cost, "12.375", "en-US")).toBe(12.375);
    expect(written(cost, "12.000", "de-DE")).toBeUndefined();
    expect(written(cost, "12,375", "de-DE")).toBe(12.375);
    expect(written(cost, "12000", "en-US")).toBe(12_000);
  });

  it("reads and writes each kind of fact", () => {
    const kinds = { locale: "en-US", currency: "EUR" };
    expect(readable({ id: "power", label: "", kind: "number", unit: "kW" }, 1_250, kinds)).toBe(
      "1,250",
    );
    expect(readable({ id: "until", label: "", kind: "day" }, null, kinds)).toBeUndefined();
    expect(written({ id: "cost", label: "", kind: "money" }, " 12,5 ")).toBe(12.5);
    expect(written({ id: "cost", label: "", kind: "money" }, "")).toBeNull();
    expect(written({ id: "cost", label: "", kind: "money" }, "-3")).toBeUndefined();
    expect(written({ id: "until", label: "", kind: "day" }, "")).toBeNull();
    expect(written({ id: "place", label: "" }, " Yard ")).toBe("Yard");
  });
});

describe("what can be done with it", () => {
  it("can only be read in the archive, and comes back from there", async () => {
    const own = server();
    await draw({ server: own });
    await doIt(labels.archive);
    expect(await screen.findByText(labels.isArchived("Mar 18, 2026"))).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Change:/ })).toBeNull();
    expect(screen.queryByRole("link", { name: labels.enterService })).toBeNull();
    await press(labels.bringBack);
    expect(await screen.findByRole("button", { name: "Change: Machine" })).toBeTruthy();
    expect(own.move.mock.calls.map(([, to]) => to)).toEqual(["archived", "running"]);
  });

  it("says when it isn’t clear whether something was done", async () => {
    const own = server();
    own.move.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await draw({ server: own });
    await doIt(labels.takeOut);
    expect(await screen.findByText(labels.notMoved)).toBeTruthy();
    await press(labels.dismiss);
    expect(screen.queryByText(labels.notMoved)).toBeNull();
  });

  it("takes a no that is returned for a no", async () => {
    const own = server();
    await draw({ server: own });
    own.move.mockResolvedValueOnce({ ok: false, message: "The night shift needs it." });
    await doIt(labels.takeOut);
    expect(await screen.findByText("The night shift needs it.")).toBeTruthy();
    await press(labels.dismiss);
    own.remove.mockResolvedValueOnce({ ok: false });
    await doIt(labels.remove);
    const asked = await screen.findByRole("alertdialog");
    await userEvent.click(within(asked).getByRole("button", { name: labels.removeAction }));
    expect(await within(asked).findByText(labels.refused)).toBeTruthy();
    expect(screen.queryByText(labels.deleted("C-14"))).toBeNull();
    await userEvent.click(within(asked).getByRole("button", { name: labels.cancel }));
    await press(labels.changeGroup("Service contract"));
    await change("Contract", "NC-2292");
    own.save.mockResolvedValueOnce({ ok: false, message: "There is no such contract." });
    await press(labels.save);
    expect(await screen.findByText("There is no such contract.")).toBeTruthy();
  });

  it("names what is deleted with it, and moves the focus to what then stands there", async () => {
    const own = server();
    await draw({ server: own });
    own.remove.mockRejectedValueOnce(new Error("It still cools a hall."));
    await doIt(labels.remove);
    const asked = await screen.findByRole("alertdialog", { name: "Delete Compressor 14?" });
    expect(asked.textContent).toContain("its 9 services and 5 papers");
    await userEvent.click(within(asked).getByRole("button", { name: labels.removeAction }));
    expect(await within(asked).findByText("It still cools a hall.")).toBeTruthy();
    await userEvent.click(within(asked).getByRole("button", { name: /Delete|again/ }));
    const title = await screen.findByRole("heading", { level: 1, name: labels.deleted("C-14") });
    await waitFor(() => expect(document.activeElement).toBe(title));
  });

  it("offers nothing that the server can’t do", async () => {
    const { open, hours, services, papers, history } = server();
    await draw({ server: { open, hours, services, papers, history }, serviceHref: null });
    expect(screen.queryByRole("button", { name: /^Change:/ })).toBeNull();
    expect(screen.queryByRole("link", { name: labels.enterService })).toBeNull();
    for (const name of [labels.takeOut, labels.archive, labels.remove])
      expect(screen.queryByText(name)).toBeNull();
  });
});

it("shows what is withheld nowhere", async () => {
  at("?tab=history");
  await draw({ server: server(), withheld: ["cost", "place", "duty"] });
  expect(await screen.findByText(/ran it/)).toBeTruthy();
  expect(screen.queryByText(/11,400/)).toBeNull();
  expect(screen.queryByText("Engine room 2")).toBeNull();
  await userEvent.click(tab("Services"));
  expect((await screen.findAllByText("Oil and filters")).length).toBeGreaterThan(0);
  expect(screen.queryByText(labels.cost)).toBeNull();
  expect(screen.queryByText("€1,460.00")).toBeNull();
});
