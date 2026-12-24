import { describe, expect, it } from "vitest";
import { approvalTextParts } from "./tool-approval-text.js";

/** The parts in one line, with brackets round what can't be seen. */
const marked = (text: string) =>
  approvalTextParts(text)
    .map((part) => (part.hidden ? `[${part.text}]` : part.text))
    .join("");

describe("approvalTextParts", () => {
  it("names characters that turn the direction or can't be seen", () => {
    expect(marked("rm \u202Etxt.exe")).toBe("rm [U+202E]txt.exe");
    expect(marked("a\u200Bb\u2066c\uFEFF")).toBe("a[U+200B]b[U+2066]c[U+FEFF]");
    expect(marked("x\u3164y\u2800")).toBe("x[U+3164]y[U+2800]");
    expect(marked("a\u034Fb")).toBe("a[U+034F]b");
    expect(marked("hi\u{E0041}")).toBe("hi[U+E0041]");
    expect(marked("\u001B[2K")).toBe("[U+001B][2K");
  });

  it("marks a joiner or a selector that joins nothing", () => {
    expect(marked("a\u200Db\u200C")).toBe("a[U+200D]b[U+200C]");
    expect(marked("a\uFE0F")).toBe("a[U+FE0F]");
  });

  it("marks a lone carriage return, which hides the start of a line", () => {
    expect(marked("rm -rf ~\recho hello")).toBe("rm -rf ~[U+000D]echo hello");
  });

  it.each([
    ["lines and tabs", "a\r\n\tb"],
    ["emoji", "\u{1F469}\u{1F3FD}\u200D\u{1F4BB} \u2764\uFE0F\u200D\u{1F525} 1\uFE0F\u20E3"],
    ["Persian", "\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645"],
    ["Hindi", "\u0915\u094D\u200D\u0937"],
    ["French", "Bonjour\u00A0!"],
  ])("leaves %s alone", (_, text) => {
    expect(marked(text)).toBe(text);
  });

  it("has nothing for an empty text", () => {
    expect(approvalTextParts("")).toEqual([]);
  });
});
