"use client";

import {
  ActionsCell,
  BarCell,
  BooleanCell,
  CopyCell,
  type DataColumn,
  DataTable,
  DateCell,
  LinkCell,
  MenuItem,
  NumberCell,
  PersonCell,
  ProgressCell,
  StatusCell,
  type StatusProps,
  TagsCell,
  TextCell,
  TrendCell,
  useDataTable,
} from "glowyx-ui";

interface Project {
  id: string;
  client: string;
  place: string;
  site: string;
  state: "On time" | "Late" | "Done";
  topics: string[];
  done: number;
  budget: number;
  hours: number;
  weeks: (number | null)[];
  due: string;
  isSigned: boolean | null;
  note: string;
}

const projects: Project[] = [
  {
    id: "prj_7Qm2XbT9aLkR4c",
    client: "Harbour Baths",
    place: "Lisbon",
    site: "https://example.com/projects/harbour-baths",
    state: "On time",
    topics: ["Booking", "Tickets", "Payments", "Access"],
    done: 0.62,
    budget: 48000,
    hours: 312,
    weeks: [18, 22, 21, 27, 30, 29, 34],
    due: "2027-02-12",
    isSigned: true,
    note: "The opening moved by a week, so tickets go on sale before the booking of cabins does.",
  },
  {
    id: "prj_2Hd8WnP5vEyJ1s",
    client: "Miller Bikes",
    place: "Ghent",
    site: "https://example.com/projects/miller-bikes",
    state: "Late",
    topics: ["Repairs", "Stock"],
    done: 0.35,
    budget: 21500,
    hours: 268,
    weeks: [31, 28, 24, 25, 19, 17, 15],
    due: "2027-01-08",
    isSigned: true,
    note: "Waiting for the list of parts.",
  },
  {
    id: "prj_9Kc4ZsG6uFoM3x",
    client: "Northlight Radio",
    place: "Tromsø",
    site: "https://example.com/projects/northlight-radio",
    state: "Done",
    topics: ["Archive", "Search", "Audio"],
    done: 1,
    budget: 36200,
    hours: 401,
    weeks: [12, 12, null, 14, 13, 12, 12],
    due: "2026-11-30",
    isSigned: false,
    note: "Handed over. Two evenings of training are left.",
  },
];

const tones: Record<Project["state"], StatusProps["tone"]> = {
  "On time": "info",
  Late: "warning",
  Done: "success",
};
const mostHours = Math.max(...projects.map(({ hours }) => hours));

const columns: DataColumn<Project>[] = [
  {
    id: "client",
    header: "Client",
    rowHeader: true,
    minWidth: 180,
    cell: ({ client, place }) => <PersonCell name={client} detail={place} shape="square" />,
  },
  { id: "id", header: "Number", minWidth: 150, cell: ({ id }) => <CopyCell value={id} short /> },
  {
    id: "state",
    header: "State",
    cell: ({ state }) => <StatusCell tone={tones[state]}>{state}</StatusCell>,
  },
  {
    id: "budget",
    header: "Budget",
    align: "end",
    sortable: true,
    cell: ({ budget }) => (
      <NumberCell
        value={budget}
        format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      />
    ),
  },
  { id: "done", header: "Finished", cell: ({ done }) => <ProgressCell value={done} /> },
  {
    id: "hours",
    header: "Hours",
    sortable: true,
    cell: ({ hours }) => <BarCell value={hours} max={mostHours} />,
  },
  {
    id: "weeks",
    header: "Last weeks",
    value: ({ weeks }) => weeks.at(-1),
    cell: ({ weeks }) => <TrendCell values={weeks} />,
  },
  { id: "due", header: "Due", sortable: true, cell: ({ due }) => <DateCell value={due} /> },
  {
    id: "topics",
    header: "Topics",
    value: ({ topics }) => topics.join(", "),
    cell: ({ topics }) => <TagsCell tags={topics} label="Topics" />,
  },
  { id: "isSigned", header: "Signed", cell: ({ isSigned }) => <BooleanCell value={isSigned} /> },
  {
    id: "site",
    header: "Page",
    minWidth: 180,
    maxWidth: 200,
    cell: ({ site }) => <LinkCell href={site} />,
  },
  {
    id: "note",
    header: "Note",
    minWidth: 220,
    maxWidth: 260,
    cell: ({ note }) => (
      <TextCell lines={2} muted>
        {note}
      </TextCell>
    ),
  },
];

export default function DataTableCellsEveryKindExample() {
  const table = useDataTable({
    rows: projects,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pinned: { start: ["client"], end: [] } },
  });

  return (
    <DataTable
      table={table}
      label="Projects"
      rowActions={({ client }) => (
        <ActionsCell label={client}>
          <MenuItem>Open</MenuItem>
          <MenuItem>Send the plan</MenuItem>
          <MenuItem>Archive</MenuItem>
        </ActionsCell>
      )}
    />
  );
}
