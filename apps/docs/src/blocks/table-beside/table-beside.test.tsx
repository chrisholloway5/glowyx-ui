// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TableBeside, type TableBesideProps } from "./table-beside";
import * as data from "./table-beside-data";
import { readRate } from "./table-beside-record";
import { sampleFirst, sampleNote, sampleServer } from "./table-beside-sample";

const usual: data.ListQuery = {
  search: "",
  filters: [],
  sort: [{ column: "name", direction: "ascending" }],
  page: 1,
  pageSize: 25,
};
const nothing: data.ListAnswer = { rows: [], count: 0 };

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

testSectionContract(TableBeside, {
  level: 1,
  looks: [
    // Nothing there yet, for somebody who may only read.
    { server: { find: async () => nothing, open: async () => null }, first: nothing },
  ],
  data: { ...data, first: sampleFirst(usual) },
  // What can be done with a tool stands in the panel.
  later: Object.values(data.states).flatMap(({ actions }) => actions.map(({ label }) => label)),
});

const tool = (number: number, more: Partial<data.Tool> = {}): data.Tool => ({
  id: `T-${number}`,
  name: `Tool ${number}`,
  group: "Lifting",
  place: "Yard",
  state: "free",
  back: null,
  rate: 10,
  version: 1,
  ...more,
});
const whole = (record: data.Tool): data.Tool => ({
  ...record,
  more: record.more ?? {
    maker: "Hebbel",
    serial: `HE-${record.id}`,
    bought: "2024-03-31",
    nextCheck: "2026-06-05",
    note: "",
    hires: [],
    papers: [],
  },
});

/** Few tools, as each row takes its time to draw here. With 60 there are pages to turn. */
function server(count = 8) {
  const all = new Map<string, data.Tool>(
    Array.from({ length: count }, (_, at) => [`T-${at + 101}`, tool(at + 101)]),
  );
  const find = vi.fn<data.ToolServer["find"]>(async ({ search, page, pageSize }) => {
    const found = [...all.values()].filter(({ name }) => name.includes(search));
    const from = (page - 1) * Number(pageSize);
    return { rows: found.slice(from, from + Number(pageSize)), count: found.length };
  });
  const open = vi.fn<data.ToolServer["open"]>(async (id) => {
    const record = all.get(id);
    return record ? whole(record) : null;
  });
  const save = vi.fn<NonNullable<data.ToolServer["save"]>>(async (id, change, version) => {
    const now = whole(all.get(id) as data.Tool);
    if (version < now.version) return { record: now, isSaved: false };
    const next = { ...now, ...change, version: now.version + 1 };
    all.set(id, next);
    return { record: next, isSaved: true };
  });
  return { all, find, open, save };
}
/** An answer that comes when the test says so. */
function later<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

let page = 0;
/** Each test has an address of its own, or what one writes late would come into the next. */
beforeEach(() => window.history.replaceState(null, "", `/table-beside-${page++}`));
const at = (search: string) => window.history.replaceState(null, "", search);
/** The first size is measured, and none follows. */
class SilentObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
/** In a page as wide as this, in px, where jsdom has no widths of its own. */
const draw = (props: TableBesideProps, width = 1_100) => {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(width);
  vi.stubGlobal("ResizeObserver", SilentObserver);
  return render(<TableBeside {...props} />);
};
const settled = () => act(async () => {});
const link = (number: number) => screen.findByRole("link", { name: new RegExp(`^Tool ${number}`) });
const choose = async (number: number) => userEvent.click(await link(number));
const press = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole("button", { name }));
/** The panel, once it shows this tool as a whole. */
const panelOf = async (number: number) => {
  await screen.findByText(`HE-T-${number}`);
  return screen.getByRole("region", { name: new RegExp(`T-${number}$`) });
};
const open = () => new URLSearchParams(window.location.search).get("open");
const write = async (field: string, text: string) => {
  await press(new RegExp(`^Change ${field}`));
  const box = await screen.findByRole("textbox", { name: field });
  await userEvent.clear(box);
  await userEvent.type(box, text);
  return box;
};

