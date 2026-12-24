import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { build, type Rolldown } from "vite";
import type * as lib from "../../src/lib/time-zone.js";

const folder = join(import.meta.dirname, "..", "..", "src", "lib");
let script = "";

test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: folder,
    build: {
      write: false,
      minify: false,
      lib: { entry: join(folder, "time-zone.ts"), formats: ["iife"], name: "timeZone" },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  script = output?.output[0].code ?? "";
});

declare const timeZone: typeof lib;

// Each engine has its own Intl: its clock at midnight, its names of zones and its table of changes.
test("reads and writes the clocks of a zone in every engine", { tag: "@engines" }, async ({
  page,
}) => {
  await page.addScriptTag({ content: script });
  const found = await page.evaluate(() => {
    const { toInstant, toWallTime, dayBounds, nextClockChange, timeZoneOffset } = timeZone;
    return {
      midnight: toWallTime("2026-12-24T23:00:00Z", "Europe/Berlin"),
      missing: toInstant("2026-03-29T02:30", "Europe/Berlin"),
      twice: toInstant("2026-10-25T02:30", "Europe/Berlin", { pick: "later" }),
      skipped: toWallTime(dayBounds("2026-09-06", "America/Santiago").start, "America/Santiago"),
      next: nextClockChange("2026-01-01T00:00:00Z", "Europe/Berlin"),
      old: Math.round(timeZoneOffset("1900-06-01T00:00Z", "Asia/Kathmandu")),
    };
  });
  expect(found).toEqual({
    midnight: "2026-12-25T00:00",
    missing: "2026-03-29T01:30:00.000Z",
    twice: "2026-10-25T01:30:00.000Z",
    skipped: "2026-09-06T01:00",
    next: { at: "2026-03-29T01:00:00.000Z", from: 60, to: 120 },
    old: 341,
  });
});

test("knows the names of a zone in every engine", { tag: "@engines" }, async ({ page }) => {
  await page.addScriptTag({ content: script });
  const found = await page.evaluate(() => {
    const { isSameTimeZone, timeZoneLabel, timeZoneOffset, timeZones } = timeZone;
    return {
      india: isSameTimeZone("Asia/Calcutta", "Asia/Kolkata"),
      utc: isSameTimeZone("Etc/UTC", "UTC"),
      others: isSameTimeZone("Europe/Berlin", "Europe/Paris"),
      label: timeZoneLabel("2026-07-01T00:00Z", "Europe/Berlin", "en-US"),
      // Every zone of the list can be used.
      wrong: timeZones().filter((zone) => !Number.isFinite(timeZoneOffset(0, zone))),
      count: timeZones().length > 300,
    };
  });
  expect(found).toEqual({
    india: true,
    utc: true,
    others: false,
    label: "GMT+2",
    wrong: [],
    count: true,
  });
});
