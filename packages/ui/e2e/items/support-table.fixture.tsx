import { Link, SupportTable, type SupportTableColumn, type SupportTableRow } from "glowyx-ui";

/** Fifty versions of five browsers, as on a page about the support of a feature. */
const browsers = ["Chrome", "Edge", "Firefox", "Safari", "Opera"];
const fifty: SupportTableColumn[] = browsers.flatMap((group, i) =>
  Array.from({ length: 10 }, (_, at) => ({
    id: `${group}-${at}`,
    label: String(140 - 7 * i - at),
    group,
    pinned: i === 1 && at === 0,
  })),
);
const names = ["Grid", "Nesting", "Masks", "Counters", "Scroll timelines with a long name"];
const states = ["yes", "no", "unknown"] as const;
const many: SupportTableRow[] = Array.from({ length: 30 }, (_, row) => ({
  id: `row-${row}`,
  label: row < names.length ? names[row] : `Feature ${row + 1}`,
  href: row === 0 ? "#grid" : undefined,
  cells: Object.fromEntries(
    fifty.map(({ id }, column) => [
      id,
      row === 1 && column % 10 === 9
        ? { state: "partly", since: "120", note: `Only in ${id}, with a word in front.` }
        : { state: states[(row + column) % 3] as "yes", since: column % 2 ? "101" : undefined },
    ]),
  ),
}));

const plans = [
  { id: "solo", label: "Solo" },
  { id: "team", label: "Team" },
];
const slow = "Once an hour.";
const few: SupportTableRow[] = [
  { id: "read", label: "Read", cells: { solo: "yes", team: "yes" } },
  {
    id: "sync",
    label: "Sync",
    cells: { solo: { state: "partly", note: slow }, team: { state: "yes", since: "2024" } },
  },
  { id: "log", label: "Log", cells: { solo: "no", team: { state: "partly", note: slow } } },
];

export function Fifty() {
  return (
    <main style={{ padding: 16 }}>
      <SupportTable label="Support" columns={fifty} rows={many} share={{ "Chrome-0": 40.5 }} />
    </main>
  );
}

export function Box() {
  return (
    <main style={{ padding: 16 }}>
      <SupportTable label="Support" columns={fifty} rows={many} maxHeight={400} />
    </main>
  );
}

export function Plans() {
  return (
    <main style={{ padding: 16, minHeight: 1600 }}>
      <SupportTable label="Plans" columns={plans} rows={few} />
      <Link href="#end">The end</Link>
    </main>
  );
}

export function Popover() {
  return (
    <main style={{ padding: 16 }}>
      <SupportTable label="Plans" columns={plans} rows={few} notes="popover" />
    </main>
  );
}
