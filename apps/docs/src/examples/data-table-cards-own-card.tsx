"use client";

import { type DataColumn, DataTableCards, NumberCell, useDataTable } from "glowyx-ui";

interface Lamp {
  id: string;
  name: string;
  maker: string;
  price: number;
  left: number;
  light: string;
}

const lamps: Lamp[] = [
  {
    id: "a",
    name: "Dune",
    maker: "Studio Halm",
    price: 148,
    left: 12,
    light: "from-amber-200 to-orange-400",
  },
  {
    id: "b",
    name: "Tide",
    maker: "Nordlys",
    price: 210,
    left: 3,
    light: "from-sky-200 to-indigo-400",
  },
  {
    id: "c",
    name: "Moss",
    maker: "Studio Halm",
    price: 96,
    left: 0,
    light: "from-lime-200 to-emerald-500",
  },
];

const columns: DataColumn<Lamp>[] = [
  { id: "name", header: "Lamp", rowHeader: true, sortable: true },
  { id: "maker", header: "Maker", sortable: true },
  {
    id: "price",
    header: "Price",
    sortable: true,
    sortLabels: { ascending: "Lowest first", descending: "Highest first" },
  },
];

export default function DataTableCardsOwnCardExample() {
  const table = useDataTable({
    rows: lamps,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
  });

  return (
    <DataTableCards table={table} label="Lamps" minCardWidth="12rem" rowHref={({ id }) => `#${id}`}>
      {({ maker, price, left, light }, { select, title }) => (
        <>
          <div
            aria-hidden="true"
            className={`aspect-4/3 forced-color-adjust-none bg-linear-to-br ${light}`}
          />
          <div className="absolute start-3 top-3 rounded-md bg-card px-1.5">{select}</div>
          <div className="grid gap-1 p-4 text-sm">
            {title}
            <p className="text-muted-foreground">{maker}</p>
            <p className="flex justify-between gap-2">
              <NumberCell value={price} format={{ style: "currency", currency: "EUR" }} />
              <span className="text-muted-foreground">
                {left > 0 ? `${left} left` : "Sold out"}
              </span>
            </p>
          </div>
        </>
      )}
    </DataTableCards>
  );
}
