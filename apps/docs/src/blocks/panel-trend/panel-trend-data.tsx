/** A figure for each day, week or month. `null` where nobody knows it, as for days still to come. */
export type Figures = readonly (number | null)[];

export interface TrendPart {
  id: string;
  name: string;
  values: Figures;
  /** What it came to in the time before, all of it. Over the same days, or a running month always falls. */
  before?: number | null | undefined;
}

/** One way to take the total apart. */
export interface TrendSplit {
  id: string;
  /** Follows "Split by" in the list: "District". */
  name: string;
  parts: readonly TrendPart[];
}

export interface Trend {
  /** The first day of the first figure. */
  start: string;
  /** How far the figures are apart. Days can be shown by week and by month as well. Default `"day"`. */
  every?: "day" | "week" | "month";
  /** The whole. What no part of a split accounts for is shown as a part of its own. */
  values: Figures;
  /** The same for the time it is compared with. */
  before?: Figures;
  splits?: readonly TrendSplit[];
}

/** The language of the numbers and dates: that of the page. */
export const locale = "en-US";

/** On which day a week begins, 0 for Sunday. `undefined` takes what is usual in that language's country. */
export const weekStart: number | undefined = 1;

export const text = {
  title: "Water delivered",
  period: "30 March to 21 June",
  /** The names of the two lines. */
  current: "This year",
  previous: "Last year",
  /** Follows the change: "Up 6.2% from the same weeks last year". */
  comparison: "from the same weeks last year",
};

/** The page with more about it. `null` for none. */
export const link: { label: string; href: string } | null = {
  label: "All meter readings",
  href: "#meter-readings",
};

/** How a figure is written: `Intl.NumberFormat` options. */
export const format: Intl.NumberFormatOptions = {
  style: "unit",
  unit: "liter",
  notation: "compact",
  maximumFractionDigits: 1,
};

/*
 * Twelve weeks of an invented water works, with a dry spell in the ninth and tenth. Yours are the answers of
 * your server: one sum for each day, and for each split the same once more by its parts.
 */
const wave = [0.96, 1, 1.03, 1.01, 1.04, 0.99, 0.95, 1.02, 0.98, 1.05, 1, 0.97, 1.02];
const atHome = [0.97, 0.96, 0.98, 0.97, 1, 1.08, 1.06];
const atWork = [1.08, 1.1, 1.1, 1.09, 1.04, 0.8, 0.74];
const days = (level: number, dry: number, week: readonly number[], shift: number) =>
  Array.from({ length: 84 }, (_, day) => {
    const heat = day >= 56 && day < 70 ? dry : day >= 49 && day < 74 ? 1 + (dry - 1) / 3 : 1;
    const usual = level * (week[day % 7] ?? 1) * (wave[(day + shift) % wave.length] ?? 1);
    return Math.round((usual * heat * (1 + day / 900)) / 1000) * 1000;
  });
const add = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);

/** Last year was wetter, and Docklands had more to do. */
const district = (
  id: string,
  name: string,
  level: number,
  dry: number,
  week: readonly number[],
  shift: number,
  lastYear = 0.97,
) => ({
  id,
  name,
  values: days(level, dry, week, shift),
  lastYear: days(level * lastYear, 0.94, week, shift + 4),
});
const districts = [
  district("hill", "Hillside", 1_310_000, 1.62, atHome, 0),
  district("old", "Old Town", 1_180_000, 1.12, atHome, 3),
  district("mill", "Millbrook", 870_000, 1.34, atHome, 5),
  district("dock", "Docklands", 820_000, 1.02, atWork, 2, 1.06),
  district("north", "Northgate", 540_000, 1.21, atHome, 7),
  district("station", "Station", 310_000, 1.08, atWork, 4),
  district("meadow", "Low Meadow", 190_000, 1.7, atHome, 9),
  district("fern", "Fern Hill", 120_000, 1.5, atHome, 1),
];
const everywhere = (of: "values" | "lastYear") =>
  days(0, 0, atHome, 0).map((_, day) => add(districts.map((one) => one[of][day] ?? 0)));
