"use client";

import {
  Toolbar,
  ToolbarButton,
  ToolbarInput,
  ToolbarSpacer,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "glowyx-ui";
import { DownloadIcon, LayoutGridIcon, ListIcon } from "lucide-react";
import { useState } from "react";

const plants = ["Aloe", "Basil", "Fern", "Ivy", "Lavender", "Mint", "Olive", "Thyme"];

export default function ToolbarTableTools() {
  const [view, setView] = useState("list");
  const [filter, setFilter] = useState("");
  const found = plants.filter((plant) => plant.toLowerCase().includes(filter.trim().toLowerCase()));
  const file = `data:text/csv,${encodeURIComponent(["Plant", ...found].join("\n"))}`;
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <Toolbar label="Plants">
        <ToolbarToggleGroup
          label="View"
          value={[view]}
          onValueChange={([next]) => next && setView(next)}
        >
          <ToolbarToggle value="list" tooltip="List">
            <ListIcon />
          </ToolbarToggle>
          <ToolbarToggle value="grid" tooltip="Grid">
            <LayoutGridIcon />
          </ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarButton
          onClick={() => {
            const link = document.createElement("a");
            link.href = file;
            link.download = "plants.csv";
            link.click();
          }}
        >
          <DownloadIcon />
          Export
        </ToolbarButton>
        <ToolbarSpacer />
        <ToolbarInput
          label="Filter by name"
          placeholder="Filter by name"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
      </Toolbar>
      <ul
        aria-label="Plants"
        className={
          view === "grid"
            ? "grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2 text-sm"
            : "flex flex-col divide-y divide-border text-sm"
        }
      >
        {found.map((plant) => (
          <li
            key={plant}
            className={
              view === "grid" ? "rounded-md border border-border p-3 text-center" : "px-1 py-2"
            }
          >
            {plant}
          </li>
        ))}
      </ul>
      {found.length === 0 && (
        <p className="text-muted-foreground text-sm">No plant has that name.</p>
      )}
    </div>
  );
}
