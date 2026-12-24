import { describe, expect, it } from "vitest";
import {
  type AgentPlanTask,
  type AgentPlanTaskStatus,
  countTasks,
  mergePlan,
  planWindow,
  presentTask,
} from "./agent-plan-tasks.js";

const task = (id: string, status: AgentPlanTaskStatus = "pending"): AgentPlanTask => ({
  id,
  title: id.toUpperCase(),
  status,
});
/** "a b" pending, "a+" done, "a*" running, "a-" skipped, "a!" failed. */
const states = { "+": "done", "*": "running", "-": "skipped", "!": "error" } as const;
const plan = (text: string) =>
  text
    .split(" ")
    .filter(Boolean)
    .map((word) => task(word.charAt(0), states[word.charAt(1) as keyof typeof states]));
const read = (tasks: ReturnType<typeof mergePlan>) =>
  tasks
    .map(({ id, status, again }) => {
      const sign = Object.entries(states).find(([, name]) => name === status)?.[0] ?? "";
      return `${id}${sign}${again ? "?" : ""}`;
    })
    .join(" ");

describe("mergePlan", () => {
  it.each([
    ["keeps a dropped task where it was", "a+ b c d", "a+ c* d", "a+ b- c* d"],
    ["keeps the first one, and several", "a b c", "c", "a- b- c"],
    ["keeps the last one", "a b", "a", "a b-"],
    ["puts a new one where it belongs", "a+ b", "a+ x b", "a+ x b"],
    ["leaves one that was done as done", "a+ b! c", "c", "a+ b! c"],
    ["takes the new order", "a b c", "c a b", "c a b"],
    ["takes one back that comes again", "a- b", "a* b", "a* b"],
    ["says when a finished one begins anew", "a+ b! c", "a* b c", "a*? b? c"],
    ["has nothing to say of an empty plan", "", "a", "a"],
  ])("%s", (_, last, next, expected) => {
    expect(read(mergePlan(plan(last), plan(next)))).toBe(expected);
  });

  it("goes on saying again, also once it is done", () => {
    const once = mergePlan(plan("a+"), plan("a*"));
    expect(read(mergePlan(once, plan("a+")))).toBe("a+?");
  });

  it("forgets what was removed by hand", () => {
    expect(read(mergePlan(plan("a b c"), plan("a c"), new Set(["b"])))).toBe("a c");
  });

  it("does the same for the parts of a task", () => {
    const last = [{ ...task("a", "running"), items: plan("x+ y z") }];
    const [merged] = mergePlan(last, [{ ...task("a", "running"), items: plan("x+ z*") }]);
    expect(read([...(merged?.items ?? [])])).toBe("x+ y- z*");
  });
});

it("counts without the skipped ones", () => {
  expect(countTasks(plan("a+ b- c* d!"))).toEqual({ done: 1, total: 3 });
});

it("finds the present task", () => {
  expect(presentTask(plan("a+ b c*"))).toBe(2);
  expect(presentTask(plan("a+ b c"))).toBe(1);
  expect(presentTask(plan("a+ b-"))).toBe(-1);
});

describe("planWindow", () => {
  it.each([
    ["a+ b+ c*", 0, 3],
    ["a* b c d e f g h i", 0, 7],
    ["a+ b+ c+ d+ e+ f* g h i j k l", 3, 10],
    ["a+ b+ c+ d+ e+ f+ g+ h+ i+ j+", 3, 10],
    // Only one would be hidden.
    ["a+ b+ c+ d* e f g h", 0, 8],
    // Both that run show.
    ["a* b c d e f g h i* j k l", 0, 9],
  ])("%s", (text, start, end) => {
    expect(planWindow(plan(text), 7)).toEqual({ start, end });
  });
});
