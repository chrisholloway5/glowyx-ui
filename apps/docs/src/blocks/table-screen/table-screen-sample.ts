import { facetCounts, filterRows, pageRows, searchRows, sortRows, type TableView } from "glowyx-ui";
import { columnsOf } from "./table-screen-columns";
import {
  currency,
  type Delivery,
  depots,
  type ListAnswer,
  type ListQuery,
  type ListServer,
  labels,
  locale,
  type Outcome,
  type State,
  states,
  type Target,
  views,
} from "./table-screen-data";

/*
 * Stands in for your server while the section has no `server`: a timber yard with ten thousand deliveries.
 * They live in the page, and are as before when it is loaded again. Delete this file once your server is
 * there. What it does with a query and with a change is what yours has to do.
 */
const COUNT = 10_480;
const customers = [
  "Ashdown Joinery",
  "Hollingbourne & Sons Joinery, Stairmaking and Restoration of Historic Buildings",
  "Vale Barn Conversions",
  "Pinnock Fencing",
  "Lindqvist Boats",
  "Quarry Lane School",
  "Okafor Carpentry",
  "Marsh & Fell Builders",
  "Tidewater Decking",
  "Petrov Sash Windows",
  "Greenacre Allotments",
  "The Playhouse Workshop",
  "Sorrel Farm",
  "Novak Kitchens",
  "Harbour Trust",
];
const places = [
  "Aldermere",
  "Brackwater",
  "Culverden",
  "Dunsey",
  "Eastlow",
  "Fennick",
  "Garrow",
  "Hexley",
  "Inverlea",
];
const drivers = [
  "Ada Kowalski",
  "Bram de Wit",
  "Chidi Eze",
  "Dora Lindgren",
  "Emil Novotny",
  "Farah Haddad",
];

/** The day the sample stands still on. */
const TODAY = Date.UTC(2026, 2, 18);
const DAY = 86_400_000;

function deliveryAt(index: number): Delivery {
  // Some are planned for the next two days, and on each day before those there were nineteen.
  const ahead = index < 3 ? 2 : index < 8 ? 1 : 0 - Math.floor((index - 8) / 19);
  const isOpen = ahead <= 0 && ahead > -8 && index % 11 === 3;
  const pick = <T>(list: readonly T[], step: number) =>
    list[(index * step + Math.floor(index / 7)) % list.length] as T;
  const state: State =
    ahead > 0
      ? "planned"
      : isOpen
        ? pick(["planned", "underway"], 1)
        : index % 41 === 20
          ? "failed"
          : ahead === 0
            ? pick(["planned", "loading", "underway", "delivered"], 1)
            : "delivered";
  return {
    id: `D-${30_481 - index}`,
    customer: pick(customers, 7),
    place: pick(places, 4),
    depot: pick(depots, 3),
    state,
    late: isOpen,
    day: new Date(TODAY + ahead * DAY).toISOString().slice(0, 10),
    driver: state === "planned" && index % 3 === 0 ? null : pick(drivers, 5),
    weight: state === "planned" && index % 4 === 1 ? null : 120 + ((index * 137) % 2900),
    worth: 90 + ((index * 389) % 5200),
    version: 1,
  };
}

const columns = columnsOf({ labels, states, depots, withheld: [], locale, currency });
let store: readonly Delivery[] | undefined;
const all = () => (store ??= Array.from({ length: COUNT }, (_, index) => deliveryAt(index)));

const matching = ({ search, filters }: Pick<ListQuery, "search" | "filters">) =>
  searchRows(filterRows(all(), columns, filters), columns, search, { locale });

function answerTo(query: ListQuery): ListAnswer {
  const found = matching(query);
  const { page, pageSize } = query;
  const isPast = pageSize !== "all" && (page - 1) * pageSize >= found.length;
  const count = ({ state }: TableView) => filterRows(all(), columns, state.filters ?? []).length;
  const counted = (id: string) =>
    Object.fromEntries(facetCounts(all(), columns, query, id, { locale }));
  return {
    rows: isPast ? [] : pageRows(sortRows(found, columns, query.sort, { locale }), query),
    count: found.length,
    views: Object.fromEntries(views.map((view) => [view.id, count(view)])),
    counts: { state: counted("state"), depot: counted("depot") },
  };
}

function wait(time: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, time);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

/** What the target has of the list now, with what can't be done and why. */
function sort(target: Target): { free: Delivery[]; failed: NonNullable<Outcome["failed"]> } {
  if ("query" in target) {
    const found = matching(target.query);
    if (found.length > target.count) {
      throw new Error("More of them match by now. Nothing was changed. Look at the list again.");
    }
    return { free: found, failed: [] };
  }
  const byId = new Map(all().map((row) => [row.id, row]));
  const free: Delivery[] = [];
  const failed: { id: string; reason: string }[] = [];
  for (const id of target.ids) {
    const row = byId.get(id);
    const seen = target.versions[id];
    if (!row) failed.push({ id, reason: "Somebody has deleted it." });
    else if (seen !== undefined && seen !== row.version)
      failed.push({ id, reason: "Somebody has changed it in the meantime." });
    else free.push(row);
  }
  return { free, failed };
}

export const sampleServer: ListServer = {
  async find(query, { signal }) {
    await wait(350, signal);
    return answerTo(query);
  },

  async change(target, change) {
    await wait(500);
    const { free, failed } = sort(target);
    const before = new Map(free.map((row, at) => [row.id, { row, at }]));
    const had = all();
    if (change.kind === "delete") {
      store = had.filter(({ id }) => !before.has(id));
    } else {
      store = had.map((row) =>
        before.has(row.id)
          ? {
              ...row,
              state: change.state,
              late: change.state !== "delivered" && row.late,
              version: row.version + 1,
            }
          : row,
      );
    }
    return {
      done: free.length,
      failed,
      async undo() {
        await wait(400);
        if (change.kind === "delete") {
          // Each in its old place among those that are still there.
          const now = new Map(all().map((row) => [row.id, row]));
          store = had.flatMap((row) => (before.has(row.id) ? [row] : (now.get(row.id) ?? [])));
          return { done: free.length };
        }
        const changedSince: { id: string; reason: string }[] = [];
        store = all().map((row) => {
          const old = before.get(row.id)?.row;
          if (!old) return row;
          if (row.version === old.version + 1) return { ...old, version: row.version + 1 };
          changedSince.push({ id: row.id, reason: "Somebody has changed it since." });
          return row;
        });
        return { done: free.length - changedSince.length, failed: changedSince };
      },
    };
  },

  async all(query, { ids, signal }) {
    await wait(700, signal);
    const chosen = ids && new Set(ids);
    const found = chosen ? all().filter(({ id }) => chosen.has(id)) : matching(query);
    return sortRows(found, columns, query.sort, { locale });
  },
};

/** The page that stands there while the address says nothing, as your server would send it along. */
export const sampleFirst = (query: ListQuery) => answerTo(query);
export const sampleNote = "This is a sample: nothing was sent. Pass server.";
