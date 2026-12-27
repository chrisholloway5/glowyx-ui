import type { ChartId, Found, Repair, Report, ReportServer, Week } from "./report-page-data";

/* Stands in for your server, so that the section can be tried. Delete this file once you pass `server`. */

type Rows = readonly (readonly [
  day: string,
  what: string,
  place: string,
  by: string,
  cost: number,
])[];
interface Quarter {
  /** The Monday of its first week. */
  monday: string;
  visits: { now: readonly number[]; before: readonly number[] };
  heat: { now: readonly number[]; before: readonly number[] };
}

const quarters: Readonly<Record<string, Quarter>> = {
  "2026-Q1": {
    monday: "2025-12-29",
    visits: {
      now: [2410, 3620, 3710, 3840, 3795, 3905, 0, 2980, 3860, 4015, 4120, 4085, 3990],
      before: [2290, 3410, 3480, 3525, 3560, 3610, 3240, 3580, 3490, 3555, 3620, 3600, 3485],
    },
    heat: {
      now: [41, 44, 45, 46, 47, 44, 12, 38, 37, 35, 33, 31, 29],
      before: [47, 50, 52, 53, 54, 52, 50, 48, 46, 44, 41, 39, 37],
    },
  },
  "2025-Q4": {
    monday: "2025-09-29",
    visits: {
      now: [3150, 3240, 2890, 3310, 3380, 3420, 3510, 3490, 3560, 3530, 3470, 3120, 1840],
      before: [3010, 3080, 2810, 3190, 3240, 3290, 3330, 3370, 3400, 3380, 3310, 2990, 1790],
    },
    heat: {
      now: [28, 29, 31, 33, 35, 37, 39, 41, 43, 45, 46, 47, 40],
      before: [29, 30, 32, 34, 37, 39, 42, 44, 46, 48, 50, 51, 44],
    },
  },
};

const winter: Rows = [
  ["2026-01-05", "Door of the changing room rehung", "Changing room 3", "Own staff", 0],
  ["2026-01-07", "Lamp over lane 4 changed", "Main pool", "Own staff", 85],
  ["2026-01-08", "Seal of circulation pump 2", "Pump room", "Norrby Pumps", 640],
  ["2026-01-12", "Four broken tiles by the ladder", "Main pool", "Falk Tiles", 480],
  ["2026-01-14", "Hair dryer without power", "Changing room 2", "Own staff", 0],
  ["2026-01-19", "Chlorine meter set anew", "Water treatment", "Aquatest", 320],
  ["2026-01-21", "Leaking shower valve", "Showers, ground floor", "Reede Plumbing", 215],
  ["2026-01-26", "Lock of the turnstile", "Entrance", "Holm Locks", 390],
  ["2026-01-29", "Wheel of the lane reel", "Main pool", "Own staff", 45],
  ["2026-02-02", "Fan of the air system is loud, bearing changed", "Roof", "Varde Air", 1180],
  ["2026-02-04", "Handrail of the steps fastened", "Children’s pool", "Own staff", 0],
  ["2026-02-09", "Old heat exchanger taken out", "Boiler room", "Norrby Heating", 3200],
  ["2026-02-10", "New heat exchanger put in", "Boiler room", "Norrby Heating", 23800],
  ["2026-02-11", "Main pool emptied in part, joints renewed", "Main pool", "Falk Tiles", 5400],
  ["2026-02-12", "Underwater lamps 3 and 7", "Main pool", "Ostrand Electric", 760],
  ["2026-02-13", "Water let in, tested and released", "Water treatment", "Aquatest", 540],
  ["2026-02-18", "Pressure of the new exchanger set", "Boiler room", "Norrby Heating", 0],
  ["2026-02-20", "Starting block 5 stands loose", "Main pool", "Own staff", 30],
  ["2026-02-24", "Sauna heater, one rod", "Sauna", "Ostrand Electric", 410],
  ["2026-02-27", "Drain of the footbath cleared", "Showers, ground floor", "Reede Plumbing", 160],
  ["2026-03-03", "Glass of the display case", "Entrance", "Holm Locks", 275],
  ["2026-03-06", "Dosing hose for acid", "Water treatment", "Aquatest", 190],
  ["2026-03-10", "Bench screwed down again", "Changing room 1", "Own staff", 0],
  ["2026-03-13", "Lift stops between the floors", "Staircase", "Varde Lifts", 1290],
  ["2026-03-17", "Tap that drips", "Café", "Reede Plumbing", 95],
  ["2026-03-20", "Slide: two joints sealed", "Children’s pool", "Falk Tiles", 620],
  ["2026-03-24", "Clock runs slow", "Main pool", "Own staff", 25],
  ["2026-03-27", "Emergency light tested, two batteries", "Staircase", "Ostrand Electric", 150],
];
const autumn: Rows = [
  ["2025-10-08", "Filter 1 filled with new sand", "Water treatment", "Aquatest", 4150],
  ["2025-10-22", "Leaking shower valve", "Showers, first floor", "Reede Plumbing", 180],
  ["2025-11-05", "Gutter over the entrance", "Roof", "Varde Air", 940],
  ["2025-11-19", "Old heat exchanger flushed", "Boiler room", "Norrby Heating", 1260],
  ["2025-12-03", "Lamps of the car park", "Outside", "Ostrand Electric", 520],
  ["2025-12-17", "Sauna door", "Sauna", "Own staff", 60],
];