describe("one after another", () => {
  it("opens a record beside the list, says so in the address, and gives the focus back", async () => {
    draw({ server: server() });
    await choose(103);
    const panel = await panelOf(103);
    expect(open()).toBe("T-103");
    expect((await link(103)).closest("tr")?.getAttribute("aria-current")).toBe("true");
    await userEvent.click(within(panel).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(open()).toBeNull());
    expect(screen.queryByText("HE-T-103")).toBeNull();
    expect(document.activeElement?.closest("tr")).toBe((await link(103)).closest("tr"));
  });

  it("leaves a press with Ctrl to the browser, which opens a tab", async () => {
    draw({ server: server() });
    const row = await link(103);
    expect(row.getAttribute("href")).toBe("?open=T-103");
    row.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(row, { ctrlKey: true });
    await settled();
    expect(open()).toBeNull();
  });

  it("goes from row to row with the arrow keys", async () => {
    draw({ server: server() });
    (await link(101)).focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}");
    expect(document.activeElement).toBe(await link(102));
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(document.activeElement).toBe(await link(101));
    await userEvent.keyboard("{Enter}");
    await panelOf(101);
  });

  it("goes on to the first of the next page, and Back closes the record all the same", async () => {
    at("?q=Tool");
    const length = window.history.length;
    draw({ server: server(60) });
    await choose(125);
    await panelOf(125);
    await press("Next tool");
    await panelOf(126);
    await waitFor(() => expect(open()).toBe("T-126"));
    expect(new URLSearchParams(window.location.search).get("page")).toBe("2");
    // One entry for the record that was opened, and none for going on.
    expect(window.history.length).toBe(length + 1);
    await press("Previous tool");
    await panelOf(125);
    act(() => window.history.back());
    await waitFor(() => expect(open()).toBeNull());
    await waitFor(() => expect(screen.queryByText("HE-T-125")).toBeNull());
    expect(window.location.search).toBe("?q=Tool");
  });

  it("drops the answer about a record that nobody looks at any more", async () => {
    const own = server();
    const slow = later<data.Tool | null>();
    own.open.mockImplementationOnce(() => slow.promise);
    draw({ server: own });
    await choose(103);
    await choose(104);
    await panelOf(104);
    slow.resolve(whole(tool(103)));
    await settled();
    expect(screen.queryByText("HE-T-103")).toBeNull();
    expect(screen.getByText("HE-T-104")).toBeTruthy();
  });
});

it("lies over the list on a phone, which then shows its first columns only", async () => {
  draw({ server: server() }, 360);
  await choose(103);
  expect(await screen.findByRole("dialog", { name: /T-103$/ })).toBeTruthy();
  const heads = screen.getAllByRole("columnheader", { hidden: true });
  expect(heads.map((head) => head.textContent)).toEqual([data.labels.name, data.labels.state]);
});

describe("a link that somebody was sent", () => {
  it("opens the list and the record, also one that isn’t in it", async () => {
    at("?q=Tool+11&open=T-140");
    const own = server(60);
    draw({ server: own });
    await panelOf(140);
    expect(own.find.mock.calls.at(-1)?.[0]).toMatchObject({ search: "Tool 11" });
    expect(screen.getAllByText(data.labels.panel.notInList).length).toBeGreaterThan(0);
    // There is no list to go back to, so closing leaves the page where it is.
    await press("Close");
    await waitFor(() => expect(window.location.search).toBe("?q=Tool+11"));
  });

  it("says so when there is no such record, and when it can’t be loaded", async () => {
    at("?open=T-999");
    const own = server();
    draw({ server: own });
    expect(await screen.findByText(data.labels.panel.notFound)).toBeTruthy();
    own.open.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await choose(102);
    expect(await screen.findByText(data.labels.panel.failed)).toBeTruthy();
    await press("Try again");
    await panelOf(102);
  });

  it("says so when what draws a record can’t be fetched, and fetches it with the next press", async () => {
    vi.doMock("./table-beside-record", () => {
      throw new TypeError("Failed to fetch dynamically imported module");
    });
    draw({ server: server() });
    await choose(102);
    expect(await screen.findByText(data.labels.panel.failed)).toBeTruthy();
    vi.doUnmock("./table-beside-record");
    await press("Try again");
    await panelOf(102);
  });

  it("keeps the record when the list can’t be loaded", async () => {
    at("?open=T-102");
    const own = server();
    own.find.mockRejectedValue(new TypeError("Failed to fetch"));
    draw({ server: own });
    await panelOf(102);
    expect(screen.getByText(data.labels.failed)).toBeTruthy();
  });
});

