import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useDeletionLook } from "./deletion-check-look.js";

const say = { looking: "Looking", lookFailed: "Failed" };

describe("useDeletionLook", () => {
  it("gives the report, and looks again when asked", async () => {
    let asked = 0;
    const check = () => {
      asked += 1;
      return { blockers: [], links: [] };
    };
    const { result } = renderHook(() => useDeletionLook(check, true, say, () => "Clear"));
    await waitFor(() => expect(result.current.report).toBeDefined());
    result.current.again();
    await waitFor(() => expect(asked).toBe(2));
  });

  it("says that it failed", async () => {
    const check = () => Promise.reject(new Error("x"));
    const { result } = renderHook(() => useDeletionLook(check, true, say, () => ""));
    await waitFor(() => expect(result.current.failed).toBe(true));
  });
});