const sum = (all: readonly number[]) => all.reduce((total, each) => total + each, 0);
const pair = ({ now, before }: Quarter[ChartId]) => ({ now: sum(now), before: sum(before) });
const repairs = (rows: Rows): Repair[] =>
  rows.map(([day, what, place, by, cost], at) => ({
    id: `R-${at + 1}`,
    day,
    what,
    place,
    by,
    cost,
  }));
const costOf = (rows: Rows) => sum(rows.map((row) => row[4]));

const reports: Readonly<Record<string, Report>> = {
  "2026-Q1": {
    from: "2025-12-29",
    to: "2026-03-29",
    version: 2,
    made: "2026-04-09",
    by: "Ida Holm",
    change: "the invoice for the joints in the main pool has come in.",
    visits: pair((quarters["2026-Q1"] as Quarter).visits),
    heat: pair((quarters["2026-Q1"] as Quarter).heat),
    income: [
      { id: "tickets", label: "Tickets", now: 148_900, before: 151_200 },
      { id: "cards", label: "Season cards", now: 62_400, before: 55_100 },
      { id: "courses", label: "Swimming courses", now: 38_250, before: 36_900 },
      { id: "cafe", label: "Rent of the café", now: 9_000, before: 9_000 },
    ],
    costs: [
      { id: "staff", label: "Staff", now: 171_300, before: 166_800 },
      { id: "energy", label: "Heat and power", now: 58_900, before: 71_400 },
      { id: "water", label: "Water and its treatment", now: 14_650, before: 15_200 },
      { id: "repairs", label: "Repairs", now: costOf(winter), before: 9_840 },
    ],
    repairs: repairs(winter),
    mark: { week: "2026-02-09", label: "Closed" },
    words: {
      summary: [
        "The hall was closed for one week in February, when the old heat exchanger was replaced. Without that week it would have been the best first quarter since the hall was built.",
        "The new exchanger is the reason for both of the large changes in this report: repairs cost four times as much as a year before, and the hall needs a fifth less heat since.",
      ],
      visits: [
        "From February 9 to 15 nobody could swim. The week after was still weak, as many school classes had already moved to other halls. By the first week of March all of them were back.",
        "All other weeks were busier than the same ones a year before. The new early hours from 6 a.m. account for most of it: about 260 people a week come before 8.",
      ],
      money: [
        "Tickets bring in less, season cards more. Most of those who come early buy a card.",
        "The new exchanger was paid from the running budget and not from a loan. Without it the hall would have ended the quarter with a gain.",
      ],
      heat: [
        "Until February the hall saved heat because the water was one degree cooler. Since then it is back at 27 degrees, and the saving comes from the exchanger alone.",
      ],
      repairs: [
        "Work that was planned for the summer was brought forward into the closed week: the joints, two lamps and the test of the water.",
      ],
      outlook: ["Nothing planned for the next quarter needs the hall to close."],
    },
    outlook: [
      {
        day: "2026-04-20",
        what: "Summer timetable goes to the schools and clubs",
        by: "Mira Falk",
      },
      {
        day: "2026-05-11",
        what: "Offers for solar panels on the roof are opened",
        by: "Tomas Reede",
      },
      {
        day: "2026-06-01",
        what: "Outdoor pool opens, if the nights are above 10 degrees",
        by: "Ida Holm",
      },
    ],
  },
  "2025-Q4": {
    from: "2025-09-29",
    to: "2025-12-28",
    version: 1,
    made: "2026-01-12",
    by: "Ida Holm",
    visits: pair((quarters["2025-Q4"] as Quarter).visits),
    heat: pair((quarters["2025-Q4"] as Quarter).heat),
    income: [
      { id: "tickets", label: "Tickets", now: 139_600, before: 136_300 },
      { id: "cards", label: "Season cards", now: 58_700, before: 51_900 },
      { id: "courses", label: "Swimming courses", now: 41_800, before: 40_250 },
      { id: "cafe", label: "Rent of the café", now: 9_000, before: 9_000 },
    ],
    costs: [
      { id: "staff", label: "Staff", now: 168_200, before: 164_100 },
      { id: "energy", label: "Heat and power", now: 60_300, before: 62_750 },
      { id: "water", label: "Water and its treatment", now: 15_050, before: 14_900 },
      { id: "repairs", label: "Repairs", now: costOf(autumn), before: 8_300 },
    ],
    repairs: repairs(autumn),
    words: {
      summary: [
        "A calm quarter: more people came in every single week, and the longer evenings in November paid for themselves.",
      ],
      visits: ["The two weeks around the autumn holidays were weaker, as in every year."],
      money: ["Season cards were sold with a tenth off in November."],
      heat: ["The old heat exchanger was flushed in November. It will not last another winter."],
    },
    outlook: [
      {
        day: "2026-02-09",
        what: "The hall closes for a week for the new heat exchanger",
        by: "Tomas Reede",
      },
    ],
  },
};

