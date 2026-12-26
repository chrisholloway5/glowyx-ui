import { afterEach, describe, expect, it, vi } from "vitest";
import { gapOf, piecesOf, readPassage, typeInto } from "./inline-assist-text.js";

function field(tag: "textarea" | "input", value: string, type?: string) {
  const element = document.createElement(tag);
  if (type) element.setAttribute("type", type);
  element.value = value;
  document.body.append(element);
  return element;
}

async function all(answer: Parameters<typeof piecesOf>[0]) {
  const pieces: string[] = [];
  for await (const piece of piecesOf(answer)) pieces.push(piece);
  return pieces;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("piecesOf", () => {
  it("takes a text, a promise of one, and pieces that come one by one", async () => {
    async function* stream() {
      yield "One ";
      yield "two";
    }
    expect(await all("One")).toEqual(["One"]);
    expect(await all(Promise.resolve("One"))).toEqual(["One"]);
    expect(await all(stream())).toEqual(["One ", "two"]);
    expect(await all(Promise.resolve(stream()))).toEqual(["One ", "two"]);
    await expect(all(Promise.reject(new Error("offline")))).rejects.toThrow("offline");
  });
});

describe("readPassage", () => {
  it("gives what is marked, or all of it", () => {
    const element = field("textarea", "One two three");
    element.setSelectionRange(4, 7);
    expect(readPassage(element)).toEqual({
      whole: "One two three",
      text: "two",
      start: 4,
      end: 7,
      isMarked: true,
    });
    element.setSelectionRange(3, 4);
    expect(readPassage(element)).toMatchObject({ text: "One two three", isMarked: false });
    expect(readPassage(field("input", "a@b.example", "email"))).toMatchObject({
      text: "a@b.example",
      start: 0,
      end: 11,
    });
  });
});

describe("readPassage, with space around what is marked", () => {
  it("leaves it out, as Windows marks the space after a word with it", () => {
    const element = field("textarea", "One two three\n");
    element.setSelectionRange(3, 8);
    expect(readPassage(element)).toMatchObject({ text: "two", start: 4, end: 7, isMarked: true });
    element.setSelectionRange(0, 0);
    expect(readPassage(element)).toMatchObject({ text: "One two three", start: 0, end: 13 });
    expect(readPassage(field("textarea", " \n"))).toMatchObject({ text: "", start: 0, end: 2 });
  });
});

describe("typeInto", () => {
  it("lets no limit of the field cut the text off, and puts the limit back", () => {
    const element = field("textarea", "One two three");
    element.maxLength = 15;
    let limit: number | undefined;
    document.execCommand = () => {
      limit = element.maxLength;
      return true;
    };
    typeInto(element, 4, 7, "two and a half");
    expect(limit).toBe(-1);
    expect(element.maxLength).toBe(15);
    // @ts-expect-error jsdom has none of its own
    delete document.execCommand;
  });

  it("puts one space between the lines of a text for one line", () => {
    const element = field("input", "A title");
    typeInto(element, 0, 7, "First line\n\nSecond line");
    expect(element.value).toBe("First line Second line");
  });

  it("types it, so that Undo knows of it", () => {
    const element = field("textarea", "One two three");
    const typed = vi.fn(() => true);
    document.execCommand = typed;
    typeInto(element, 4, 7, "2");
    expect(element).toHaveFocus();
    expect([element.selectionStart, element.selectionEnd]).toEqual([4, 7]);
    expect(typed).toHaveBeenCalledExactlyOnceWith("insertText", false, "2");
    // @ts-expect-error jsdom has none of its own
    delete document.execCommand;
  });

  it("writes it past a browser that can't, and says so to the page", () => {
    const element = field("textarea", "One two three");
    const heard = vi.fn();
    element.addEventListener("input", heard);
    typeInto(element, 4, 7, "2");
    expect(element.value).toBe("One 2 three");
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe("gapOf", () => {
  it("is a space in one line, and an empty line elsewhere", () => {
    expect(gapOf(field("input", ""))).toBe(" ");
    expect(gapOf(field("textarea", ""))).toBe("\n\n");
    expect(gapOf(null)).toBe("\n\n");
  });
});
