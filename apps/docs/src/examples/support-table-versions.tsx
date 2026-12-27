import { SupportTable, type SupportTableColumn, type SupportTableRow } from "glowyx-ui";

/** Twenty-four versions: 1.0 to 1.11 and 2.0 to 2.11. The newest first. */
const versions: SupportTableColumn[] = [2, 1].flatMap((major) =>
  Array.from({ length: 12 }, (_, i) => ({
    id: `${major}.${11 - i}`,
    label: `${major}.${11 - i}`,
    group: `Version ${major}`,
    pinned: major === 2 && i === 0,
  })),
);

/** Every version from this one on has it. */
const from = (first: string) =>
  Object.fromEntries(
    versions.map(({ id }) => {
      const isThere = id.localeCompare(first, "en", { numeric: true }) >= 0;
      return [id, isThere ? ("yes" as const) : ("no" as const)];
    }),
  );

const features: SupportTableRow[] = [
  { id: "import", label: "Import of tables", cells: from("1.0") },
  { id: "search", label: "Search in files", cells: from("1.4") },
  {
    id: "offline",
    label: "Work offline",
    cells: {
      ...from("2.1"),
      "2.0": { state: "partly", note: "Reading only. What you change is lost." },
    },
  },
  { id: "keys", label: "Keys of your own", cells: { ...from("2.6"), "1.0": "unknown" } },
];

export default function SupportTableVersions() {
  return (
    <SupportTable
      label="What each version can do"
      columns={versions}
      rows={features}
      density="compact"
    />
  );
}
