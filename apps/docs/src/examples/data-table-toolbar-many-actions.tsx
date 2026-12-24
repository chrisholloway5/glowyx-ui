"use client";

import { Button, DataTableActions, DataTableSearch, DataTableToolbar } from "glowyx-ui";
import { ArchiveIcon, DownloadIcon, PrinterIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { useState } from "react";

export default function DataTableToolbarManyActions() {
  const [last, setLast] = useState("Nothing yet");
  return (
    <div className="flex w-full flex-col gap-3">
      <DataTableToolbar>
        <DataTableSearch label="Search invoices" collapsible />
        <DataTableActions>
          <Button variant="outline" onClick={() => setLast("Import")}>
            <UploadIcon aria-hidden="true" />
            Import
          </Button>
          <Button variant="outline" onClick={() => setLast("Export")}>
            <DownloadIcon aria-hidden="true" />
            Export
          </Button>
          <Button variant="outline" onClick={() => setLast("Print")}>
            <PrinterIcon aria-hidden="true" />
            Print
          </Button>
          <Button variant="outline" onClick={() => setLast("Archive")}>
            <ArchiveIcon aria-hidden="true" />
            Archive
          </Button>
          <Button variant="destructive" disabled>
            <Trash2Icon aria-hidden="true" />
            Delete
          </Button>
          <Button onClick={() => setLast("New invoice")}>New invoice</Button>
        </DataTableActions>
      </DataTableToolbar>
      <p role="status" className="text-muted-foreground text-sm">
        Last pressed: {last}
      </p>
    </div>
  );
}
