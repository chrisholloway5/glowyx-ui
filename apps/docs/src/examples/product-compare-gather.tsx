"use client";

import {
  Checkbox,
  Dialog,
  DialogContent,
  DialogTitle,
  Label,
  ProductCompare,
  SelectionBar,
  SelectionBarAction,
  SelectionBarActions,
  SelectionBarClear,
  SelectionBarCount,
} from "glowyx-ui";
import { ColumnsIcon } from "lucide-react";
import { useState } from "react";

const bikes = [
  { id: "harbour", name: "Harbour", kind: "City", gears: 7, weight: 15.2, rack: true },
  { id: "ridge", name: "Ridge", kind: "Gravel", gears: 12, weight: 9.8, rack: false },
  { id: "courier", name: "Courier", kind: "City", gears: 1, weight: 11.4, rack: true },
  { id: "meadow", name: "Meadow", kind: "Touring", gears: 27, weight: 13.6, rack: true },
];

const most = 3;
const of = <Key extends keyof (typeof bikes)[number]>(key: Key) =>
  Object.fromEntries(bikes.map((bike) => [bike.id, bike[key]]));

const groups = [
  {
    rows: [
      { label: "Kind", values: of("kind") },
      { label: "Gears", values: of("gears") },
      {
        label: "Weight",
        better: "low" as const,
        format: { style: "unit", unit: "kilogram" } as const,
        values: of("weight"),
      },
      { label: "Rack", values: of("rack") },
    ],
  },
];

export default function ProductCompareGather() {
  const [chosen, setChosen] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-64 w-full max-w-md">
      <ul aria-label="Bicycles" className="flex flex-col">
        {bikes.map(({ id, name, kind }) => (
          <li key={id} className="border-border border-b last:border-b-0">
            <Label className="flex items-center gap-3 px-2 py-3 font-normal">
              <Checkbox
                checked={chosen.includes(id)}
                disabled={chosen.length === most && !chosen.includes(id)}
                onCheckedChange={(checked) =>
                  setChosen(checked ? [...chosen, id] : chosen.filter((one) => one !== id))
                }
              />
              <span className="flex-1">{name}</span>
              <span className="text-muted-foreground">{kind}</span>
            </Label>
          </li>
        ))}
      </ul>
      <SelectionBar
        count={chosen.length}
        label="Bicycles to compare"
        labels={{ count: (count) => `${count} of ${most} to compare` }}
        onClear={() => setChosen([])}
      >
        <SelectionBarCount />
        <SelectionBarActions>
          <SelectionBarAction
            icon={<ColumnsIcon />}
            disabled={chosen.length < 2}
            onClick={() => setOpen(true)}
          >
            Compare
          </SelectionBarAction>
        </SelectionBarActions>
        <SelectionBarClear />
      </SelectionBar>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogTitle>Side by side</DialogTitle>
          <ProductCompare
            label="Bicycles side by side"
            items={bikes.filter(({ id }) => chosen.includes(id))}
            groups={groups}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