const delivered = everywhere("values");
const deliveredBefore = everywhere("lastYear");
const farms = delivered.map((sum, day) => Math.round(sum * (day >= 56 && day < 70 ? 0.17 : 0.09)));
const trade = delivered.map((sum, day) => Math.round(sum * (day % 7 < 5 ? 0.27 : 0.18)));

export const trend: Trend = {
  start: "2026-03-30",
  values: delivered,
  before: deliveredBefore,
  splits: [
    {
      id: "district",
      name: "District",
      parts: districts.map(({ lastYear, ...part }) => ({ ...part, before: add(lastYear) })),
    },
    {
      id: "customer",
      name: "Kind of customer",
      parts: [
        {
          id: "homes",
          name: "Households",
          values: delivered.map((sum, day) => sum - (farms[day] ?? 0) - (trade[day] ?? 0)),
          before: Math.round(add(deliveredBefore) * 0.67),
        },
        {
          id: "trade",
          name: "Shops and works",
          values: trade,
          before: Math.round(add(deliveredBefore) * 0.245),
        },
        {
          id: "farms",
          name: "Farms",
          values: farms,
          before: Math.round(add(deliveredBefore) * 0.085),
        },
      ],
    },
  ],
};

/** The words of its controls and states. The functions put a name or a number into a sentence. */
export const labels = {
  splitBy: "Split by",
  unsplit: "No split",
  step: "Step",
  steps: { day: "By day", week: "By week", month: "By month" },
  /** The head of the first column, and what a screen reader calls a place on the axis. */
  stepNames: { day: "Day", week: "Week from", month: "Month" },
  /** A step in a sentence. */
  stepIn: {
    day: (name: string) => name,
    week: (name: string) => `the week from ${name}`,
    month: (name: string) => name,
  },
  show: "Show the parts as",
  amounts: "Amounts",
  shares: "Shares",
  /** The columns beside the names of the parts. */
  parts: "Part",
  amount: "Amount",
  share: "Share",
  change: "Change",
  points: (amount: string) => `${amount} pts`,
  /** The parts that are too small for a colour of their own, together. */
  other: "Other",
  inOther: (count: number) => `What is in Other (${count})`,
  /** What belongs to no part. */
  rest: "Not assigned",
  total: "Total",
  /** Marks a week or a month that the period cuts off, and says below what the mark means. */
  cut: (name: string) => `${name}*`,
  cutNote: { day: "", week: "* Not a whole week", month: "* Not a whole month" },
  /** The largest change, in a sentence. Nothing is said of a small one. */
  partMoved: (part: string, amount: string, share: string, isMore: boolean) =>
    `The largest change is in ${part}: ${amount} ${isMore ? "more" : "less"} (${share}).`,
  stepMoved: (step: string, amount: string, share: string, isMore: boolean) =>
    `Furthest from the time before: ${step}, with ${amount} ${isMore ? "more" : "less"} (${share}).`,
  up: "Up",
  down: "Down",
  noChange: "No change",
  noEarlier: "Nothing to compare with",
  noValue: "No figure",
  empty: "Nothing was counted in this time",
  failed: "The figures could not be loaded",
  /** The words of the panel around the chart. */
  panel: {
    chart: "Chart",
    table: "Table",
    view: "View",
    retry: "Try again",
    loading: "Loading",
    updated: "Updated",
  },
  /** Read to a screen reader in place of the drawing. Keep what stands in braces. */
  figure: {
    change:
      "{series}: from {first} to {last}, highest {highest} at {highestAt}, lowest {lowest} at {lowestAt}.",
    same: "{series}: {value} throughout.",
    one: "{series}: {value} at {label}.",
    none: "{series}: no figures.",
    missing: "{count} of {total} figures are missing.",
    more: "{count} more parts.",
    allHidden: "Every part is switched off",
  },
};
