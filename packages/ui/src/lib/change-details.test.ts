import { describe, expect, it } from "vitest";
import { changeDetails } from "./change-details.js";

describe("changeDetails", () => {
  it("says why and by what, with what the control adds", () => {
    const event = new Event("click");
    const details = changeDetails<{ reason: string; event: Event; index: number }>("press", event, {
      index: 2,
    });
    expect(details).toMatchObject({ reason: "press", event, index: 2 });
  });

  it("remembers what its owner decided", () => {
    const details = changeDetails<{
      reason: string;
      event: Event;
      cancel: () => void;
      allowPropagation: () => void;
      isCanceled: boolean;
      isPropagationAllowed: boolean;
    }>("press", new Event("click"), { index: 0 });
    expect([details.isCanceled, details.isPropagationAllowed]).toEqual([false, false]);
    details.cancel();
    details.allowPropagation();
    expect([details.isCanceled, details.isPropagationAllowed]).toEqual([true, true]);
  });
});
