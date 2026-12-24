"use client";

import { Heatmap, type HeatmapCell } from "glowyx-ui";
import { useState } from "react";

const areas = [
  { key: "projects", label: "Projects" },
  { key: "members", label: "Members" },
  { key: "billing", label: "Billing" },
  { key: "reports", label: "Reports" },
] as const;

const levels = [
  { key: "edit", label: "Can edit", mark: "E" },
  { key: "view", label: "Can view", mark: "V", color: "var(--chart-4)" },
  { key: "none", label: "No access", mark: "–", color: "var(--muted-foreground)" },
];

const roles = [
  { role: "Owner", projects: "edit", members: "edit", billing: "edit", reports: "edit" },
  { role: "Manager", projects: "edit", members: "edit", billing: "view", reports: "edit" },
  { role: "Member", projects: "edit", members: "view", billing: "none", reports: "view" },
  { role: "Guest", projects: "view", members: "none", billing: "none", reports: "none" },
] as const;

export default function HeatmapCategories() {
  const [cell, setCell] = useState<HeatmapCell | null>(null);
  const role = cell ? roles[cell.row] : undefined;
  const area = areas.find(({ key }) => key === cell?.column);
  const level = role && area ? levels.find(({ key }) => key === role[area.key]) : undefined;

  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      <Heatmap
        data={roles}
        index="role"
        series={areas}
        categories={levels}
        onValueChange={(_, picked) => setCell(picked)}
        label="Who may do what"
        indexLabel="Role"
        locale="en-US"
      />
      <p className="min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {role && area && level
          ? `${role.role} in ${area.label}: ${level.label.toLowerCase()}.`
          : ""}
      </p>
    </div>
  );
}
