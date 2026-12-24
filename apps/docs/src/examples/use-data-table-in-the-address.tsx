"use client";

import {
  addressField,
  type DataColumn,
  type DataTableState,
  Input,
  Label,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useAddressState,
  useDataTable,
} from "glowyx-ui";

interface Plant {
  id: string;
  name: string;
  height: number;
}

const plants: Plant[] = [
  { id: "p1", name: "Lavender", height: 60 },
  { id: "p2", name: "Foxglove", height: 150 },
  { id: "p3", name: "Thyme", height: 15 },
  { id: "p4", name: "Hollyhock", height: 220 },
];
const columns: DataColumn<Plant>[] = [
  { id: "name", header: "Plant", sortable: true },
  { id: "height", header: "Height in cm", sortable: true, align: "end" },
];

/** A sort as one word: "height", or "-height" for downwards. */
const fields = {
  search: addressField.text(),
  sort: addressField.custom<DataTableState["sort"]>([], {
    parse: (text) => [
      { column: text.replace("-", ""), direction: text[0] === "-" ? "descending" : "ascending" },
    ],
    format: ([first]) => (first?.direction === "descending" ? "-" : "") + (first?.column ?? ""),
  }),
};

export default function UseDataTableInTheAddress() {
  const [{ search, sort }, setAddress] = useAddressState(fields, { prefix: "plants-" });
  const table = useDataTable({
    rows: plants,
    columns,
    getRowId: (plant) => plant.id,
    state: { search, sort },
    onStateChange: (next) => setAddress({ search: next.search, sort: next.sort }),
  });

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="grid gap-2">
        <Label htmlFor="plant-search">Search plants</Label>
        <Input
          id="plant-search"
          type="search"
          value={search}
          onChange={(event) => table.setSearch(event.target.value)}
        />
      </div>
      <Table>
        <TableCaption className="sr-only">Plants</TableCaption>
        <TableHeader>
          <TableRow>
            {table.visibleColumns.map(({ id, header, align }) => (
              <TableHead
                key={id}
                numeric={align === "end"}
                sort={sort[0]?.column === id ? sort[0].direction : undefined}
              >
                <TableSortButton onClick={() => table.toggleSort(id)}>{header}</TableSortButton>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((plant) => (
            <TableRow key={plant.id}>
              <TableHead scope="row" className="font-normal text-foreground">
                {plant.name}
              </TableHead>
              <TableCell numeric>{plant.height}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
