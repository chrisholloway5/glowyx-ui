"use client";

import {
  Checkbox,
  type DataColumn,
  Label,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
  useStoredTable,
} from "glowyx-ui";

interface Plant {
  id: string;
  name: string;
  light: string;
  water: string;
}

const plants: Plant[] = [
  { id: "1", name: "Monstera", light: "Half shade", water: "Every week" },
  { id: "2", name: "Aloe", light: "Full sun", water: "Every month" },
  { id: "3", name: "Calathea", light: "Shade", water: "Twice a week" },
];

const columns: DataColumn<Plant>[] = [
  { id: "name", header: "Plant", hideable: false },
  { id: "light", header: "Light" },
  { id: "water", header: "Water" },
];

export default function DataTableViewsAsLeft() {
  const table = useDataTable({
    rows: plants,
    columns,
    getRowId: (plant) => plant.id,
    ...useStoredTable({ storageKey: "example-plants" }),
  });
  const { hidden } = table.state;
  const shows = (id: string) => !hidden.includes(id);

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <legend className="mb-2 text-muted-foreground text-sm">
          Hide a column and load the page again.
        </legend>
        {["light", "water"].map((id) => (
          <Label key={id} className="flex min-h-6 items-center gap-2">
            <Checkbox
              checked={shows(id)}
              onCheckedChange={(checked) =>
                table.setState({
                  hidden: checked ? hidden.filter((each) => each !== id) : [...hidden, id],
                })
              }
            />
            {id === "light" ? "Light" : "Water"}
          </Label>
        ))}
      </fieldset>
      <Table>
        <TableCaption className="sr-only">Plants</TableCaption>
        <TableHeader>
          <TableRow>
            {table.visibleColumns.map(({ id, header }) => (
              <TableHead key={id}>{header}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map(({ id, name, light, water }) => (
            <TableRow key={id}>
              <TableHead scope="row" className="font-normal text-foreground">
                {name}
              </TableHead>
              {shows("light") && <TableCell>{light}</TableCell>}
              {shows("water") && <TableCell>{water}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