describe("changing a record", () => {
  it("sends the one field with the version that was seen, and shows it in the list too", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    await write("price a day", "12,50{Enter}");
    await waitFor(() => expect(own.save).toHaveBeenCalledWith("T-103", { rate: 12.5 }, 1));
    await waitFor(() => expect(screen.getAllByText("€12.50")).toHaveLength(2));
    // The next one is based on what the first has made, also before the list was loaded again.
    await write("name", "Better name{Enter}");
    await waitFor(() =>
      expect(own.save).toHaveBeenLastCalledWith("T-103", { name: "Better name" }, 2),
    );
    const loads = own.find.mock.calls.length;
    await press("Next tool");
    await panelOf(104);
    expect(own.find.mock.calls.length).toBe(loads + 1);
  });

  it("doesn’t save what makes no sense", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    await write("price a day", "cheap{Enter}");
    expect((await screen.findAllByText(data.labels.needRate)).length).toBeGreaterThan(0);
    expect(own.save).not.toHaveBeenCalled();
    expect([readRate(" 24,5 "), readRate("0"), readRate("-3"), readRate("1.234")]).toEqual([
      24.5,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("puts nothing over what somebody else has written, until people say so", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    own.all.set("T-103", whole(tool(103, { name: "Theirs", version: 7 })));
    const box = await write("name", "Mine{Enter}");
    expect((await screen.findAllByText(data.labels.taken("Theirs"))).length).toBeGreaterThan(0);
    expect((box as HTMLInputElement).value).toBe("Mine");
    expect(own.all.get("T-103")?.name).toBe("Theirs");
    await userEvent.type(screen.getByRole("textbox", { name: "name" }), "{Enter}");
    await waitFor(() => expect(own.save).toHaveBeenLastCalledWith("T-103", { name: "Mine" }, 7));
    await waitFor(() => expect(own.all.get("T-103")?.name).toBe("Mine"));
  });

  it("shows the state as it is when somebody else was faster", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    const panel = await panelOf(103);
    own.all.set("T-103", whole(tool(103, { state: "repair", version: 2 })));
    const [first] = data.states.free.actions;
    await press(first?.label ?? "");
    expect((await screen.findByRole("alert")).textContent).toContain(
      data.labels.takenState(data.states.repair.label),
    );
    expect(within(panel).getAllByText(data.states.repair.label).length).toBeGreaterThan(0);
  });

  it("keeps what was written when no answer comes, and says a server’s own reason", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    own.save.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const box = await write("name", "Mine{Enter}");
    // It stands at the field, and a moment later where a screen reader hears it, too.
    expect((await screen.findAllByText(data.labels.notSaved)).length).toBeGreaterThan(0);
    expect((box as HTMLInputElement).value).toBe("Mine");
    own.save.mockRejectedValueOnce(new Error("This tool is locked for the stocktaking."));
    await userEvent.type(screen.getByRole("textbox", { name: "name" }), "{Enter}");
    expect(
      (await screen.findAllByText("This tool is locked for the stocktaking.")).length,
    ).toBeGreaterThan(0);
  });

  it("takes back nothing at the second press of a double click", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    const [first] = data.states.free.actions;
    await press(first?.label ?? "");
    await waitFor(() => expect(own.save).toHaveBeenCalledTimes(1));
    // In the page it can come to stand under the pointer.
    const [next] = data.states[first?.to ?? "out"].actions;
    fireEvent.click(await screen.findByRole("button", { name: next?.label ?? "" }), { detail: 2 });
    await settled();
    expect(own.save).toHaveBeenCalledTimes(1);
  });

  it("takes a no that is returned for a no", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    own.save.mockResolvedValueOnce({ ok: false, message: "It is on a lorry just now." });
    await press(data.states.free.actions[0]?.label ?? "");
    expect(await screen.findByText("It is on a lorry just now.")).toBeTruthy();
    own.save.mockResolvedValueOnce({ ok: false });
    await press(data.states.free.actions[0]?.label ?? "");
    expect(await screen.findByText(data.labels.refused)).toBeTruthy();
  });

  it("says over the list what was not saved once another record is open", async () => {
    const own = server();
    const slow = later<{ record: data.Tool; isSaved: boolean }>();
    own.save.mockImplementationOnce(() => slow.promise);
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    const [first] = data.states.free.actions;
    await press(first?.label ?? "");
    await press("Next tool");
    await panelOf(104);
    slow.reject(new TypeError("Failed to fetch"));
    const text = data.labels.notSavedElsewhere("Tool 103", data.labels.notSaved, undefined);
    expect(await screen.findByText(text)).toBeTruthy();
    await press(data.labels.show);
    await panelOf(103);
    expect(screen.queryByText(text)).toBeNull();
  });

  it("loses no words that were not saved, also of two records, until somebody has read them", async () => {
    const own = server();
    const answers = [later<never>(), later<never>()];
    for (const { promise } of answers) own.save.mockImplementationOnce(() => promise);
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    await write("name", "The good one{Enter}");
    await press("Next tool");
    await panelOf(104);
    await write("price a day", "77{Enter}");
    // Back at the first one, whose field knows nothing of it any more.
    await press("Previous tool");
    await panelOf(103);
    await act(async () => answers[0]?.reject(new Error("It is locked for the stocktaking.")));
    await act(async () => answers[1]?.reject(new TypeError("Failed to fetch")));
    const { notSavedElsewhere, notSaved, show, dismiss } = data.labels;
    const first = notSavedElsewhere(
      "Tool 103",
      "It is locked for the stocktaking.",
      "The good one",
    );
    const second = notSavedElsewhere("Tool 104", notSaved, "77.00");
    expect(await screen.findByText(first)).toBeTruthy();
    expect(screen.getByText(second)).toBeTruthy();
    await userEvent.click(screen.getAllByRole("button", { name: show })[1] as HTMLElement);
    await panelOf(104);
    // It is needed to write it once more.
    expect(screen.getByText(second)).toBeTruthy();
    await write("price a day", "77{Enter}");
    await waitFor(() => expect(screen.queryByText(second)).toBeNull());
    expect(own.all.get("T-104")?.rate).toBe(77);
    await press(dismiss);
    expect(screen.queryByText(first)).toBeNull();
  });

  it("tells people of a change that came with the answer to another field", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    await write("price a day", "12");
    // Somebody else changes the price, and then the state is saved here, which takes nothing from anybody.
    own.save.mockImplementationOnce(async (_id, change) => {
      own.all.set("T-103", whole(tool(103, { ...change, rate: 30, version: 7 })));
      return { record: own.all.get("T-103") as data.Tool, isSaved: true };
    });
    fireEvent.click(
      await screen.findByRole("button", { name: data.states.free.actions[0]?.label ?? "" }),
    );
    await waitFor(() => expect(screen.getAllByText("€30.00").length).toBeGreaterThan(0));
    await userEvent.type(screen.getByRole("textbox", { name: "price a day" }), "{Enter}");
    expect((await screen.findAllByText(data.labels.taken("30.00"))).length).toBeGreaterThan(0);
    expect(own.save).toHaveBeenCalledTimes(1);
    await userEvent.type(screen.getByRole("textbox", { name: "price a day" }), "{Enter}");
    await waitFor(() => expect(own.save).toHaveBeenLastCalledWith("T-103", { rate: 12 }, 7));
  });

  it("blames nobody else for a change of one’s own whose answer was lost", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    own.save.mockImplementationOnce(async (_id, change) => {
      own.all.set("T-103", whole(tool(103, { ...change, version: 2 })));
      throw new TypeError("Failed to fetch");
    });
    await write("name", "Mine{Enter}");
    expect((await screen.findAllByText(data.labels.notSaved)).length).toBeGreaterThan(0);
    await userEvent.type(screen.getByRole("textbox", { name: "name" }), "{Enter}");
    await waitFor(() => expect(screen.queryByRole("textbox", { name: "name" })).toBeNull());
    expect(own.save).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(data.labels.taken("Mine"))).toBeNull();
  });

  it("asks before a link or a closed tab takes away what isn’t saved", async () => {
    const own = server();
    const slow = later<{ record: data.Tool; isSaved: boolean }>();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    const closing = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    await press(/^Change price a day/);
    expect(closing()).toBe(false);
    await userEvent.type(await screen.findByRole("textbox", { name: "price a day" }), "cheap");
    expect(closing()).toBe(true);
    const away = document.createElement("a");
    away.href = "/elsewhere";
    away.textContent = "Elsewhere";
    document.body.append(away);
    await userEvent.click(away);
    const asked = await screen.findByRole("alertdialog", { name: data.labels.leave });
    await userEvent.click(within(asked).getByRole("button", { name: data.labels.stay }));
    away.remove();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(open()).toBe("T-103");
    // On its way it isn’t saved yet either.
    own.save.mockImplementationOnce(() => slow.promise);
    const box = screen.getByRole("textbox", { name: "price a day" });
    await userEvent.clear(box);
    await userEvent.type(box, "12{Enter}");
    expect(closing()).toBe(true);
    await act(async () =>
      slow.resolve({ record: tool(103, { rate: 12, version: 2 }), isSaved: true }),
    );
    expect(closing()).toBe(false);
  });

  it("asks before it leaves a field that is open, whichever way people go", async () => {
    const own = server();
    draw({ server: own });
    await choose(103);
    await panelOf(103);
    await write("price a day", "cheap");
    await press("Next tool");
    const asked = await screen.findByRole("alertdialog");
    await userEvent.click(within(asked).getByRole("button", { name: data.labels.stay }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(open()).toBe("T-103");
    // Back has left the address before anybody could be asked.
    act(() => window.history.back());
    await userEvent.click(await screen.findByRole("button", { name: data.labels.stay }));
    await waitFor(() => expect(open()).toBe("T-103"));
    expect(screen.getByText("HE-T-103")).toBeTruthy();
    await press("Next tool");
    await userEvent.click(await screen.findByRole("button", { name: data.labels.leaveAction }));
    await panelOf(104);
    expect(own.save).not.toHaveBeenCalled();
  });
});

