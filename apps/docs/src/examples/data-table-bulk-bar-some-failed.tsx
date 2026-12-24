"use client";

import {
  Checkbox,
  type DataColumn,
  DataTableBulkBar,
  SelectionBarAction,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { UploadIcon } from "lucide-react";
import { useState } from "react";

interface Photo {
  id: string;
  name: string;
  megabytes: number;
  isOnline: boolean;
}

const names = ["Harbour", "Lighthouse", "Market", "Old bridge", "Ferry"];
const first: Photo[] = Array.from({ length: 20 }, (_, index) => ({
  id: String(index + 1),
  name: `${names[index % names.length]} ${Math.floor(index / names.length) + 1}`,
  megabytes: index % 7 === 2 ? 31 : 4 + (index % 5),
  isOnline: false,
}));
const columns: DataColumn<Photo>[] = [
  { id: "name", header: "Photo" },
  { id: "megabytes", header: "Size", align: "end" },
  { id: "isOnline", header: "State" },
];

export default function DataTableBulkBarSomeFailed() {
  const [photos, setPhotos] = useState(first);
  const table = useDataTable({
    rows: photos,
    columns,
    getRowId: (photo) => photo.id,
    selectionMode: "multiple",
    defaultState: { pageSize: 5, selected: first.map(({ id }) => id) },
  });

  /** Stands in for a server that takes no photo above 25 MB, and says which ones it refused. */
  async function publish(ids: readonly string[]) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    const failed = photos.filter((photo) => ids.includes(photo.id) && photo.megabytes > 25);
    const refused = failed.map(({ id }) => id);
    setPhotos((now) =>
      now.map((photo) =>
        ids.includes(photo.id) && !refused.includes(photo.id)
          ? { ...photo, isOnline: true }
          : photo,
      ),
    );
    return { failed: refused };
  }

  return (
    <div className="w-full max-w-2xl">
      <Table aria-label="Photos">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                aria-label="Select this page"
                checked={table.pageSelection === "all"}
                indeterminate={table.pageSelection === "some"}
                onCheckedChange={(checked) => table.togglePage(checked)}
              />
            </TableHead>
            <TableHead>Photo</TableHead>
            <TableHead numeric>Size</TableHead>
            <TableHead>State</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((photo) => (
            <TableRow key={photo.id} data-selected={table.isSelected(photo)}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${photo.name}`}
                  checked={table.isSelected(photo)}
                  onCheckedChange={(checked) => table.toggleRow(photo.id, checked)}
                />
              </TableCell>
              <TableCell>{photo.name}</TableCell>
              <TableCell numeric>{photo.megabytes} MB</TableCell>
              <TableCell>{photo.isOnline ? "Online" : "Draft"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataTableBulkBar table={table}>
        {({ ids }) => (
          <SelectionBarAction icon={<UploadIcon />} onClick={() => publish(ids)}>
            Publish
          </SelectionBarAction>
        )}
      </DataTableBulkBar>
    </div>
  );
}
