/**
 * Takes the pictures of the product that a whole template shows: `node scripts/media/template.ts
 * software-site`. By hand, not in CI: run it after a change to the screens in scripts/media/<id>/ or to how
 * their components look, and look at every picture before you commit it.
 *
 * The screens are drawn with the package's last build, in the look and the fonts of the template. Each is
 * taken by day and by night, whole and as the part of it that can be read on a phone, and goes to
 * templates/<id>/public/product/ as board-light.webp, board-dark.webp, board-detail-light.webp and so on.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";
import tailwindcss from "@tailwindcss/postcss";
import sharp from "sharp";
import { build, type Rolldown } from "vite";
import { themeClasses } from "../../packages/ui/src/lib/theme-settings.ts";
import { loadLibrary } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { copyOf } from "../templates/build.ts";
import { folderOf } from "../templates/files.ts";

/** In CSS pixels, with how many real ones each has. A detail has those of a phone. */
const views = {
  whole: { width: 768, height: 576, scale: 1.75 },
  detail: { width: 360, height: 270, scale: 3 },
  wide: { width: 1120, height: 640, scale: 1.75 },
} as const;
type View = keyof typeof views;

/** What is taken of each template: the names of its screens, and those that stand in a wide place too. */
const templates: Record<
  string,
  { screens: readonly string[]; wide: readonly string[]; now: string }
> = {
  "software-site": {
    screens: ["board", "calendar", "change", "checklist", "job", "places", "report", "things"],
    wide: ["board"],
    now: "2026-10-12T09:40:00Z",
  },
};

/** The most that one picture may weigh, in bytes. */
const MOST = 75_000;

/** The screens of a template as one script and one stylesheet, which holds its fonts. */
async function bundle(id: string): Promise<{ code: string; css: string }> {
  const root = join(import.meta.dirname, id);
  const result = await build({
    configFile: false,
    logLevel: "error",
    root,
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    oxc: { jsx: { runtime: "automatic" } },
    css: { postcss: { plugins: [tailwindcss({ base: repo })] } },
    build: {
      write: false,
      minify: false,
      lib: {
        entry: join(root, "index.tsx"),
        formats: ["iife"],
        name: "screens",
        cssFileName: "all",
      },
    },
  });
  const [first] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  let [code, css] = ["", ""];
  for (const file of first?.output ?? []) {
    if (file.type === "chunk") code += file.code;
    else if (file.fileName.endsWith(".css")) css += file.source;
  }
  return { code, css };
}

/** What a change in the library could push out of place without anyone noticing. */
const faultsOf = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth) found.push("it is wider than the picture");
    if (![...document.fonts].some((font) => font.status === "loaded")) found.push("it has no font");
    return found;
  });

async function take(
  browser: Browser,
  { code, css }: { code: string; css: string },
  {
    screen,
    view,
    mode,
    classes,
    now,
  }: Record<"screen" | "classes" | "now", string> & {
    view: View;
    mode: "light" | "dark";
  },
): Promise<Buffer> {
  const { scale, ...viewport } = views[view];
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor: scale,
    colorScheme: mode,
    reducedMotion: "reduce",
    locale: "en-US",
    timezoneId: "UTC",
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.setFixedTime(now);
  await page.setContent(
    `<!doctype html><html lang="en" class="${classes} ${mode === "dark" ? "dark" : ""}"><head>` +
      `<script>Math.random = () => 0.5</script><style>${css}</style></head>` +
      `<body><div id="root" data-screen="${screen}"></div></body></html>`,
  );
  await page.addScriptTag({ content: code });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  let picture = await page.screenshot();
  for (let left = 20; ; left--) {
    await page.waitForTimeout(150);
    const next = await page.screenshot();
    if (next.equals(picture)) break;
    if (left === 0) errors.push("it never came to rest");
    if (left === 0) break;
    picture = next;
  }
  errors.push(...(await faultsOf(page)));
  await page.close();
  if (errors.length > 0) throw new Error(`${screen}, ${view}, ${mode}: ${errors.join("; ")}`);
  return picture;
}

const [id = "", ...only] = process.argv.slice(2);
const wanted = templates[id];
const item = (await loadLibrary()).byId.get(id);
if (!wanted || item?.kind !== "template") {
  throw new Error(`name one of these templates: ${Object.keys(templates).join(", ")}`);
}
const folder = join(repo, folderOf(id), "public/product");
mkdirSync(folder, { recursive: true });

// Its fonts and its stylesheets, from which the screens take their look.
await copyOf(id);
const parts = await bundle(id);
const classes = themeClasses(item.look.settings);
const browser = await chromium.launch();
try {
  const all = wanted.screens.filter((screen) => only.length === 0 || only.includes(screen));
  if (only.length === 0) for (const file of readdirSync(folder)) rmSync(join(folder, file));
  let sum = 0;
  for (const screen of all) {
    for (const view of Object.keys(views) as View[]) {
      if (view === "wide" && !wanted.wide.includes(screen)) continue;
      for (const mode of ["light", "dark"] as const) {
        const shot = await take(browser, parts, { screen, view, mode, classes, now: wanted.now });
        // Not AVIF, which weighs a quarter less: Edge shows it only from 121 on, and we support 111.
        const file = await sharp(shot)
          .webp({ quality: 72, effort: 6, smartSubsample: true })
          .toBuffer();
        const name = [screen, ...(view === "whole" ? [] : [view]), mode].join("-");
        if (process.env.PNG) writeFileSync(join(process.env.PNG, `${name}.png`), shot);
        if (file.length > MOST) throw new Error(`${name}.webp would be ${file.length} bytes`);
        writeFileSync(join(folder, `${name}.webp`), file);
        sum += file.length;
        console.log(`${name}.webp: ${file.length} bytes`);
      }
    }
  }
  console.log(`${sum} bytes in all`);
} finally {
  await browser.close();
}
