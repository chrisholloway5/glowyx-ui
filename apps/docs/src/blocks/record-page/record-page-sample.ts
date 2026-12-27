import type {
  Facts,
  Found,
  Happening,
  Machine,
  Month,
  Paper,
  RecordServer,
  Service,
  State,
} from "./record-page-data";

/*
 * Stands in for your server while the section has no `server`: a compressor of a cold store. What people change
 * lives in the page, and is as before when it is loaded again. Delete this file once your server is there.
 */
export const sampleId = "C-14";

const service = (
  id: number,
  day: string,
  hours: number,
  cost: number,
  what: string,
  by: string,
) => ({
  id: `S-${id}`,
  day,
  hours,
  cost,
  what,
  by,
});
const services: readonly Service[] = [
  service(931, "2025-11-18", 46_310, 2_140, "Oil, filters and shaft seal", "Norrby Cooling"),
  service(874, "2025-06-12", 43_905, 6_820, "Bearings of the main rotor renewed", "Norrby Cooling"),
  service(802, "2024-12-03", 41_020, 1_460, "Oil and filters", "Norrby Cooling"),
  service(741, "2024-04-22", 37_180, 1_390, "Oil and filters", "Norrby Cooling"),
  service(655, "2023-08-30", 32_960, 2_050, "Oil, filters and safety valve", "Norrby Cooling"),
  service(570, "2022-11-09", 28_400, 1_310, "Oil and filters", "Norrby Cooling"),
  service(488, "2021-10-14", 21_750, 3_980, "Slide valve set and sealed anew", "Varde"),
  service(371, "2020-06-25", 14_120, 1_180, "Oil and filters", "Varde"),
  service(260, "2019-01-16", 6_040, 1_120, "First service after running in", "Varde"),
];
const papers: readonly Paper[] = [
  { id: "P-1", name: "Manual VS-250.pdf", bytes: 8_430_000, until: null },
  { id: "P-2", name: "Pressure test 2025.pdf", bytes: 412_000, until: "2027-06-12" },
  { id: "P-3", name: "Leak test 2025.pdf", bytes: 208_000, until: "2026-02-28" },
  { id: "P-4", name: "Service contract NC-2291.pdf", bytes: 655_000, until: "2027-12-31" },
  { id: "P-5", name: "Report on the main rotor.pdf", bytes: 1_920_000, until: null },
].map((paper) => ({ ...paper, href: `/files/${paper.id.toLowerCase()}.pdf` }));

const run = [
  512, 498, 561, 602, 655, 671, 590, 548, 503, 476, 455, 462, 520, 539, 588, 164, 402, 668, 604,
  551, 497, 470, 458, 449,
];
const months: readonly Month[] = run.map((hours, at) => ({
  month: new Date(Date.UTC(2024, 2 + at, 1)).toISOString().slice(0, 7),
  hours,
}));

let happenings: readonly Happening[] = [
  {
    id: "E-41",
    who: "Mira Falk",
    at: "2026-03-11T09:20:00Z",
    did: "reported a fault: oil pressure drops at a cold start",
  },
  {
    id: "E-40",
    who: "Tomas Reede",
    at: "2026-03-02T14:05:00Z",
    did: "changed the contract",
    changes: [
      { fact: "until", from: "2025-12-31", to: "2027-12-31" },
      { fact: "cost", from: "10800", to: "11400" },
    ],
  },
  {
    id: "E-39",
    who: null,
    at: "2026-02-28T23:00:00Z",
    did: "reminds of the leak test, which ran out",
  },
  {
    id: "E-38",
    who: "Norrby Cooling",
    at: "2025-11-18T15:40:00Z",
    did: "entered the service S-931",
  },
  {
    id: "E-37",
    who: "Tomas Reede",
    at: "2025-07-07T07:15:00Z",
    did: "put it back into service",
  },
  {
    id: "E-36",
    who: "Norrby Cooling",
    at: "2025-06-12T16:30:00Z",
    did: "entered the service S-874",
  },
  {
    id: "E-35",
    who: "Mira Falk",
    at: "2025-06-05T05:50:00Z",
    did: "took it out of service: the main rotor is loud",
  },
  {
    id: "E-34",
    who: "Ida Holm",
    at: "2025-01-20T10:00:00Z",
    did: "changed who looks after it",
    changes: [{ fact: "keeper", from: "Ida Holm", to: "Tomas Reede" }],
  },
  {
    id: "E-33",
    who: "Norrby Cooling",
    at: "2024-12-03T13:10:00Z",
    did: "entered the service S-802",
  },
];

