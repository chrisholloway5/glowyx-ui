import { expect, it } from "vitest";
import { chooseLive } from "./block-live";

const at = (distance: number, state: "" | "loading" | "loaded" = "") => ({
  distance,
  live: state !== "",
  loaded: state === "loaded",
});

it("runs the nearest cards, and begins with two", () => {
  const [far, near, middle] = [at(900), at(10), at(300)];
  expect(chooseLive([far, near, middle], 6)).toEqual(new Set([near, middle]));
});

it("begins the next one when another has loaded", () => {
  const cards = [at(10, "loaded"), at(20, "loading"), at(30), at(40)];
  expect([...chooseLive(cards, 6)]).toEqual(cards.slice(0, 3));
});

it("keeps to its number, and lets go of the farthest", () => {
  const cards = [at(500, "loaded"), at(10, "loaded"), at(20, "loaded")];
  expect(chooseLive(cards, 2)).toEqual(new Set(cards.slice(1)));
  expect(chooseLive(cards, 0).size).toBe(0);
});
