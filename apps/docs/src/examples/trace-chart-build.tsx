import { TraceChart } from "glowyx-ui";

const minute = 60_000;

const spans = [
  { id: "build", name: "Build 1284", start: 0, end: 7.4 * minute },
  { id: "install", parentId: "build", name: "Install", start: 0, end: 1.1 * minute },
  { id: "types", parentId: "build", name: "Check types", start: 1.1 * minute, end: 2.6 * minute },
  { id: "lint", parentId: "build", name: "Lint", start: 1.1 * minute, end: 1.8 * minute },
  { id: "unit", parentId: "build", name: "Unit tests", start: 1.1 * minute, end: 4.2 * minute },
  { id: "unit-1", parentId: "unit", name: "Part 1 of 2", start: 1.2 * minute, end: 3.1 * minute },
  { id: "unit-2", parentId: "unit", name: "Part 2 of 2", start: 1.2 * minute, end: 4.2 * minute },
  { id: "bundle", parentId: "build", name: "Bundle", start: 2.6 * minute, end: 4 * minute },
  {
    id: "browser",
    parentId: "build",
    name: "Browser tests",
    start: 4.2 * minute,
    end: 7.2 * minute,
  },
  {
    id: "chrome",
    parentId: "browser",
    name: "Chrome",
    start: 4.3 * minute,
    end: 6.4 * minute,
  },
  {
    id: "safari",
    parentId: "browser",
    name: "Safari",
    start: 4.3 * minute,
    end: 7.2 * minute,
    status: "error" as const,
  },
  {
    id: "upload",
    parentId: "build",
    name: "Upload report",
    start: 7.2 * minute,
    end: 7.4 * minute,
  },
];

export default function TraceChartBuild() {
  return (
    <TraceChart
      spans={spans}
      size="sm"
      defaultExpanded={["build", "browser"]}
      label="Build 1284"
      className="w-full max-w-3xl"
    />
  );
}
