import { afterEach, describe, expect, it, vi } from "vitest";
import { markedIn, placeByMarked, textOfRange } from "./marked-text.js";

const put = (html: string) => {
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElement;
};
const find = (id: string) => document.getElementById(id) as HTMLElement;
/** The text of an element, first letter to last. */
const all = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range;
};
/** As if somebody had marked it, from one place to another. The second may come first. */
function mark(from: Node, fromAt: number, to: Node, toAt: number) {
  const selection = getSelection() as Selection;
  selection.setBaseAndExtent(from, fromAt, to, toAt);
  return selection;
}
const textOf = (id: string) => find(id).firstChild as Text;

afterEach(() => {
  getSelection()?.removeAllRanges();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("textOfRange", () => {
  it("writes each block on a line of its own, and parts paragraphs", () => {
    const area = put(
      "<div><h2>Boats</h2>\n  <p>The first one\n    leaves at 9:30.</p>\n<p>It takes <b>40</b> minutes.<br>Bring a coat.</p><ul><li>Tea</li><li>Bread</li></ul></div>",
    );
    expect(textOfRange(all(area))).toBe(
      "Boats\n\nThe first one leaves at 9:30.\n\nIt takes 40 minutes.\nBring a coat.\n\nTea\nBread",
    );
  });

  it("takes the first and the last word only as far as they are marked", () => {
    const area = put("<p>The first one <b>leaves</b> at 9:30.</p>");
    const range = document.createRange();
    range.setStart(area.firstChild as Text, 4);
    range.setEnd(area.lastChild as Text, 3);
    expect(textOfRange(range)).toBe("first one leaves at");
    range.setEnd(area.firstChild as Text, 9);
    expect(textOfRange(range)).toBe("first");
  });

  it("leaves out numbers of sources, but not a power", () => {
    const area = put(
      `<p>It has 60 m<sup>2</sup><sup><a href="#n1">1</a></sup> and a garden<span data-slot="citation">2</span>, <a href="#n2" data-footnote-ref>3</a>facing south.</p>`,
    );
    expect(textOfRange(all(area))).toBe("It has 60 m2 and a garden, facing south.");
  });

  it("leaves out what can't be seen, or says that it isn't to be copied", () => {
    const area = put(
      `<p>Sent<span style="position:absolute;width:1px">by you</span> <i style="display:none">draft</i><i style="visibility:hidden">secret </i>on Monday<em style="user-select:none"> AI</em><button>Copy</button><script>alert(1)</script></p>`,
    );
    expect(textOfRange(all(area))).toBe("Sent on Monday");
  });

  it("keeps the lines and the spaces of text that is written so", () => {
    const area = put(
      `<div><p>Run this:</p><pre style="white-space:pre">if (a) {\n  b();\n}</pre></div>`,
    );
    expect(textOfRange(all(area))).toBe("Run this:\n\nif (a) {\n  b();\n}");
  });

  it("puts a space between the cells of a table", () => {
    const area = put(
      "<table><tbody><tr><td>12</td><td>Harbour</td></tr><tr><td>4</td><td>Ring road</td></tr></tbody></table>",
    );
    expect(textOfRange(all(area))).toBe("12 Harbour\n4 Ring road");
  });

  it("gives an empty text for spaces alone", () => {
    expect(textOfRange(all(put("<p> \n </p>")))).toBe("");
  });
});

describe("markedIn", () => {
  const chat = () =>
    put(
      `<div><p id="day">Monday</p><div data-message-id="m1"><p id="a">When does it leave?</p></div><div data-message-id="m2"><p id="b">At half past nine.</p></div></div>`,
    );

  it("gives the words, where they stand and the message they are in", () => {
    const area = chat();
    const found = markedIn(area, mark(textOf("b"), 3, textOf("b"), 12));
    expect(found?.text).toBe("half past");
    expect(found?.messageId).toBe("m2");
    expect(found?.range.toString()).toBe("half past");
    // Its own: it stays when the selection goes.
    getSelection()?.removeAllRanges();
    expect(found?.range.toString()).toBe("half past");
  });

  it("stays within the message in which the marking began", () => {
    const area = chat();
    expect(markedIn(area, mark(textOf("a"), 5, textOf("b"), 7))?.text).toBe("does it leave?");
    expect(markedIn(area, mark(textOf("b"), 7, textOf("a"), 5))?.text).toBe("At half");
    // A triple click ends in front of the next block.
    const whole = markedIn(area, mark(textOf("a"), 0, textOf("b"), 0));
    expect(whole).toMatchObject({ text: "When does it leave?", messageId: "m1" });
    expect(markedIn(area, mark(textOf("b"), 0, textOf("a"), 5))?.text).toBe("does it leave?");
  });

  it("gives nothing where nobody can tell which message is meant", () => {
    const area = chat();
    expect(markedIn(area, mark(area, 0, area, 3))).toBeNull();
    expect(markedIn(area, mark(area, 0, area, 2))?.messageId).toBe("m1");
    expect(markedIn(area, mark(textOf("day"), 0, textOf("day"), 6))).toMatchObject({
      text: "Monday",
      messageId: null,
    });
  });

  it("gives an article's words as far as it goes", () => {
    document.body.innerHTML = `<p id="x">Before</p><article id="y"><p id="z">The harbour opened in 1884.</p></article><p id="after">After</p>`;
    const area = find("y");
    expect(markedIn(area, mark(textOf("x"), 2, textOf("z"), 11))?.text).toBe("The harbour");
    expect(markedIn(area, mark(textOf("z"), 4, textOf("after"), 3))?.text).toBe(
      "harbour opened in 1884.",
    );
    expect(markedIn(area, mark(textOf("x"), 0, textOf("x"), 5))).toBeNull();
  });

  it("gives nothing for nothing, for too little and for what somebody types", () => {
    const area = put(
      `<div><p id="a">Yes.</p><div contenteditable="true"><p id="b">Dear Mara</p></div></div>`,
    );
    expect(markedIn(area, null)).toBeNull();
    expect(markedIn(area, getSelection())).toBeNull();
    expect(markedIn(area, mark(textOf("a"), 1, textOf("a"), 1))).toBeNull();
    expect(markedIn(area, mark(textOf("a"), 0, textOf("a"), 1), 2)).toBeNull();
    expect(markedIn(area, mark(textOf("a"), 0, textOf("a"), 2), 2)?.text).toBe("Ye");
    expect(markedIn(area, mark(textOf("b"), 0, textOf("b"), 4))).toBeNull();
  });
});

describe("placeByMarked", () => {
  const bar = { width: 200, height: 36 };
  const line = (left: number, top: number, width: number) => new DOMRect(left, top, width, 20);
  /** Marked words with these lines, in a box that shows 600 by 400 px of the page. */
  function placed(lines: DOMRect[], side: "top" | "bottom" = "top", gap = 8) {
    const area = put(`<div style="overflow:auto"><p>Words</p></div>`);
    area.getBoundingClientRect = () => new DOMRect(100, 100, 600, 400);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
    const range = all(area);
    range.getClientRects = () => lines as unknown as DOMRectList;
    return placeByMarked(range, area, bar, side, gap);
  }

  it("stands above the first line or below the last one, over its middle", () => {
    const lines = [line(300, 200, 300), line(150, 220, 200)];
    expect(placed(lines)).toEqual({ x: 350, y: 156, side: "top", room: 592 });
    expect(placed(lines, "bottom", 12)).toEqual({ x: 150, y: 252, side: "bottom", room: 592 });
  });

  it("goes to the other side where there is no room", () => {
    expect(placed([line(300, 110, 100)])).toMatchObject({ y: 138, side: "bottom" });
    expect(placed([line(300, 460, 100)], "bottom")).toMatchObject({ y: 416, side: "top" });
  });

  it("stays within what shows at the sides", () => {
    expect(placed([line(100, 300, 40)])?.x).toBe(104);
    expect(placed([line(660, 300, 40)])?.x).toBe(496);
  });

  it("goes by the lines that show, and is nowhere without any", () => {
    const lines = [line(300, 20, 100), line(300, 200, 100), line(300, 700, 100)];
    expect(placed(lines)?.y).toBe(156);
    expect(placed([line(300, 20, 100)])).toBeNull();
    expect(placed([line(300, 700, 100)])).toBeNull();
    expect(placed([line(300, 200, 0)])).toBeNull();
    expect(placed([])).toBeNull();
  });

  it("stands at the edge where the words fill all there is", () => {
    const full = [new DOMRect(100, 0, 600, 800)];
    expect(placed(full)).toMatchObject({ y: 104, side: "top" });
    expect(placed(full, "bottom")).toMatchObject({ y: 460, side: "bottom" });
  });
});
