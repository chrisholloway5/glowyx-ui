import { describe, expect, it } from "vitest";
import { listKeysHelp, readListKey } from "./list-keys-press.js";

const at = { row: 0, rows: 3, column: -1, columns: 0, rtl: false };
const none = { shiftKey: false, ctrlKey: false, metaKey: false, altKey: false };

describe("readListKey", () => {
  it("holds a move within the list", () => {
    expect(readListKey({ ...none, key: "ArrowUp" }, at)).toMatchObject({ at: 0 });
    expect(readListKey({ ...none, key: "PageDown" }, at)).toMatchObject({ at: 2 });
  });

  it("has nothing to say about Left in a list of whole rows, or about Alt", () => {
    expect(readListKey({ ...none, key: "ArrowLeft" }, at)).toBeNull();
    expect(readListKey({ ...none, altKey: true, key: "ArrowDown" }, at)).toBeNull();
  });

  it.each([
    ["Ctrl+Shift+Home", { ctrlKey: true, shiftKey: true, key: "Home" }],
    ["Ctrl+B", { ctrlKey: true, key: "b" }],
    ["Shift+Page Up", { shiftKey: true, key: "PageUp" }],
    ["Shift+Home", { shiftKey: true, key: "Home" }],
    ["Shift+Enter", { shiftKey: true, key: "Enter" }],
    ["a letter", { key: "x" }],
  ])("leaves %s to the browser and the app", (_, press) => {
    expect(readListKey({ ...none, ...press }, at)).toBeNull();
  });

  it("names the ends by what they are", () => {
    const ends = (columns: number) =>
      listKeysHelp(columns, true, true, undefined).find(({ keys }) => keys[0] === "home")?.label;
    expect(ends(0)).toBe("First or last row");
    expect(ends(2)).toBe("First or last column");
  });

  it("lists a key for the columns only where there are some", () => {
    expect(listKeysHelp(0, false, true, {}).map((line) => line.label)).not.toContain(
      "Along the row",
    );
    expect(listKeysHelp(2, false, true, { along: "Across" })).toContainEqual({
      keys: ["left", "right"],
      label: "Across",
    });
  });
});
