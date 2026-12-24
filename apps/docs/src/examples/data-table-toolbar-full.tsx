"use client";

import {
  Badge,
  Button,
  type DataColumn,
  DataTableActions,
  DataTableRefresh,
  DataTableSearch,
  DataTableToolbar,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { Columns3Icon, DownloadIcon, ListFilterIcon, PlusIcon } from "lucide-react";
import { useEffect, useState } from "react";

interface Booking {
  id: string;
  room: string;
  guest: string;
  nights: number;
  state: "Arriving" | "Staying" | "Left";
}

const bookings: Booking[] = [
  { id: "b1", room: "Birch", guest: "Ana Silva", nights: 2, state: "Staying" },
  { id: "b2", room: "Alder", guest: "Ben Okoro", nights: 5, state: "Arriving" },
  { id: "b3", room: "Willow", guest: "Mia Lund", nights: 1, state: "Left" },
  { id: "b4", room: "Hazel", guest: "Li Wei", nights: 3, state: "Staying" },
  { id: "b5", room: "Rowan", guest: "Tomás Rey", nights: 7, state: "Arriving" },
];

const columns: DataColumn<Booking>[] = [
  { id: "guest", header: "Guest" },
  { id: "room", header: "Room" },
  { id: "nights", header: "Nights", align: "end" },
  { id: "state", header: "State" },
];
const states = ["Arriving", "Staying", "Left"] as const;

const toggled = (list: string[], item: string) =>
  list.includes(item) ? list.filter((each) => each !== item) : [...list, item];

export default function DataTableToolbarFull() {
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  // In the browser, whose clock it is.
  useEffect(() => setLoadedAt(Date.now()), []);
  const [shownStates, setShownStates] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const table = useDataTable({
    rows: bookings.filter(({ state }) => !shownStates.length || shownStates.includes(state)),
    columns,
    getRowId: (booking) => booking.id,
  });
  const shown = columns.filter(({ id }) => !hidden.includes(id));

  return (
    <div className="flex w-full flex-col gap-3">
      <DataTableToolbar>
        <DataTableSearch table={table} label="Search bookings" shortcut="/" />
        <Menu>
          <MenuTrigger render={<Button variant="outline" />}>
            <ListFilterIcon aria-hidden="true" />
            State
            {shownStates.length > 0 && <Badge variant="secondary">{shownStates.length}</Badge>}
          </MenuTrigger>
          <MenuContent>
            {states.map((state) => (
              <MenuCheckboxItem
                key={state}
                checked={shownStates.includes(state)}
                onCheckedChange={() => setShownStates(toggled(shownStates, state))}
              >
                {state}
              </MenuCheckboxItem>
            ))}
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger render={<Button variant="outline" />}>
            <Columns3Icon aria-hidden="true" />
            Columns
          </MenuTrigger>
          <MenuContent>
            {columns.slice(1).map(({ id, header }) => (
              <MenuCheckboxItem
                key={id}
                checked={!hidden.includes(id)}
                onCheckedChange={() => setHidden(toggled(hidden, id))}
              >
                {header}
              </MenuCheckboxItem>
            ))}
          </MenuContent>
        </Menu>
        <DataTableActions>
          <DataTableRefresh
            updatedAt={loadedAt}
            onRefresh={async () => {
              await new Promise((resolve) => setTimeout(resolve, 900));
              setLoadedAt(Date.now());
            }}
          />
          <Button variant="outline" onClick={() => {}}>
            <DownloadIcon aria-hidden="true" />
            Export
          </Button>
          <Button onClick={() => {}}>
            <PlusIcon aria-hidden="true" />
            New booking
          </Button>
        </DataTableActions>
      </DataTableToolbar>
      <Table aria-label="Bookings">
        <TableHeader>
          <TableRow>
            {shown.map(({ id, header, align }) => (
              <TableHead key={id} numeric={align === "end"}>
                {header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((booking) => (
            <TableRow key={booking.id}>
              {shown.map(({ id, align }) => (
                <TableCell key={id} numeric={align === "end"}>
                  {booking[id as keyof Booking]}
                </TableCell>
              ))}
            </TableRow>
          ))}
          {table.pageRows.length === 0 && (
            <TableRow>
              <TableCell colSpan={shown.length} className="text-center text-muted-foreground">
                No bookings found
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
