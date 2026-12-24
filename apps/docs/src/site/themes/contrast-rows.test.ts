import { describe, expect, it } from "vitest";
import { cut, markRows } from "./contrast-rows.ts";

const pair = (mark: string, surface: string, ratio: number, least: 4.5 | 3 = 4.5) => ({
  name: `${mark} on ${surface}`,
  mark,
  surface,
  ratio,
  least,
});

describe("markRows", () => {
  const light = {
    pairs: [
      pair("muted-foreground", "background", 6),
      pair("muted-foreground", "muted", 5.2),
      pair("input", "background", 3.4, 3),
    ],
    values: { "--muted-foreground": "grey", "--muted": "silver", "--background": "white" },
  };
  const dark = {
    pairs: [
      pair("muted-foreground", "background", 7),
      pair("muted-foreground", "muted", 8),
      pair("input", "background", 3.1, 3),
    ],
    values: { "--muted-foreground": "silver", "--muted": "grey", "--background": "black" },
  };

  it("gives each colour once, on the ground where it is hardest to see in that mode", () => {
    expect(markRows(light, dark, 4.5)).toEqual([
      {
        mark: "muted-foreground",
        grounds: ["background", "muted"],
        light: [5.2, "grey", "silver"],
        dark: [7, "silver", "black"],
      },
    ]);
  });

  it("keeps edges apart from words", () => {
    expect(markRows(light, dark, 3).map(({ mark }) => mark)).toEqual(["input"]);
  });
});

it("never rounds a contrast up", () => {
  expect(cut(4.49)).toBe("4.4");
  expect(cut(16)).toBe("16.0");
});
