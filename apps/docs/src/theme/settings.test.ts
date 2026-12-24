import { expect, it } from "vitest";
import {
  defaultSettings,
  fromQuery,
  MAX_RADIUS,
  RADIUS_STEP,
  sameSettings,
  toQuery,
} from "./settings.ts";

const fonts = new Set(["font-onest", "font-pairing-bookish"]);
const lemon = { from: "theme", brand: "#e6ff00", radius: 0.5, font: "font-onest" };

it("holds only what differs from the default", () => {
  expect(toQuery(defaultSettings)).toBe("");
  expect(toQuery(lemon)).toBe("?c=e6ff00&r=0.5&f=font-onest");
  expect(fromQuery("?f=font-onest&c=E6FF00&r=0.50", fonts)).toEqual(lemon);
  expect(sameSettings(fromQuery("", fonts), defaultSettings)).toBe(true);
});

it("brings every corner back", () => {
  for (let radius = 0; radius <= MAX_RADIUS; radius += RADIUS_STEP) {
    expect(fromQuery(toQuery({ ...defaultSettings, radius })).radius).toBe(radius);
  }
  expect(fromQuery("?r=0.3").radius).toBe(0.25);
});

it.each([
  "?c=red}body{display:none&r=1&f=font-onest;}",
  "?c=%23e6ff00&r=-1&f=__proto__",
  "?c=e6ff0&r=99&f=constructor",
  "?t=constructor&r=1e3&f=url(https://example.com)",
  "?t=theme-nobody&c=&r=&f=",
  "?t=../../x",
])("falls back to the default for %s", (search) => {
  expect(fromQuery(search, fonts)).toEqual(defaultSettings);
});
