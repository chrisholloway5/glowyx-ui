import { describe, expect, it } from "vitest";
import { personById } from "../components/ui/sample-people.js";
import { isPlainDate } from "./date-utils.js";
import { sampleNow } from "./sample-series.js";
import {
  sampleProjects,
  sampleTasks,
  type Task,
  taskPriorities,
  taskStates,
} from "./sample-tasks.js";

const byId = new Map(sampleTasks.map((task) => [task.id, task]));
const isOpen = (task: Task | undefined) =>
  task !== undefined && task.state !== "done" && task.state !== "dropped";

describe("sampleTasks", () => {
  it("is 48 tasks of three projects, each with its own id and key", () => {
    expect(byId.size).toBe(48);
    expect(sampleProjects.map(({ id }) => id)).toEqual(["kitchen", "fair", "website"]);
    expect(byId.get("kit-12")).toMatchObject({ key: "KIT-12", projectId: "kitchen" });
    expect(new Set(sampleTasks.map(({ state }) => state))).toEqual(new Set(taskStates));
    expect(new Set(sampleTasks.map(({ priority }) => priority))).toEqual(new Set(taskPriorities));
  });

  it("names only tasks, people and days that exist", () => {
    for (const task of sampleTasks) {
      for (const id of [task.parentId, ...(task.blockedBy ?? [])]) {
        if (id) expect(byId.get(id)?.projectId).toBe(task.projectId);
      }
      if (task.due) expect(isPlainDate(task.due)).toBe(true);
    }
    for (const { leadId } of sampleProjects) expect(personById(leadId)).toBeDefined();
    const missing = sampleTasks.flatMap(({ assigneeIds }) =>
      assigneeIds.filter((id) => !personById(id)),
    );
    // One task is with an account that was deleted.
    expect(missing).toHaveLength(1);
  });

  it("has no tasks that wait for each other in a circle", () => {
    const waits = (task: Task, for_: string, seen = new Set<string>()): boolean =>
      (task.blockedBy ?? []).some((id) => {
        if (id === for_) return true;
        if (seen.has(id)) return false;
        seen.add(id);
        const next = byId.get(id);
        return next !== undefined && waits(next, for_, seen);
      });
    expect(sampleTasks.filter((task) => waits(task, task.id))).toEqual([]);
  });

  it("gives the first person a full day: two late, five due today", () => {
    const mine = sampleTasks.filter(({ assigneeIds }) => assigneeIds.includes("ada-berg"));
    const today = sampleNow.slice(0, 10);
    expect(mine).toHaveLength(17);
    expect(mine.filter((task) => isOpen(task) && task.due && task.due < today)).toHaveLength(2);
    expect(mine.filter((task) => isOpen(task) && task.due === today)).toHaveLength(5);
  });

  it("gives the kitchen a full column, an empty one and a task with steps", () => {
    const kitchen = sampleTasks.filter(({ projectId }) => projectId === "kitchen");
    const count = (state: string) => kitchen.filter((task) => task.state === state).length;
    expect([count("doing"), count("review")]).toEqual([5, 0]);
    const steps = kitchen.filter(({ parentId }) => parentId === "kit-12");
    expect(steps.map(({ state }) => state)).toEqual([
      "done",
      "done",
      "done",
      "todo",
      "todo",
      "todo",
    ]);
  });
});
