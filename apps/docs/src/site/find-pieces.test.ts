import { describe, expect, it } from "vitest";
import { findPieces, type NameRow, readyInSteps } from "./find-pieces";

const row = (title: string, ...words: string[]): NameRow => [
  title,
  title,
  words.join(", "),
  "",
  "",
];
const rows = [
  row("Checkbox", "tick box"),
  row("Select", "dropdown list", "option picker"),
  row("Dialog", "modal", "colour picker window"),
  row("Date Picker", "calendar field"),
  row("Alert Dialog", "confirm"),
];
const found = (query: string) => findPieces(rows, query).map(([, title]) => title);

describe("findPieces", () => {
  it("gives everything as it is until something is typed", () => {
    expect(findPieces(rows, "  ")).toBe(rows);
  });

  it("finds a piece by its title or another name for it", () => {
    expect(found("sel")).toEqual(["Select"]);
    expect(found("Modal")).toEqual(["Dialog"]);
    expect(found("color")).toEqual(["Dialog"]);
  });

  it("asks that every word fits, each at the start of a word", () => {
    expect(found("drop list")).toEqual(["Select"]);
    expect(found("drop window")).toEqual([]);
    expect(found("log")).toEqual([]);
  });

  it("forgives one slip when nothing is called that", () => {
    expect(found("dailog")).toEqual(["Dialog", "Alert Dialog"]);
    expect(found("chekbox")).toEqual(["Checkbox"]);
    expect(found("dail")).toEqual([]);
  });

  it("finds a name written as one word or as two", () => {
    expect(found("tickbox")).toEqual(["Checkbox"]);
    expect(found("check box")).toEqual(["Checkbox"]);
  });

  it("puts the best first: the name itself, its beginning, a word in it, then other names", () => {
    expect(found("dialog")).toEqual(["Dialog", "Alert Dialog"]);
    expect(found("picker")).toEqual(["Date Picker", "Select", "Dialog"]);
  });
});

describe("readyInSteps", () => {
  const many = Array.from({ length: 1000 }, (_, at) => row(`Thing ${at}`, `number ${at}`));
  const all = findPieces([...many], "thing 99");

  it("rests before each step, and finds the same", async () => {
    const list = [...many];
    let rests = 0;
    await readyInSteps(list, async () => {
      rests += 1;
    });
    expect(rests).toBe(3);
    expect(findPieces(list, "thing 99")).toEqual(all);
  });

  it("lets a search in between do the rest", async () => {
    const list = [...many];
    let found: readonly NameRow[] = [];
    let rests = 0;
    await readyInSteps(list, async () => {
      rests += 1;
      if (rests === 2) found = findPieces(list, "thing 99");
    });
    expect(found).toEqual(all);
    expect(findPieces(list, "thing 99")).toEqual(all);
  });

  it("ends when nobody waits any more", async () => {
    let rests = 0;
    await readyInSteps(
      [...many],
      async () => {
        rests += 1;
      },
      () => rests === 2,
    );
    expect(rests).toBe(2);
  });
});
