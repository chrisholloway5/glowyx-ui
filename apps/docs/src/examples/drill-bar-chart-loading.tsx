"use client";

import { DrillBarChart, type HierarchyNode } from "glowyx-ui";
import { useRef } from "react";

const folders: HierarchyNode = {
  name: "Storage",
  children: [
    { id: "photos", name: "Photos", value: 412 },
    { id: "videos", name: "Videos", value: 288 },
    { id: "documents", name: "Documents", value: 64 },
  ],
};

// What a server would answer.
const answers: Record<string, HierarchyNode[]> = {
  photos: [
    { name: "2025", value: 171 },
    { name: "2024", value: 138 },
    { name: "2023", value: 103 },
  ],
  videos: [
    { name: "Holidays", value: 190 },
    { name: "Screen recordings", value: 98 },
  ],
  documents: [
    { name: "Scans", value: 49 },
    { name: "Letters", value: 15 },
  ],
};

export default function DrillBarChartLoading() {
  const failed = useRef(false);

  async function loadFolder(id: string) {
    await new Promise((done) => setTimeout(done, 900));
    // The videos fail the first time, to show what happens then.
    if (id === "videos" && !failed.current) {
      failed.current = true;
      throw new Error("The server didn't answer.");
    }
    return answers[id] ?? [];
  }

  return (
    <DrillBarChart
      data={folders}
      loadChildren={loadFolder}
      hasChildren={({ id = "" }) => id in answers}
      format={{ style: "unit", unit: "gigabyte" }}
      label="Storage by folder"
      valueLabel="Size"
      size="sm"
      className="w-full max-w-lg"
    />
  );
}