describe("who may see and change what", () => {
  it("shows what is withheld nowhere, and drops it from the address", async () => {
    at("?rate=5..&sort=-rate&open=T-103");
    const own = server();
    draw({ server: own, withheld: ["rate", "serial"] });
    expect(await screen.findByText("Hebbel")).toBeTruthy();
    expect(screen.queryByText(data.labels.rate)).toBeNull();
    expect(screen.queryByText("HE-T-103")).toBeNull();
    expect(own.find.mock.calls.at(-1)?.[0]).toMatchObject({ sort: usual.sort, filters: [] });
  });

  it("can only be read without a way to save", async () => {
    const { find, open: load } = server();
    draw({ server: { find, open: load } });
    await choose(103);
    const panel = await panelOf(103);
    expect(within(panel).queryByRole("button", { name: /^Change (?!the width)/ })).toBeNull();
    for (const { label } of data.states.free.actions)
      expect(within(panel).queryByRole("button", { name: label })).toBeNull();
  });
});

it("says of the sample that it keeps nothing", async () => {
  draw({});
  await userEvent.click((await screen.findAllByRole("link"))[0] as HTMLElement);
  const [action] = await screen.findAllByRole(
    "button",
    {
      name: new RegExp(
        Object.values(data.states)
          .flatMap(({ actions }) => actions.map(({ label }) => `^${label}$`))
          .join("|"),
      ),
    },
    { timeout: 5_000 },
  );
  expect(screen.queryByText(sampleNote)).toBeNull();
  await userEvent.click(action as HTMLElement);
  expect(await screen.findByText(sampleNote, {}, { timeout: 5_000 })).toBeTruthy();
});

it("changes only the copy in the page while it is a sample", async () => {
  const first = await sampleServer.save?.("T-101", { note: "Mind the plug" }, 1);
  expect(first).toMatchObject({ record: { more: { note: "Mind the plug" } } });
  // The same field from an older version is refused, and another one isn’t.
  expect(await sampleServer.save?.("T-101", { note: "Other" }, 1)).toMatchObject({
    isSaved: false,
  });
  expect(await sampleServer.save?.("T-101", { rate: 30 }, 1)).toMatchObject({ isSaved: true });
});
