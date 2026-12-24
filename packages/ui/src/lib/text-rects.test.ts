import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { textRects } from "./text-rects.js";

/**
 * A layout for jsdom: letters 10px wide and 20px high, a new line after `perLine` of them. Real
 * layouts are in e2e/items/text-rects.spec.ts.
 */
function layOut(html: string, perLine: number): HTMLElement {
  const root = document.createElement("p");
  root.innerHTML = html;
  document.body.append(root);
  root.getClientRects = () => [new DOMRect()] as unknown as DOMRectList;

  Range.prototype.getClientRects = function (this: Range) {
    const before = document.createRange();
    before.selectNodeContents(root);
    before.setEnd(this.startContainer, this.startOffset);
    const start = before.toString().length;
    const rects: DOMRect[] = [];
    Array.from(this.toString()).forEach((_, i) => {
      const at = start + i;
      const y = Math.floor(at / perLine) * 20;
      const last = rects[rects.length - 1];
      if (last?.y === y) last.width += 10;
      else rects.push(new DOMRect((at % perLine) * 10, y, 10, 20));
    });
    return rects as unknown as DOMRectList;
  };
  return root;
}

const { getClientRects } = Range.prototype;
beforeEach(() => vi.restoreAllMocks());
afterEach(() => {
  Range.prototype.getClientRects = getClientRects;
  document.body.replaceChildren();
});

const texts = (root: HTMLElement, by: "line" | "word" | "letter") =>
  textRects(root, by).map(({ text }) => text);

describe("textRects", () => {
  it("gives words their places, also one that goes on in another element", () => {
    const root = layOut("Good mor<b>ning</b> all", 100);
    expect(textRects(root, "word")).toMatchObject([
      { text: "Good", x: 0, y: 0, width: 40, height: 20, line: 0 },
      { text: "morning", x: 50, width: 70 },
      { text: "all", x: 130, width: 30 },
    ]);
    expect(textRects(root, "word")[1]?.range.toString()).toBe("morning");
  });

  it("joins lines with one space where there was any", () => {
    const root = layOut("Good  morning all of you", 14);
    expect(textRects(root, "line")).toMatchObject([
      { text: "Good morning", line: 0, width: 130 },
      { text: "all of you", line: 1, y: 20 },
    ]);
  });

  it("breaks a word in two where its line ends", () => {
    const root = layOut("overwhelming", 4);
    expect(textRects(root, "word").map(({ text, line }) => [text, line])).toEqual([
      ["over", 0],
      ["whel", 1],
      ["ming", 2],
    ]);
  });

  it("keeps joined scripts, marks and emoji whole", () => {
    expect(texts(layOut("e\u0301a 👩‍🚀 سلام", 100), "letter")).toEqual([
      "e\u0301",
      "a",
      "👩‍🚀",
      "سلام",
    ]);
  });

  it("cuts the letters of a word with soft hyphens", () => {
    expect(texts(layOut("co\u00adop", 100), "letter")).toEqual(["c", "o\u00ad", "o", "p"]);
  });

  it("ends a word at a break, a block and what stands in a box of its own", () => {
    const root = layOut(
      'one<br>two<span style="display:inline-block">three</span><span style="display:block">four</span>five',
      100,
    );
    expect(texts(root, "word")).toEqual(["one", "two", "three", "four", "five"]);
  });

  it("leaves out what is hidden", () => {
    const root = layOut(
      'a<style>b</style><i style="display:none">c</i><i style="visibility:hidden">d <u style="visibility:visible">e</u></i>',
      100,
    );
    expect(texts(root, "line")).toEqual(["ae"]);
    root.getClientRects = () => [] as unknown as DOMRectList;
    expect(textRects(root, "word")).toEqual([]);
  });

  it("doesn't touch the page", () => {
    const root = layOut("Good <b>morning</b>", 6);
    const nodes = [...root.childNodes];
    textRects(root, "letter");
    expect([...root.childNodes]).toEqual(nodes);
    expect(root.innerHTML).toBe("Good <b>morning</b>");
  });
});
