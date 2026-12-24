"use client";

import {
  Checkbox,
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useState } from "react";

const total = 1240;
/** The page that is on the screen. The other customers are on the server. */
const page = [
  { id: "C-2041", name: "Ana Silva", city: "Porto" },
  { id: "C-2040", name: "Ben Okafor", city: "Lagos" },
  { id: "C-2039", name: "Chloé Martin", city: "Lyon" },
  { id: "C-2038", name: "Dev Patel", city: "Leeds" },
];

export default function SelectionBarSelectAll() {
  const [selected, setSelected] = useState(["C-2040", "C-2039"]);
  /** All of them, not only those whose ids are known here. */
  const [everyone, setEveryone] = useState(false);
  const isSelected = (id: string) => everyone || selected.includes(id);

  function select(ids: string[]) {
    setSelected(ids);
    setEveryone(false);
  }

  return (
    <div className="min-h-72 w-full max-w-xl">
      <Table aria-label="Customers">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                aria-label="Select this page"
                checked={everyone || selected.length === page.length}
                indeterminate={!everyone && selected.length > 0 && selected.length < page.length}
                onCheckedChange={(checked) => select(checked ? page.map(({ id }) => id) : [])}
              />
            </TableHead>
            <TableHead>Name</TableHead>
            <TableHead>City</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {page.map(({ id, name, city }) => (
            <TableRow key={id} data-selected={isSelected(id)}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${name}`}
                  checked={isSelected(id)}
                  onCheckedChange={(checked) => {
                    const known = everyone ? page.map((customer) => customer.id) : selected;
                    select(checked ? [...known, id] : known.filter((other) => other !== id));
                  }}
                />
              </TableCell>
              <TableCell>{name}</TableCell>
              <TableCell>{city}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <SelectionBar
        count={everyone ? total : selected.length}
        total={total}
        onSelectAll={() => setEveryone(true)}
        onClear={() => select([])}
      >
        <SelectionBarCount />
        <SelectionBarActions>
          <SelectionBarAction onClick={() => select([])}>Send email</SelectionBarAction>
          <SelectionBarAction onClick={() => select([])}>Export</SelectionBarAction>
        </SelectionBarActions>
        <SelectionBarClear />
      </SelectionBar>
    </div>
  );
}
