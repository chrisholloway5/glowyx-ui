import { DateFilter, DateFilterContent, type DateFilterValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/date-filter.ts";

const values: Record<string, DateFilterValue> = {
  is: { operator: "is", date: "2027-03-18" },
  before: { operator: "before", date: "2027-03-18" },
  between: { operator: "between", start: "2027-03-01", end: "2027-03-18" },
  last: { operator: "last", amount: 7, unit: "day" },
  empty: { operator: "empty" },
};

export default function DateFilterVariant({ state, size, operator }: CombinationOf<typeof item>) {
  const shared = { label: "Created", size, locale: "en-GB", now: "2027-03-22T12:00:00Z" } as const;
  const value = values[operator] ?? null;
  // What opens, without its popup.
  if (state === "open") {
    return <DateFilterContent {...shared} timeZone="UTC" defaultValue={value} className="w-72" />;
  }
  return (
    <DateFilter
      {...shared}
      defaultValue={state === "empty" ? null : value}
      disabled={state === "disabled"}
    />
  );
}
