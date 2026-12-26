import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { type Page, test } from "@playwright/test";
import { build } from "vite";
import { pathOf, SITE } from "../../../../scripts/templates/build.ts";
import { appDir } from "../pieces/build.ts";
import type { Shown } from "../pieces/list.ts";
import { type PieceOptions, serve } from "../pieces/page.ts";

/** What the shared checks ask a page, as one script for pages that aren't of the pieces' app. */
const probes = join(appDir, "..", "templates", "probes.js");

export async function buildProbes(): Promise<void> {
  await build({
    configFile: false,
    logLevel: "error",
    build: {
      outDir: join(probes, ".."),
      emptyOutDir: true,
      minify: false,
      lib: {
        entry: join(import.meta.dirname, "probes.ts"),
        formats: ["iife"],
        name: "probes",
        fileName: () => "probes.js",
      },
    },
  });
}

export const isBuilt = (id: string) => existsSync(join(SITE, pathOf(id)));

/** Leaves out a test of a template that isn't built. CI builds each one that it checks, so there it fails. */
export function needsBuild(id: string): void {
  if (isBuilt(id)) return;
  const what = `${id} isn't built: run node scripts/templates/build.ts ${id} first`;
  test.skip(!process.env.CI, what);
  throw new Error(what);
}

/** The addresses of all pages of a template, as its build has written them: "/", "/pricing/". */
export function pagesOfTemplate(id: string): string[] {
  return readdirSync(join(SITE, pathOf(id)), { recursive: true, encoding: "utf8" })
    .map((path) => `/${path.replaceAll("\\", "/")}`)
    .filter((path) => path.endsWith("/index.html") && !/^\/(?:_not-found|404)\//.test(path))
    .map((path) => path.slice(0, -"index.html".length))
    .sort();
}

/**
 * Opens one page of a whole template, as `{ id, show: "/pricing/" }`, and waits until React has it. Its
 * mode follows the device, so that is what `mode` sets.
 */
export async function openTemplate(
  page: Page,
  { id, show }: Pick<Shown, "id" | "show">,
  { mode, onForeign, scripts = true }: PieceOptions = {},
): Promise<void> {
  needsBuild(id);
  await page.addInitScript({ path: probes });
  if (mode) await page.emulateMedia({ colorScheme: mode === "dark" ? "dark" : "light" });
  const origin = await serve(page, SITE, onForeign);
  await page.goto(`${origin}${pathOf(id)}${show}`);
  if (!scripts) return;
  await page.waitForFunction(() => {
    const main = document.querySelector("main");
    return main && Object.keys(main).some((key) => key.startsWith("__reactFiber$"));
  });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}
