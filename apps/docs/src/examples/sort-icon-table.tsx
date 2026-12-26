"use client";

import {
  Button,
  SortIcon,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useState } from "react";

const huts = [
  { name: "Larkstone", beds: 24, height: 1840 },
  { name: "Brackenfold", beds: 8, height: 2215 },
  { name: "Saddle Hut", beds: 40, height: 1390 },
  { name: "High Ferry", beds: 12, height: 960 },
];

type Column = "name" | "beds" | "height";

const compare = {
  name: (a: (typeof huts)[number], b: (typeof huts)[number]) => a.name.localeCompare(b.name, "en"),
  beds: (a: (typeof huts)[number], b: (typeof huts)[number]) => a.beds - b.beds,
  height: (a: (typeof huts)[number], b: (typeof huts)[number]) => a.height - b.height,
};

export default function SortIconTable() {
  const [sort, setSort] = useState<{ by: Column; down: boolean }>({ by: "name", down: false });
  const rows = [...huts].sort((a, b) => compare[sort.by](a, b) * (sort.down ? -1 : 1));

  const heading = (by: Column) =>
    ({
      sort: sort.by === by ? (sort.down ? "descending" : "ascending") : undefined,
    }) as const;
  const press = (by: Column) => () => setSort({ by, down: sort.by === by && !sort.down });

  return (
    <Table>
      <TableCaption>Huts on the ridge</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead {...heading("name")}>
            <Button variant="ghost" size="sm" className="-ms-3" onClick={press("name")}>
              Hut
              <SortIcon />
            </Button>
          </TableHead>
          {/* Before the word, so that the word ends where the numbers do. */}
          <TableHead numeric {...heading("beds")}>
            <Button variant="ghost" size="sm" className="-me-3" onClick={press("beds")}>
              <SortIcon />
              Beds
            </Button>
          </TableHead>
          <TableHead numeric {...heading("height")}>
            <Button variant="ghost" size="sm" className="-me-3" onClick={press("height")}>
              <SortIcon />
              Height
            </Button>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((hut) => (
          <TableRow key={hut.name}>
            <TableCell>{hut.name}</TableCell>
            <TableCell numeric>{hut.beds}</TableCell>
            <TableCell numeric>{hut.height} m</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
