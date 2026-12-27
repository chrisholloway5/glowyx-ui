"use client";

import { type DataColumn, DataTable, useDataTable, useVirtualTable } from "glowyx-ui";
import { useState } from "react";

interface Entry {
  id: string;
  who: string;
  what: string;
}

const people = ["Ines Moreau", "Tom Avery", "Priya Nair", "Jonas Lind"];
const deeds = ["changed the price of", "archived", "added a picture to", "renamed"];
const things = ["Oak shelf", "Wall bracket", "Beeswax", "Workbench", "Plane"];
const all = 230;

/** Stands in for your server, which sends 50 entries after the ones that are there. */
async function load(from: number): Promise<Entry[]> {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return Array.from({ length: Math.min(50, all - from) }, (_, i) => entry(from + i));
}
const entry = (i: number): Entry => ({
  id: String(all - i),
  who: people[(i * 7) % people.length] as string,
  what: `${deeds[(i * 3) % deeds.length]} ${things[(i * 11) % things.length]}`,
});

const columns: DataColumn<Entry>[] = [
  { id: "id", header: "No.", rowHeader: true, width: 72 },
  { id: "who", header: "Person" },
  { id: "what", header: "What happened" },
];
const first = Array.from({ length: 50 }, (_, i) => entry(i));

export default function VirtualTableEndless() {
  const [rows, setRows] = useState(first);
  const [loading, setLoading] = useState(false);
  const virtual = useVirtualTable<Entry>({
    hasMore: rows.length < all,
    loadingMore: loading,
    onEndReached: async () => {
      setLoading(true);
      const more = await load(rows.length);
      setRows([...rows, ...more]);
      setLoading(false);
    },
  });
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all" },
  });
  return (
    <DataTable
      table={table}
      label="What has happened"
      features={[virtual]}
      stickyHeader
      maxHeight="20rem"
      surface="card"
    />
  );
}
