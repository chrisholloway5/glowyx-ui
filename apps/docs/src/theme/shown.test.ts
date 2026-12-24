import { describe, expect, it } from "vitest";
import { defaultSettings as ours } from "./settings.ts";
import { arrive, change, keep, leadsBack, reset } from "./shown.ts";

const lemon = { ...ours, brand: "#e6ff00", radius: 0.5, font: "font-onest" };
const rose = { ...ours, brand: "#be185d" };

describe("which theme the maker opens with", () => {
  it.each([
    ["ours, when the address has none and none is kept", ours, undefined, ours, false],
    ["the kept one, when the address has none", ours, lemon, lemon, true],
    ["the kept one, when the address has the same", { ...lemon }, lemon, lemon, true],
    ["somebody's link, beside a kept one", rose, lemon, rose, false],
    ["a link, when none is kept", rose, undefined, rose, false],
  ])("%s", (_, linked, kept, settings, on) => {
    expect(arrive(linked, kept)).toEqual({ settings, kept, on });
  });
});

describe("what each step does", () => {
  const link = arrive(rose, lemon);
  const own = arrive(ours, lemon);

  it("leaves what is kept alone while the switch is off", () => {
    expect(change(link, { radius: 0 })).toEqual({
      settings: { ...rose, radius: 0 },
      kept: lemon,
      on: false,
    });
  });

  it("keeps each change while it is on", () => {
    expect(change(own, { brand: rose.brand }).kept).toEqual({ ...lemon, brand: rose.brand });
  });

  it("puts what is shown in the place of what was kept", () => {
    expect(keep(link, true)).toEqual({ settings: rose, kept: rose, on: true });
  });

  it("keeps nothing any more, and goes on showing it", () => {
    expect(keep(own, false)).toEqual({ settings: lemon, kept: undefined, on: false });
  });

  it("goes back to ours, everywhere", () => {
    const start = { settings: ours, kept: undefined, on: false };
    expect(reset(own)).toEqual(start);
    expect(reset(arrive(rose, undefined))).toEqual(start);
  });

  it("goes back to the kept one from another", () => {
    expect(leadsBack(link)).toBe(true);
    expect(leadsBack(own)).toBe(false);
    expect(reset(link)).toEqual({ settings: lemon, kept: lemon, on: true });
  });

  it("still leads back when a change ends at the kept theme's settings", () => {
    const there = change(link, lemon);
    expect(there.on).toBe(false);
    expect(leadsBack(there)).toBe(true);
  });

  it("keeps the next change after the switch was turned on for ours", () => {
    const on = keep(arrive(ours, undefined), true);
    expect(on.on).toBe(true);
    expect(change(on, { brand: rose.brand }).kept).toEqual(rose);
  });
});
