"use client";

import { ProductCompare } from "glowyx-ui";
import { useState } from "react";

const kettles = [
  { id: "alder", name: "Alder 1.0", href: "#alder" },
  { id: "birch", name: "Birch 1.5", href: "#birch" },
  { id: "cedar", name: "Cedar 1.7", href: "#cedar" },
  { id: "douglas", name: "Douglas 2.0", href: "#douglas" },
];

const litres = { style: "unit", unit: "liter" } as const;

const groups = [
  {
    label: "Boiling",
    rows: [
      { label: "Holds", format: litres, values: { alder: 1, birch: 1.5, cedar: 1.7, douglas: 2 } },
      {
        label: "Time for one litre",
        values: { alder: "2 min 20 s", birch: "2 min 50 s", cedar: "2 min 20 s", douglas: "3 min" },
      },
      {
        label: "Keeps warm",
        values: { alder: false, birch: true, cedar: true, douglas: false },
      },
    ],
  },
  {
    label: "Living with it",
    rows: [
      {
        label: "Lid opens with one hand",
        values: { alder: true, birch: true, cedar: true, douglas: true },
      },
      {
        label: "Sound",
        values: { alder: "Hums", birch: null, cedar: "Hums", douglas: "Whistles" },
      },
      {
        label: "Guarantee",
        values: { alder: "2 years", birch: "5 years", cedar: "2 years", douglas: "2 years" },
      },
    ],
  },
];

export default function ProductCompareChange() {
  const [ids, setIds] = useState(["alder", "birch", "cedar"]);
  const next = kettles.find(({ id }) => !ids.includes(id));
  return (
    <ProductCompare
      label="Kettles"
      className="max-w-3xl"
      items={kettles.filter(({ id }) => ids.includes(id))}
      groups={groups}
      defaultDifferencesOnly
      onRemove={(id) => setIds(ids.filter((one) => one !== id))}
      onAdd={next && (() => setIds([...ids, next.id]))}
    />
  );
}
