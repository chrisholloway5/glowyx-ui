import { describe, expect, it } from "vitest";
import { deletionCheckWords } from "./deletion-check-words.js";

describe("deletionCheckWords", () => {
  it("has a word for each way", () => {
    expect((["delete", "move", "keep"] as const).map(deletionCheckWords.way)).toEqual([
      "Delete along",
      "Move to another",
      "Keep",
    ]);
  });
});
