import { describe, expect, it } from "vitest";
import { listKeysHelp, readListKey } from "./list-keys-press.js";

const at = { row: 0, rows: 3, column: -1, columns: 0, rtl: false };
const none = { code: "", shiftKey: false, ctrlKey: false, metaKey: false, altKey: false };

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
    ["Ctrl+Q on a French keyboard", { ctrlKey: true, key: "q", code: "KeyA" }],
    ["Shift+Page Up", { shiftKey: true, key: "PageUp" }],
    ["Shift+Home", { shiftKey: true, key: "Home" }],
    ["Shift+Enter", { shiftKey: true, key: "Enter" }],
    ["a letter", { key: "x" }],
  ])("leaves %s to the browser and the app", (_, press) => {
    expect(readListKey({ ...none, ...press }, at)).toBeNull();
  });

  it.each([
    ["a Latin keyboard", { key: "a", code: "KeyA" }],
    ["one with Caps Lock on", { key: "A", code: "KeyA" }],
    ["a French one, where the A is elsewhere", { key: "a", code: "KeyQ" }],
    ["a Russian one", { key: "ф", code: "KeyA" }],
    ["a Greek one", { key: "α", code: "KeyA" }],
  ])("chooses all with Ctrl or Cmd and A on %s", (_, press) => {
    expect(readListKey({ ...none, ...press, ctrlKey: true }, at)).toEqual({ to: "all" });
    expect(readListKey({ ...none, ...press, metaKey: true }, at)).toEqual({ to: "all" });
  });

  it("lists the keys that do something in this list, and no others", () => {
    const keys = (...given: Parameters<typeof listKeysHelp>) =>
      listKeysHelp(...given).map((line) => String(line.keys));
    const rows = ["up,down", "home,end", "pageup,pagedown"];
    expect(keys(0, false, false, undefined)).toEqual(rows);
    const choice = ["shift+space", "shift+up,shift+down", "mod+a", "escape"];
    expect(keys(0, true, true, undefined)).toEqual([...rows, "enter", ...choice]);
    expect(keys(1, false, false, undefined)).toEqual([
      "up,down",
      "home,end",
      "mod+home,mod+end",
      "pageup,pagedown",
      "f2",
    ]);
    expect(keys(2, false, false, undefined)).toContain("left,right");
  });

  it("names the ends by what they are, or in your words", () => {
    const ends = (columns: number, labels = {}) =>
      listKeysHelp(columns, true, true, labels).find(({ keys }) => keys[0] === "home")?.label;
    expect(ends(0)).toBe("First or last row");
    expect(ends(2)).toBe("First or last column");
    expect(ends(2, { ends: "Edge" })).toBe("Edge");
  });
});
