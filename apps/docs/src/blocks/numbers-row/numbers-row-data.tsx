export interface Figure {
  /** What is counted, as people would say it after the number: "lockers, open day and night". */
  label: string;
  value: number;
  /** How to write it: `Intl.NumberFormat` options, such as a unit, a currency or `notation: "compact"`. */
  format?: Intl.NumberFormatOptions;
  /** Since when, or by whose count. */
  note?: string;
}

/** The language of the numbers: that of the page. */
export const locale = "en-US";

export const text = {
  title: "Eleven years of parcels, in four numbers",
};

/** Two to five. Round them down, and say in the note who counted. */
export const figures: readonly Figure[] = [
  { label: "lockers, open day and night", value: 1240, note: "In 86 towns" },
  {
    label: "of parcels there by ten the next morning",
    value: 98.2,
    format: { style: "unit", unit: "percent", minimumFractionDigits: 1 },
    note: "Our own count, 2026",
  },
  {
    label: "on foot to the nearest one, on average",
    value: 6,
    format: { style: "unit", unit: "minute" },
    note: "Asked of 4,100 people",
  },
  {
    label: "parcels since the first locker",
    value: 31_000_000,
    format: { notation: "compact" },
    note: "Since May 2015",
  },
];
