import { describe, expect, it } from "vitest";
import { refusalText, runOrRefuse } from "./refusal-text.js";

const said = (run: () => unknown) =>
  runOrRefuse(run).then(
    () => "went well",
    (reason) => refusalText(reason, "Ours"),
  );

describe("refusalText", () => {
  it.each([
    ["an error's message", new Error("No seats"), "No seats"],
    ["a text", "No seats", "No seats"],
    ["an error without words", new Error(""), "Ours"],
    ["nothing", undefined, "Ours"],
    ["null", null, "Ours"],
    ["something else", { code: 7 }, "Ours"],
  ])("takes %s", async (_, reason, text) => {
    expect(await said(() => Promise.reject(reason))).toBe(text);
    expect(
      await said(() => {
        throw reason;
      }),
    ).toBe(text);
  });

  it("waits, and begins in the press itself", async () => {
    let began = false;
    const run = said(async () => {
      began = true;
    });
    expect(began).toBe(true);
    expect(await run).toBe("went well");
  });

  it("gives a refusal without a reason no reason of anybody else's", async () => {
    // `useAsyncAction` writes "The action failed." for undefined, in English.
    await expect(runOrRefuse(() => Promise.reject())).rejects.toBe("");
  });
});
