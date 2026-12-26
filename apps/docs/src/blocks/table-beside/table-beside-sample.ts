import { facetCounts, filterRows, pageRows, searchRows, sortRows } from "glowyx-ui";
import { columnsOf } from "./table-beside-columns";
import {
  currency,
  groups,
  type ListAnswer,
  type ListQuery,
  labels,
  locale,
  type State,
  states,
  type Tool,
  type ToolChange,
  type ToolMore,
  type ToolServer,
} from "./table-beside-data";

/*
 * Stands in for your server while the section has no `server`: a firm that hires out tools. What people change
 * lives in the page, and is as before when it is loaded again. Delete this file once your server is there.
 */
const kinds: readonly [name: string, group: string, rate: number, maker: string][] = [
  ["Mini digger, 1.5 t", "Digging", 145, "Karstad"],
  ["Rotary hammer, 8 kg", "Drilling", 24.5, "Ostrow"],
  ["Scissor lift, 8 m", "Lifting", 98, "Hebbel"],
  ["Generator, 6 kVA", "Power", 42, "Voltane"],
  ["Tile saw, 900 mm", "Sawing", 31, "Ostrow"],
  ["Trench rammer", "Digging", 38, "Karstad"],
  ["Core drill, 250 mm", "Drilling", 56, "Ostrow"],
  ["Chain hoist, 1 t", "Lifting", 12, "Hebbel"],
  [
    "Site light on a mast, with its own generator and a cable of fifty metres",
    "Power",
    64,
    "Voltane",
  ],
  ["Chainsaw, 50 cm", "Sawing", 27.5, "Ostrow"],
  ["Plate compactor, 90 kg", "Digging", 34, "Karstad"],
  ["Magnetic drill", "Drilling", 48, "Ostrow"],
  ["Pallet truck, 2.5 t", "Lifting", 15, "Hebbel"],
  ["Cable drum, 40 m", "Power", 6.5, "Voltane"],
  ["Wall saw, 1,200 mm", "Sawing", 118, "Ostrow"],
  ["Post hole borer", "Digging", 29, "Karstad"],
  ["Breaker, 16 kg", "Drilling", 36, "Ostrow"],
  ["Plasterboard lifter", "Lifting", 18, "Hebbel"],
  ["Frost heater, 22 kW", "Power", 33, "Voltane"],
  ["Mitre saw, 305 mm", "Sawing", 22, "Ostrow"],
  ["Mini digger, 2.7 t", "Digging", 189, "Karstad"],
];
const places = ["Hall 1", "Hall 2", "Yard", "Shop"];
const people = [
  "Vale Barn Conversions",
  "Ida Holm",
  "Pinnock Fencing",
  "Marsh & Fell Builders",
  "Oskar Lind",
];

const DAY = 86_400_000;
/** The day the sample stands still on. */
const TODAY = Date.UTC(2026, 2, 18);
const day = (from: number) => new Date(TODAY + from * DAY).toISOString().slice(0, 10);

function toolAt(index: number): Tool & { more: ToolMore } {
  const [name, group, rate, maker] = kinds[index % kinds.length] ?? ["", "", 0, ""];
  const number = 100 + index;
  const state: State = index % 9 === 4 ? "repair" : index % 3 === 1 ? "out" : "free";
  const hires = Array.from({ length: index % 13 === 6 ? 0 : 5 }, (_, at) => {
    const from = -9 * at - (index % 6) - (state === "out" ? 2 : 6);
    const who = people[(index + at) % people.length] ?? "";
    return { id: `H-${number}${at}`, who, from: day(from), to: day(from + 3 + (at % 3)) };
  });
  return {
    id: `T-${number}`,
    name,
    group,
    place: places[(index * 3) % places.length] ?? "",
    state,
    back: state === "out" ? day(1 + (index % 7)) : null,
    rate,
    version: 1,
    more: {
      maker,
      serial: `${maker.slice(0, 2).toUpperCase()}-${48_213 + index * 37}`,
      bought: day(-420 - index * 11),
      nextCheck: day(20 + ((index * 17) % 200)),
      note: index % 4 === 0 ? "The case has a cracked lid. Show people how it closes." : "",
      hires,
      papers:
        index % 7 === 5
          ? []
          : [
              {
                name: `${name.split(",")[0]} manual.pdf`,
                bytes: 2_410_000,
                href: "/files/manual.pdf",
              },
              {
                name: `Safety check ${number}.pdf`,
                bytes: 184_000,
                href: "/files/safety-check.pdf",
              },
            ],
    },
  };
}

const columns = columnsOf({ labels, states, groups, withheld: [], locale, currency });
let store: readonly (Tool & { more: ToolMore })[] = Array.from({ length: 64 }, (_, at) =>
  toolAt(at),
);

function answerTo(query: ListQuery): ListAnswer {
  const { search, filters, sort, page, pageSize } = query;
  const found = searchRows(filterRows(store, columns, filters), columns, search, { locale });
  const isPast = (page - 1) * Number(pageSize) >= found.length;
  const counted = (id: string) =>
    Object.fromEntries(facetCounts(store, columns, query, id, { locale }));
  return {
    rows: isPast ? [] : pageRows(sortRows(found, columns, sort, { locale }), query).map(short),
    count: found.length,
    counts: { state: counted("state"), group: counted("group") },
  };
}
/** The list goes without what only the panel shows. */
const short = (tool: Tool): Tool => ({ ...tool, more: undefined });

function wait(time: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, time);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

/** The version in which each field changed last. */
const changed = new Map<string, number>();

export const sampleServer: ToolServer = {
  async find(query, { signal }) {
    await wait(300, signal);
    return answerTo(query);
  },
  async open(id, { signal }) {
    await wait(250, signal);
    return store.find((tool) => tool.id === id) ?? null;
  },
  async save(id, change, version) {
    await wait(400);
    const now = store.find((tool) => tool.id === id);
    if (!now) throw new Error("Somebody has deleted this tool. Nothing was saved.");
    const fields = Object.keys(change) as (keyof ToolChange)[];
    // Another field may have been changed since: that takes nothing from anybody.
    const isTaken = fields.some((field) => (changed.get(`${id} ${field}`) ?? 0) > version);
    if (isTaken) return { record: now, isSaved: false };
    const { note = now.more.note, ...rest } = change;
    const next = { ...now, ...rest, version: now.version + 1, more: { ...now.more, note } };
    if (change.state) next.back = change.state === "out" ? day(3) : null;
    for (const field of fields) changed.set(`${id} ${field}`, next.version);
    store = store.map((tool) => (tool.id === id ? next : tool));
    return { record: next, isSaved: true };
  },
};

/** The page that stands there while the address says nothing, as your server would send it along. */
export const sampleFirst = (query: ListQuery) => answerTo(query);
export const sampleNote = "This is a sample: nothing was sent. Pass server.";
