import { describe, expect, it } from "vitest";
import {
  backFrom,
  type IntervalPlanPhase,
  nextMoment,
  planSteps,
  stepAt,
} from "./interval-plan.js";

const work = { id: "work", seconds: 40 };
const rest = { id: "rest", seconds: 20 };
const short = (phases: readonly (IntervalPlanPhase & { id: string })[], rounds = 1, countIn = 0) =>
  planSteps(phases, rounds, countIn).map(
    ({ phase, round, opensRound, start, end }) =>
      `${phase?.id ?? "ready"} ${round ?? "-"}${opensRound ? "*" : ""} ${start}-${end}`,
  );

describe("planSteps", () => {
  it("puts the rounds one after the other", () => {
    expect(short([work, rest], 2, 5)).toEqual([
      "ready - 0-5",
      "work 1* 5-45",
      "rest 1 45-65",
      "work 2* 65-105",
      "rest 2 105-125",
    ]);
  });

  it("has phases that come once, or only between two rounds", () => {
    const phases = [
      { id: "warm-up", seconds: 60, only: "first" },
      work,
      { ...rest, only: "between" },
      { id: "cool-down", seconds: 30, only: "last" },
    ] as const;
    expect(short(phases, 2)).toEqual([
      "warm-up - 0-60",
      "work 1* 60-100",
      "rest 1 100-120",
      "work 2* 120-160",
      "cool-down - 160-190",
    ]);
    expect(short(phases, 1)).toHaveLength(3);
  });

  it("leaves out what takes no time, and gets nobody ready for nothing", () => {
    expect(short([{ id: "a", seconds: 0 }, { id: "b", seconds: Number.NaN }, work])).toEqual([
      "work 1* 0-40",
    ]);
    expect(short([], 3, 5)).toEqual([]);
    expect(short([{ id: "a", seconds: -4 }], 3, 5)).toEqual([]);
  });

  it("takes whole seconds and a sensible number of rounds", () => {
    expect(short([{ id: "a", seconds: 1.6 }], 0)).toEqual(["a 1* 0-2"]);
    expect(short([work], Number.POSITIVE_INFINITY)).toHaveLength(1);
    expect(short([work], 1e9)).toHaveLength(999);
  });
});

describe("where it is", () => {
  const steps = planSteps([work, rest], 2, 5);

  it("finds the phase of a time", () => {
    expect([0, 4.9, 5, 44, 45, 124, 125, 999].map((at) => stepAt(steps, at))).toEqual([
      0, 0, 1, 1, 2, 4, 4, 4,
    ]);
    expect(stepAt([], 3)).toBe(0);
  });

  it("wakes for each of the last three seconds and for the end", () => {
    const [, step] = steps;
    const moments = [5, 20.4, 42, 42.004, 43, 43.998, 44, 44.5].map((at) =>
      nextMoment(step as (typeof steps)[number], at),
    );
    expect(moments).toEqual([42, 42, 43, 43, 44, 45, 45, 45]);
  });

  it("goes back to the beginning of a phase, and from there to the one before", () => {
    expect([0, 3, 5, 7, 7.5, 44, 46, 48, 124, 125].map((at) => backFrom(steps, at))).toEqual([
      0, 0, 0, 0, 5, 5, 5, 45, 105, 105,
    ]);
    expect(backFrom([], 0)).toBe(0);
  });
});
