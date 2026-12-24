import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { build, type Rolldown } from "vite";
import * as format from "../../src/lib/date-format.js";
import { addDays } from "../../src/lib/date-utils.js";

const lib = join(import.meta.dirname, "..", "..", "src", "lib");
let script = "";

test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: lib,
    build: {
      write: false,
      minify: false,
      lib: { entry: join(lib, "date-format.ts"), formats: ["iife"], name: "dateFormat" },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  script = output?.output[0].code ?? "";
});

declare const dateFormat: typeof format;

/** What a server would send. Engines of another age use a few other words, so these are texts that have long been the same. */
function written(lib: typeof format, locales: readonly string[]) {
  return locales.map((locale) => [
    lib.formatDate("2026-12-24", { locale, dateStyle: "long" }),
    lib.formatDate("2026-12", { locale, dateStyle: "long" }),
    lib.formatDateRange({ start: "2026-12-24", end: "2026-12-28" }, { locale, dateStyle: "long" }),
    lib.formatTimeOfDay("14:05", { locale }),
    lib.dateFieldOrder(locale, "minute"),
    lib.dateFieldHint(locale, "year"),
  ]);
}

test("writes the text a server writes", { tag: "@engines" }, async ({ page }) => {
  const locales = ["en-GB", "en-US", "de-DE", "fr-FR", "ru-RU", "ar-EG", "ja-JP", "ko-KR"];
  await page.addScriptTag({ content: script });
  const found = await page.evaluate(
    ([code, locales]) =>
      new Function("lib", "locales", `return (${code})(lib, locales)`)(dateFormat, locales),
    [written.toString(), locales] as const,
  );
  expect(found).toEqual(written(format, locales));
});

test("reads back what the engine itself writes", { tag: "@engines" }, async ({ page }) => {
  await page.addScriptTag({ content: script });
  const dates = Array.from({ length: 30 }, (_, i) => addDays("2026-01-02", i * 12));
  const locales =
    "en-GB en-US en-CA de-DE fr-FR es-ES it-IT pt-BR nl-NL pl-PL cs-CZ sv-SE fi-FI hu-HU lt-LT tr-TR el-GR ru-RU ar-EG fa-IR he-IL hi-IN th-TH vi-VN ja-JP ko-KR zh-CN zh-TW".split(
      " ",
    );
  const wrong = await page.evaluate(
    ({ dates, locales }) =>
      locales.flatMap((locale) =>
        dates.flatMap((date) =>
          (["full", "long", "medium", "short"] as const).flatMap((dateStyle) => {
            const text = dateFormat.formatDate(date, { locale, dateStyle });
            const { value } = dateFormat.parseTypedDate(text, { locale, today: "2026-06-15" });
            return value === date ? [] : `${locale}: ${text}, read as ${value}`;
          }),
        ),
      ),
    { dates, locales },
  );
  expect(wrong).toEqual([]);
});
