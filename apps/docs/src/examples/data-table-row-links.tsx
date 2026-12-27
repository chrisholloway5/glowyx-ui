"use client";

import { type DataColumn, DataTable, Status, useDataTable } from "glowyx-ui";

interface Project {
  id: string;
  name: string;
  owner: string;
  state: "On track" | "At risk" | "Done";
  changed: string;
}

const projects: Project[] = [
  {
    id: "harbour",
    name: "Harbour crossing",
    owner: "Ines Moreau",
    state: "On track",
    changed: "2 hours ago",
  },
  {
    id: "archive",
    name: "Photo archive",
    owner: "Tom Avery",
    state: "At risk",
    changed: "Yesterday",
  },
  {
    id: "tickets",
    name: "Tickets at the door",
    owner: "Priya Nair",
    state: "On track",
    changed: "3 days ago",
  },
  {
    id: "summer",
    name: "Summer programme",
    owner: "Mei Tanaka",
    state: "Done",
    changed: "Last week",
  },
];
const tones = { "On track": "success", "At risk": "warning", Done: "default" } as const;

const columns: DataColumn<Project>[] = [
  { id: "name", header: "Project", rowHeader: true, sortable: true },
  { id: "owner", header: "Owner", sortable: true },
  {
    id: "state",
    header: "State",
    cell: ({ state }) => <Status tone={tones[state]}>{state}</Status>,
  },
  { id: "changed", header: "Last change" },
];

export default function DataTableRowLinks() {
  const table = useDataTable({ rows: projects, columns, getRowId: (project) => project.id });
  return (
    <DataTable
      table={table}
      caption="Projects"
      // With a router: renderLink={({ href }) => <Link href={href} />}
      rowHref={(project) => `#${project.id}`}
      rowTone={(project) => (project.state === "At risk" ? "warning" : undefined)}
      surface="card"
      size="lg"
    />
  );
}
