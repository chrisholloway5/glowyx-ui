import { describe, expect, it } from "vitest";
import { askOf, normalise, oneSlip, spacedOut, WordIndex } from "./fit";

describe("normalise", () => {
  it("makes one spelling of many", () => {
    expect(normalise("Alert-Dialog")).toBe("alert dialog");
    expect(normalise("Résumé")).toBe("resume");
    expect(normalise("Colours in GREY")).toBe("colors in gray");
    expect(normalise("Don’t")).toBe("dont");
    expect(normalise("onOpenChange")).toBe("onopenchange");
    expect(normalise("العربية")).toBe("العربية");
    expect(normalise("  – ")).toBe("");
  });
});

it("spacedOut finds the words of a name in code", () => {
  expect(spacedOut("showCloseButton")).toBe("show Close Button");
  expect(spacedOut("OTPField")).toBe("OTP Field");
  expect(spacedOut("Dialog")).toBe("Dialog");
});

describe("oneSlip", () => {
  it("is one letter missed, added or wrong, or two swapped", () => {
    for (const typed of ["dialog", "dialo", "dialogs", "dislog", "dailog", "ialog", "dialgo"]) {
      expect(oneSlip(typed, "dialog"), typed).toBe(true);
    }
    for (const typed of ["diagol", "diag", "dia", "xdialogx", "golaid"]) {
      expect(oneSlip(typed, "dialog"), typed).toBe(false);
    }
  });
});

describe("askOf", () => {
  it("keeps what was typed, and beside it what it says without small words", () => {
    expect(askOf("change the theme")).toMatchObject({
      text: "change the theme",
      bare: { text: "change theme" },
    });
    expect(askOf("components")).not.toHaveProperty("bare");
    expect(askOf(" ?! ")).toBeUndefined();
  });
});

describe("WordIndex", () => {
  const index = new WordIndex([" alert dialog alertdialog ", " dialog ", " date picker ", ""]);
  const found = (typed: string) => [...index.find(askOf(typed) as never)].sort();

  it("finds the texts in which every word begins one", () => {
    expect(found("dia")).toEqual([0, 1]);
    expect(found("dia ale")).toEqual([0]);
    expect(found("date dialog")).toEqual([]);
    expect(found("dates")).toEqual([2]);
    expect(found("zz")).toEqual([]);
  });

  it("finds a name written as one word", () => {
    expect(found("alertd")).toEqual([0]);
    expect(found("alert di")).toEqual([0]);
  });

  it("takes more texts after it has been asked", () => {
    const grown = new WordIndex([" alert "]);
    expect([...grown.begins("al")]).toEqual([0]);
    grown.add([" date ", " album alert "]);
    expect([...grown.begins("al")].sort()).toEqual([0, 2]);
  });
});