let machine: Machine | null = {
  id: sampleId,
  state: "running",
  facts: {
    name: "Compressor 14",
    place: "Engine room 2",
    duty: "Deep-freeze halls 3 and 4",
    keeper: "Tomas Reede",
    maker: "Varde",
    model: "VS-250",
    serial: "V7-250-1893",
    built: "2018-05-02",
    power: 250,
    refrigerant: "Ammonia, R717",
    partner: "Norrby Cooling",
    contract: "NC-2291",
    until: "2027-12-31",
    cost: 11_400,
    phone: "+1 555 0142",
  },
  faults: [
    { id: "F-2", day: "2026-03-11", what: "Oil pressure drops at a cold start", solved: null },
    { id: "F-1", day: "2025-06-05", what: "The main rotor is loud", solved: "2025-06-12" },
  ],
  service: { hours: 48_190, last: 46_310, next: 50_310, day: "2026-06-15" },
  counts: { services: services.length, papers: papers.length },
  version: 7,
};
/** The version in which each fact changed last. */
const changed = new Map<string, number>();

function wait(time: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, time);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}
const PAGE = 6;
const NOW = "2026-03-18T10:00:00Z";
function happened(did: string, changes?: Happening["changes"]) {
  const id = `E-${42 + happenings.length}`;
  happenings = [{ id, who: "Ida Holm", at: NOW, did, ...(changes && { changes }) }, ...happenings];
}
const moves: Record<State, string> = {
  running: "put it back into service",
  out: "took it out of service",
  archived: "put it into the archive",
};

/** What stands there first, as your server would send it along. */
export const sampleFound = (): Found =>
  machine ? { record: machine } : { missing: "deleted", by: "Ida Holm", day: NOW.slice(0, 10) };

export const sampleServer: RecordServer = {
  async open(id, { signal }) {
    await wait(300, signal);
    return id === sampleId ? sampleFound() : { missing: "unknown" };
  },
  async hours(_id, { signal }) {
    await wait(350, signal);
    return months;
  },
  async services(_id, { signal }) {
    await wait(300, signal);
    return services;
  },
  async papers(_id, { signal }) {
    await wait(300, signal);
    return papers;
  },
  async history(_id, { signal, after }) {
    await wait(300, signal);
    const from = happenings.findIndex(({ id }) => id === after) + 1;
    return {
      entries: happenings.slice(from, from + PAGE),
      hasMore: from + PAGE < happenings.length,
    };
  },
  async save(_id, change, version) {
    await wait(450);
    if (!machine) throw new Error("Somebody has deleted this machine. Nothing was saved.");
    if (machine.state === "archived") throw new Error("It is in the archive. Nothing was saved.");
    const ids = Object.keys(change) as (keyof Facts)[];
    if (ids.some((id) => (changed.get(id) ?? 0) > version))
      return { record: machine, isSaved: false };
    const before = machine.facts;
    machine = {
      ...machine,
      facts: { ...before, ...change },
      version: machine.version + 1,
    };
    for (const id of ids) changed.set(id, machine.version);
    happened(
      "changed its facts",
      ids.map((fact) => ({
        fact,
        from: String(before[fact] ?? ""),
        to: String(change[fact] ?? ""),
      })),
    );
    return { record: machine, isSaved: true };
  },
  async move(_id, to) {
    await wait(400);
    if (!machine) throw new Error("Somebody has deleted this machine.");
    happened(machine.state === "archived" ? "brought it back from the archive" : moves[to]);
    const since = to === "running" ? undefined : { day: NOW.slice(0, 10) };
    machine = { ...machine, since, state: to, version: machine.version + 1 };
    return machine;
  },
  async remove() {
    await wait(400);
    machine = null;
  },
};
export const sampleNote = "This is a sample: nothing was sent. Pass server.";
