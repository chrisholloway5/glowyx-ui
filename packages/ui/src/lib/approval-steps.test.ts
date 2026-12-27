import { describe, expect, it } from "vitest";
import {
  type ApprovalPerson,
  type ApprovalStep,
  approvalChainLabels,
  dayOf,
  factsOf,
  isAway,
  readSteps,
  stateOf,
  today,
  turnOf,
} from "./approval-steps.js";

const step = (id: string, need: ApprovalStep["need"], ...states: ApprovalPerson["state"][]) => ({
  id,
  need,
  people: states.map((state, i) => ({ id: `${id}${i}`, name: "A", state })),
});

describe("readSteps", () => {
  it("has the first step without enough yes as the open one", () => {
    const steps = [step("a", "one", "yes", "waiting"), step("b", "all", "yes", "waiting")];
    expect(readSteps(steps)).toEqual({ statuses: ["done", "open"], open: 1 });
  });

  it("ends the chain at a refusal and at a send back", () => {
    const later = step("b", "one", "waiting");
    expect(readSteps([step("a", "one", "no"), later]).statuses).toEqual(["refused", "skipped"]);
    expect(readSteps([step("a", "one", "back"), later]).statuses).toEqual(["back", "skipped"]);
  });

  it("never asks for more yes than there are people, and an empty step stays open", () => {
    expect(readSteps([step("a", 5, "yes")]).statuses).toEqual(["done"]);
    expect(readSteps([step("a", "all"), step("b", "one", "waiting")]).statuses).toEqual([
      "open",
      "later",
    ]);
  });
});

describe("turnOf", () => {
  it("is the open step if it waits for that person", () => {
    const steps = [step("a", "one", "waiting")];
    expect(turnOf(steps, "a0")?.number).toBe(1);
    expect(turnOf(steps, "x")).toBeNull();
  });

  it("is nobody's once a later step is refused or sent back", () => {
    for (const state of ["no", "back"] as const) {
      const steps = [step("a", "one", "waiting"), step("b", "one", state)];
      expect(turnOf(steps, "a0")).toBeNull();
    }
  });
});

describe("stateOf", () => {
  it("says where the whole chain is", () => {
    const states = (self: string | undefined, ...steps: ApprovalStep[]) => stateOf(steps, self);
    expect(states(undefined)).toBe("waiting");
    expect(states("x", step("a", "one", "waiting"))).toBe("waiting");
    expect(states("a0", step("a", "one", "waiting"))).toBe("mine");
    expect(states("a0", step("a", "all", "yes", "waiting"))).toBe("running");
    expect(states("a0", step("a", "all", "yes"))).toBe("done");
    expect(states("b0", step("a", "all", "no"), step("b", "all", "waiting"))).toBe("refused");
    expect(states("b0", step("a", "all", "back"), step("b", "all", "waiting"))).toBe("back");
  });
});

describe("isAway", () => {
  it("is a step on which nobody can decide", () => {
    expect(isAway(step("a", "all"))).toBe(true);
    expect(isAway(step("a", "all", "away", "away"))).toBe(true);
    expect(isAway(step("a", "all", "away", "waiting"))).toBe(false);
    const people = [{ id: "a", name: "A", state: "away" as const, standIn: "Gil" }];
    expect(isAway({ id: "a", need: "all", people })).toBe(false);
  });
});

describe("the words and days", () => {
  it("says each need", () => {
    const { need } = approvalChainLabels;
    expect([need("one", 3), need(2, 3), need("all", 3), need("all", 1)]).toEqual([
      "one of 3",
      "2 of 3",
      "all of 3",
      "one person",
    ]);
  });

  it("writes a day the same in every time zone", () => {
    expect(dayOf("2026-05-04", "en-US", "Pacific/Honolulu")).toBe("May 4");
    expect(today(Date.parse("2026-05-04T01:00:00Z"), "America/New_York")).toBe("2026-05-03");
  });

  it("has a step wait since the last decision before it, not the first", () => {
    const at = (id: string, day: string) => ({ id, name: id, state: "yes" as const, at: day });
    const steps: ApprovalStep[] = [
      { id: "a", need: "all", people: [at("a", "2026-05-06"), at("b", "2026-05-02")] },
      step("b", "all", "waiting"),
    ];
    const day = (value: string | number) => dayOf(value, "en-US", "UTC");
    expect(factsOf(steps, 1, "open", approvalChainLabels, day)).toBe(
      "one person, waiting since May 6",
    );
  });
});
