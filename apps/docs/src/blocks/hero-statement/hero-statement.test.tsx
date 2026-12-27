// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { HeroStatement } from "./hero-statement";
import * as data from "./hero-statement-data";

// Until the script is there the clock holds the place of a time, that of 1970: the same moment, the same words.
beforeAll(() => {
  vi.useFakeTimers({ now: 0, toFake: ["Date"] });
  return () => vi.useRealTimers();
});
afterEach(cleanup);

testSectionContract(HeroStatement, {
  level: 1,
  looks: [{ tone: "inverse" }, { pictures: data.pictures.slice(0, 1) }],
  optional: { description: null, place: null, action: null, pictures: [] },
  data: { ...data, text: { ...data.text, title: data.text.title.replace(/ \{\d\}/g, "") } },
  later: [data.place?.timeZone ?? ""],
});

const pictures = [1, 2, 3].map((one) => <i key={one} data-testid={`picture ${one}`} />);
const sentence = () => screen.getByRole("heading", { level: 1 });
/** What stays on one line with each picture. */
const held = () =>
  screen.queryAllByTestId(/picture/).map((one) => one.parentElement?.parentElement?.textContent);

it("is one plain sentence to a screen reader", () => {
  render(<HeroStatement />);
  const plain = "We take out walls, plant trees and leave a chair where the sun comes in.";
  expect(screen.getByRole("heading", { level: 1, name: plain })).toBeDefined();
  expect(screen.getByRole("region", { name: plain })).toBeDefined();
  expect(screen.queryByRole("img")).toBeNull();
});

it.each([
  ["Tea {1} and time {2}.", "Tea and time.", ["Tea", "time."]],
  ["Tea {1}, and time", "Tea, and time", ["Tea,"]],
  ["Tea {1}{2} and time", "Tea and time", ["Tea", "Tea"]],
  ["Tea {1} {3} and time", "Tea and time", ["Tea", "Tea"]],
  ["{1} Tea", " Tea", [""]],
  ["Tea and time {9}", "Tea and time", []],
  ["我们种树{1}，也留一把椅子。", "我们种树，也留一把椅子。", ["种树，"]],
  ["Puutarhatuolin {1} illalla", "Puutarhatuolin illalla", ["Puutarhatuolin"]],
  // A longer one may be cut, and then has a hyphen there.
  ["Donaudampfschifffahrt {1} am Morgen", "Donaudampfschifffah\u00adrt am Morgen", ["rt"]],
  ["Le thé {1}\u00a0; et le temps", "Le thé\u00a0; et le temps", ["thé\u00a0;"]],
  ["Ein cafe\u0301 {1}", "Ein cafe\u0301", ["cafe\u0301"]],
])("holds each picture to the end of the word before it: %s", (title, plain, ends) => {
  render(<HeroStatement title={title} pictures={pictures} />);
  expect(sentence().textContent).toBe(plain);
  expect(held()).toEqual(ends);
});

it("gives a longer sentence smaller letters, and never more room to a word than there is", () => {
  const shareOf = (title: string) => {
    cleanup();
    render(<HeroStatement title={title} />);
    const style = sentence().style;
    return [style.getPropertyValue("--share"), style.getPropertyValue("--widest")].map(Number);
  };
  const [short = 0, narrow = 0] = shareOf("We plant trees.");
  const [long = 0, wide = 0] = shareOf(`${"We plant trees and wait. ".repeat(6)}Unerschrocken.`);
  expect(short).toBeGreaterThan(long);
  expect(wide).toBeGreaterThan(narrow);
  const [, widest = 0] = shareOf("Donaudampfschifffahrtsgesellschaftskapitän");
  expect(widest).toBeLessThan(9);
});
