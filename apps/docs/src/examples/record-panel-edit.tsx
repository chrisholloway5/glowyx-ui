"use client";

import {
  Button,
  confirm,
  type DataColumn,
  DataTable,
  DialogHost,
  Input,
  Label,
  RecordPanel,
  RecordPanelBody,
  RecordPanelFooter,
  useDataTable,
  useRecordPanel,
} from "glowyx-ui";
import { useState } from "react";

interface Plot {
  id: string;
  name: string;
  tenant: string;
  phone: string;
}

const garden: Plot[] = [
  { id: "1", name: "Plot 1", tenant: "Yara Haddad", phone: "0151 5550123" },
  { id: "2", name: "Plot 2", tenant: "Tomas Berg", phone: "0151 5550188" },
  { id: "3", name: "Plot 3", tenant: "Mei Tan", phone: "0151 5550107" },
  { id: "4", name: "Plot 4", tenant: "Ada Okoye", phone: "0151 5550142" },
];

const columns: DataColumn<Plot>[] = [
  { id: "name", header: "Plot", rowHeader: true },
  { id: "tenant", header: "Tenant" },
];

export default function RecordPanelEdit() {
  const [plots, setPlots] = useState(garden);
  const [isDirty, setIsDirty] = useState(false);
  const table = useDataTable({ rows: plots, columns, getRowId: ({ id }) => id });
  const panel = useRecordPanel({
    table,
    canLeave: ({ reason }) =>
      !isDirty ||
      reason === "record-deleted" ||
      confirm({
        title: "Leave without saving?",
        description: "What you have changed on this plot will be lost.",
        action: "Leave",
        cancel: "Keep editing",
        variant: "destructive",
      }),
    onValueChange: () => setIsDirty(false),
  });

  return (
    <div className="flex w-full max-w-4xl">
      <DataTable table={table} label="Garden plots" features={[panel.feature]} className="pe-1" />
      <RecordPanel panel={panel} size="sm" besideFrom={40} title={({ name }) => name}>
        {(plot) => (
          <form
            className="contents"
            onChange={() => setIsDirty(true)}
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const tenant = String(form.get("tenant"));
              const phone = String(form.get("phone"));
              setPlots(plots.map((each) => (each === plot ? { ...plot, tenant, phone } : each)));
              setIsDirty(false);
            }}
          >
            <RecordPanelBody className="flex flex-col gap-4">
              <div className="grid gap-2">
                <Label htmlFor="plot-tenant">Tenant</Label>
                <Input id="plot-tenant" name="tenant" defaultValue={plot.tenant} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="plot-phone">Phone</Label>
                <Input id="plot-phone" name="phone" type="tel" defaultValue={plot.phone} />
              </div>
            </RecordPanelBody>
            <RecordPanelFooter>
              <Button
                variant="ghost"
                onClick={() => setPlots(plots.filter((each) => each !== plot))}
              >
                Delete
              </Button>
              <Button type="submit" disabled={!isDirty} focusableWhenDisabled>
                Save
              </Button>
            </RecordPanelFooter>
          </form>
        )}
      </RecordPanel>
      {/* In your app: once, near the root. */}
      <DialogHost />
    </div>
  );
}
