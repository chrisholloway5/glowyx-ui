"use client";

import { Button, useCrossFilter } from "glowyx-ui";

interface Sale {
  id: number;
  city: string;
  region: string;
  channel: string;
}

const sales: Sale[] = [
  { id: 1, city: "Lisbon", region: "South", channel: "Shop" },
  { id: 2, city: "Lisbon", region: "South", channel: "Web" },
  { id: 3, city: "Porto", region: "North", channel: "Shop" },
  { id: 4, city: "Porto", region: "North", channel: "Web" },
  { id: 5, city: "Faro", region: "South", channel: "Shop" },
  { id: 6, city: "Braga", region: "North", channel: "Shop" },
  { id: 7, city: "Aveiro", region: "Centre", channel: "Web" },
];

const dimensions = {
  region: { value: (row: Sale) => row.region },
  channel: { value: (row: Sale) => row.channel },
};

/** The values a filter of this name picks, or none. */
function picked(filters: Record<string, unknown>, name: string): readonly (string | number)[] {
  const filter = filters[name];
  if (typeof filter !== "object" || filter === null || !("in" in filter)) return [];
  const list = filter.in;
  return Array.isArray(list) ? list : [];
}

function Chart(props: {
  title: string;
  name: string;
  rows: Sale[];
  value: (row: Sale) => string;
  chosen: readonly (string | number)[];
  onPick: (name: string, filter: { in: readonly (string | number)[] } | null) => void;
}) {
  const counts = new Map<string, number>();
  for (const row of props.rows) {
    const value = props.value(row);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const most = Math.max(1, ...Array.from(counts.values()));

  return (
    <div className="rounded-lg border border-border bg-card p-4 text-card-foreground">
      <h3 className="text-sm font-medium">{props.title}</h3>
      <ul className="mt-3 flex flex-col gap-2">
        {Array.from(counts.keys()).map((value) => {
          const count = counts.get(value) ?? 0;
          const on = props.chosen.includes(value);
          return (
            <li key={value}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => props.onPick(props.name, on ? null : { in: [value] })}
                className="flex w-full items-center gap-2 text-sm"
              >
                <span className="w-16 shrink-0 text-left">{value}</span>
                <span
                  aria-hidden="true"
                  className={`h-3 rounded-sm ${on ? "bg-primary" : "bg-muted"}`}
                  style={{ width: `${Math.round((count / most) * 100)}%` }}
                />
                <span className="text-muted-foreground">{count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function UseCrossFilterBasic() {
  const { rows, rowsFor, filters, setFilter, clear, count, total } = useCrossFilter(
    sales,
    dimensions,
  );

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="text-muted-foreground text-sm">
          {count} of {total} rows
        </p>
        <Button variant="outline" size="sm" onClick={clear} disabled={count === total}>
          Clear filters
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Chart
          title="Region"
          name="region"
          rows={rowsFor("region")}
          value={(row) => row.region}
          chosen={picked(filters, "region")}
          onPick={setFilter}
        />
        <Chart
          title="Channel"
          name="channel"
          rows={rowsFor("channel")}
          value={(row) => row.channel}
          chosen={picked(filters, "channel")}
          onPick={setFilter}
        />
      </div>

      <table className="w-full text-sm">
        <caption className="sr-only">Sales</caption>
        <thead>
          <tr>
            <th scope="col" className="text-left font-medium">
              City
            </th>
            <th scope="col" className="text-left font-medium">
              Region
            </th>
            <th scope="col" className="text-left font-medium">
              Channel
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={3} className="text-muted-foreground">
                No rows match.
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id}>
                <td>{row.city}</td>
                <td>{row.region}</td>
                <td>{row.channel}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
