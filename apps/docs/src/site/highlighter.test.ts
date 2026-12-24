// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { highlight } from "./highlighter";

const code = `"use client";

// It's <b> & "so on"
export function Save({ busy }: { busy: boolean }) {
  return <Button disabled={busy && true}>Save &amp; close</Button>;
}
`;

async function show(text: string) {
  const box = document.createElement("div");
  box.innerHTML = await highlight(text, "tsx");
  return box;
}

describe("highlighted code", () => {
  it("is the code, letter for letter", async () => {
    // The Copy button takes the text of the page.
    expect((await show(code)).textContent).toBe(code.trimEnd());
  });

  it("marks keywords, values and what recedes, and nothing else", async () => {
    const box = await show(code);
    const marked = (name: string) =>
      [...box.querySelectorAll(`.${name}`)].map((part) => part.textContent.trim());
    expect(marked("k")).toEqual(expect.arrayContaining(["export function", "return"]));
    expect(marked("v")).toEqual(expect.arrayContaining(['"use client"', "true"]));
    expect(marked("q")).toEqual(['// It\'s <b> & "so on"']);
    expect(box.querySelectorAll("span").length).toBe(box.querySelectorAll(".k, .v, .q").length);
  });
});
