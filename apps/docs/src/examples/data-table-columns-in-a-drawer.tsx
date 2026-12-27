"use client";

import {
  Button,
  ColumnList,
  type DataColumn,
  DataTable,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  useDataTable,
} from "glowyx-ui";
import { SlidersHorizontalIcon } from "lucide-react";

interface Booking {
  id: string;
  guest: string;
  room: string;
  nights: number;
  breakfast: boolean;
}

const bookings: Booking[] = [
  { id: "1", guest: "Ines Moreau", room: "Garden", nights: 3, breakfast: true },
  { id: "2", guest: "Tom Avery", room: "Attic", nights: 1, breakfast: false },
  { id: "3", guest: "Mei Tanaka", room: "Harbour", nights: 5, breakfast: true },
];

const columns: DataColumn<Booking>[] = [
  { id: "guest", header: "Guest", rowHeader: true, hideable: false },
  { id: "room", header: "Room" },
  { id: "nights", header: "Nights", align: "end" },
  { id: "breakfast", header: "Breakfast" },
];

export default function DataTableColumnsInADrawer() {
  const table = useDataTable({ rows: bookings, columns, getRowId: (booking) => booking.id });
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <Drawer>
        <DrawerTrigger render={<Button variant="outline" />}>
          <SlidersHorizontalIcon aria-hidden="true" />
          Settings of the table
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Columns</DrawerTitle>
          </DrawerHeader>
          <ColumnList table={table} size="lg" />
          <DrawerFooter>
            <DrawerClose render={<Button />}>Done</DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      <DataTable table={table} label="Bookings" />
    </div>
  );
}
