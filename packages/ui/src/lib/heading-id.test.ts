import { expect, it } from "vitest";
import { headingId } from "./heading-id.js";

it("makes an id out of words", () => {
  expect(headingId("Install the package")).toBe("install-the-package");
  expect(headingId("  What’s new in 2.0?  ")).toBe("whats-new-in-2-0");
  expect(headingId("<Button> & `size`")).toBe("button-size");
});

it("keeps the letters of every language", () => {
  expect(headingId("Été à Málaga")).toBe("été-à-málaga");
  expect(headingId("インストール")).toBe("インストール");
  expect(headingId("Кириллица — это просто")).toBe("кириллица-это-просто");
  expect(headingId("التثبيت")).toBe("التثبيت");
  // The mark in the middle joins no letters, and has no width.
  expect(headingId("می\u200cخواهم")).toBe("میخواهم");
  expect(headingId("हिन्दी में")).toBe("हिन्दी-में");
});

it("is the same for a letter in one piece and in two", () => {
  expect(headingId("Cafe\u0301")).toBe(headingId("Café"));
});

it("is never empty", () => {
  expect(headingId("")).toBe("section");
  expect(headingId("🎉 …")).toBe("section");
});

it("counts on when the page has it already", () => {
  const taken = new Set<string>(["props"]);
  expect(headingId("Example", taken)).toBe("example");
  expect(headingId("Example", taken)).toBe("example-2");
  expect(headingId("Example 3", taken)).toBe("example-3");
  expect(headingId("Example!", taken)).toBe("example-4");
  expect(headingId("Props", taken)).toBe("props-2");
  expect([...taken]).toEqual([
    "props",
    "example",
    "example-2",
    "example-3",
    "example-4",
    "props-2",
  ]);
});

it("knows nothing of others without a Set", () => {
  expect(headingId("Example")).toBe("example");
  expect(headingId("Example")).toBe("example");
});
