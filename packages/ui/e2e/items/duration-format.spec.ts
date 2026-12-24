import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { build, type Rolldown } from "vite";
import type * as lib from "../../src/lib/duration-format.js";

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
      lib: { entry: join(folder, "duration-format.ts"), formats: ["iife"], name: "durationFormat" },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  script = output?.output[0].code ?? "";
});

declare const durationFormat: typeof lib;

test("reads back what the engine itself writes", { tag: "@engines" }, async ({ page }) => {
  await page.addScriptTag({ content: script });
  const lost = await page.evaluate(() => {
    const { formatDuration, parseDuration } = durationFormat;
    const locales =
      "en-US en-GB de-DE fr-FR es-ES it-IT pt-BR nl-NL pl-PL ru-RU tr-TR ar-EG he-IL hi-IN ja-JP ko-KR zh-CN";
    return locales.split(" ").flatMap((locale) =>
      [0, 60, 5400, 7325, 187_929].flatMap((seconds) =>
        (["long", "short", "narrow", "clock"] as const).flatMap((style) => {
          const text = formatDuration(seconds, { locale, style });
          return parseDuration(text, { locale }).value === seconds ? [] : `${locale}: ${text}`;
        }),
      ),
    );
  });
  expect(lost).toEqual([]);
});
