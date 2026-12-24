import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  isActive,
  type RunStatus,
  runStatusIconClasses,
  runStatusIcons,
  runStatusLabels,
  toRunStatus,
} from "./run-status.js";

const all = Object.keys(runStatusLabels) as RunStatus[];

describe("the states of a run", () => {
  it("have an icon and a word each, and no two the same", () => {
    expect(all).toEqual(["pending", "running", "waiting", "done", "error", "stopped"]);
    expect(new Set(all.map((status) => runStatusLabels[status])).size).toBe(6);
    const drawn = all.map((status) => {
      const Icon = runStatusIcons[status];
      return render(<Icon className={runStatusIconClasses[status]} />).container.innerHTML;
    });
    for (const icon of drawn) expect(icon).toContain("<svg");
    expect(new Set(drawn).size).toBe(6);
  });

  it("only one of them moves, and not with reduced motion", () => {
    expect(all.filter((status) => /animate-spin/.test(runStatusIconClasses[status]))).toEqual([
      "running",
    ]);
    expect(runStatusIconClasses.running).toContain("motion-reduce:animate-none");
  });

  it("are active until nothing more comes", () => {
    expect(all.filter(isActive)).toEqual(["pending", "running", "waiting"]);
  });

  it("take a word nobody knows for pending", () => {
    for (const status of all) expect(toRunStatus(status)).toBe(status);
    for (const strange of ["in_progress", "", "Done", "constructor", "toString", null, undefined]) {
      const known = toRunStatus(strange);
      expect(known).toBe("pending");
      expect(isActive(strange as RunStatus)).toBe(true);
    }
  });
});
