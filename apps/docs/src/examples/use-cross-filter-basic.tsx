"use client";

import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useCrossFilter,
} from "glowyx-ui";

const sales = [
  { id: 1, city: "Lisbon", region: "South", channel: "Shop" },
  { id: 2, city: "Lisbon", region: "South", channel: "Web" },
  { id: 3, city: "Porto", region: "North", channel: "Shop" },
  { id: 4, city: "Braga", region: "North", channel: "Shop" },
  { id: 5, city: "Faro", region: "South", channel: "Web" },
  { id: 6, city: "Aveiro", region: "Centre", channel: "Web" },
];
type Sale = (typeof sales)[number];

const dimensions = {
  region: { value: (row: Sale) => row.region },
  channel: { value: (row: Sale) => row.channel },
};
const charts = [
  { name: "region", title: "Region", bars: ["North", "Centre", "South"] },
  { name: "channel", title: "Channel", bars: ["Shop", "Web"] },
] as const;

export default function UseCrossFilterBasic() {
  const { rows, rowsFor, filters, setFilter, clear, count, total } = useCrossFilter(
    sales,
    dimensions,
  );

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <p role="status" className="text-muted-foreground text-sm">
          {count} of {total} sales
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={Object.keys(filters).length === 0}
          focusableWhenDisabled
          onClick={clear}
        >
          Clear filters
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {charts.map(({ name, title, bars }) => {
          const filter = filters[name];
          const picked = filter && "in" in filter ? filter.in : [];
          return (
            <fieldset key={name} className="flex flex-col gap-1">
              <legend className="mb-1 font-medium text-sm">{title}</legend>
              {bars.map((bar) => {
                const many = rowsFor(name).filter((row) => row[name] === bar).length;
                const isPicked = picked.includes(bar);
                return (
                  <Button
                    key={bar}
                    variant="ghost"
                    size="sm"
                    aria-pressed={isPicked}
                    className="justify-start gap-2 aria-pressed:bg-accent"
                    onClick={() =>
                      setFilter(name, {
                        in: isPicked ? picked.filter((one) => one !== bar) : [...picked, bar],
                      })
                    }
                  >
                    <span className="w-14 text-start">{bar}</span>
                    <span
                      aria-hidden="true"
                      className="h-3 rounded-sm bg-primary"
                      style={{ width: `${many * 1.5}rem` }}
                    />
                    <span className="text-muted-foreground">{many}</span>
                  </Button>
                );
              })}
            </fieldset>
          );
        })}
      </div>
      <Table aria-label="Sales">
        <TableHeader>
          <TableRow>
            <TableHead>City</TableHead>
            <TableHead>Region</TableHead>
            <TableHead>Channel</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.city}</TableCell>
              <TableCell>{row.region}</TableCell>
              <TableCell>{row.channel}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
