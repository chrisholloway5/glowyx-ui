"use client";

import {
  type DataColumn,
  DataTableViews,
  Input,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableView,
  useDataTable,
} from "glowyx-ui";

interface Person {
  id: string;
  name: string;
  team: string;
}

const people: Person[] = [
  { id: "p1", name: "Amara Osei", team: "Design" },
  { id: "p2", name: "Bruno Lima", team: "Support" },
  { id: "p3", name: "Chloé Martin", team: "Finance" },
  { id: "p4", name: "Dev Patel", team: "Platform" },
  { id: "p5", name: "Elif Kaya", team: "Design" },
  { id: "p6", name: "Finn Larsen", team: "Mobile" },
  { id: "p7", name: "Grace Kim", team: "Platform" },
  { id: "p8", name: "Hugo Weber", team: "Sales" },
  { id: "p9", name: "Isla Byrne", team: "Legal" },
];

const columns: DataColumn<Person>[] = [
  { id: "name", header: "Name" },
  { id: "team", header: "Team", filter: "choice" },
];

const teams = ["Design", "Finance", "Legal", "Mobile", "Platform", "Sales", "Support"];
// Fixed by the app: without handlers nobody can change them. Each clears the search as well.
const views: TableView[] = [
  { id: "all", name: "Everybody", count: people.length, state: { filters: [], search: "" } },
  ...teams.map((team) => ({
    id: team,
    name: team,
    count: people.filter((person) => person.team === team).length,
    state: { filters: [{ id: team, field: "team", operator: "is", value: [team] }], search: "" },
  })),
];

export default function DataTableViewsMenu() {
  const table = useDataTable({ rows: people, columns, getRowId: (person) => person.id });

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <DataTableViews display="menu" table={table} views={views} />
        <Input
          type="search"
          aria-label="Search people"
          placeholder="Search"
          className="min-w-40 flex-1"
          value={table.state.search}
          onChange={(event) => table.setSearch(event.target.value)}
        />
      </div>
      <Table>
        <TableCaption className="sr-only">People</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Team</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map(({ id, name, team }) => (
            <TableRow key={id}>
              <TableHead scope="row" className="font-normal text-foreground">
                {name}
              </TableHead>
              <TableCell>{team}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