/** The Monday so many weeks later. */
const weekAt = (monday: string, weeks: number) =>
  new Date(Date.parse(`${monday}T00:00:00Z`) + weeks * 7 * 86_400_000).toISOString().slice(0, 10);

/** The weeks of one chart. */
export function sampleWeeks(period: string, chart: ChartId): Week[] {
  const quarter = quarters[period];
  if (!quarter) return [];
  const { now, before } = quarter[chart];
  return now.map((value, at) => ({
    week: weekAt(quarter.monday, at),
    now: value,
    before: before[at] ?? null,
  }));
}

/** What stands there first, as your server would send it along. */
export function sampleFound(period: string): Found {
  const report = reports[period];
  if (report) return { report };
  return period === "2026-Q2" ? { missing: "later", day: "2026-07-09" } : { missing: "unknown" };
}

/** The same with the rows of its charts, so that the whole report is in the page from the start. */
export function sampleFirst(period: string): Found {
  const found = sampleFound(period);
  if (!("report" in found)) return found;
  const weeks = { visits: sampleWeeks(period, "visits"), heat: sampleWeeks(period, "heat") };
  return { report: { ...found.report, weeks } };
}

function wait(time: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, time);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

export const sampleServer: ReportServer = {
  async open(period, { signal }) {
    await wait(300, signal);
    return sampleFound(period);
  },
  async weeks(period, chart, { signal }) {
    await wait(350, signal);
    return sampleWeeks(period, chart);
  },
};
export const sampleNote = "This is a sample with invented figures. Pass server.";
