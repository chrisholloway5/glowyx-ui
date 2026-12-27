import { describe, expect, it } from "vitest";
import {
  type ApprovalPerson,
  type ApprovalStep,
  approvalChainLabels,
  dayOf,
  initials,
  readSteps,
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

  it("takes two letters of a name", () => {
    expect(initials("Mara Holt Lee")).toBe("MH");
  });
});
