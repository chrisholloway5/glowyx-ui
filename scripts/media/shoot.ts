/**
 * Takes the README's pictures of the components: `npm run media`. By hand, not in CI:
 * run it after a change to how the theme or a component in a picture looks, and before a release.
 *
 * It bundles each scene against the built package, sets it into an empty page and photographs that:
 * - page.tsx, at twice its size: .github/assets/components-light.png and components-dark.png, 960 by
 *   620 CSS pixels, with transparent corners. The docs site's home page shows them too.
 * - social.tsx: .github/assets/social-preview.png, 1280 by 640, the size GitHub asks for. The owner
 *   uploads that one by hand under Settings, General, Social preview.
 *
 * The package and the font, which is the one in the docs site's
 * export, come from the last build, so `npm run media` starts with `npm run docs:build`. A second
 * run gives the same files. Look at every picture before you commit them.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";
import sharp from "sharp";
import { build, type Rolldown } from "vite";

const here = import.meta.dirname;
const repo = join(here, "..", "..");

interface Shot {
  /** The scene's file name, without its extension: it has a .tsx and a .css. */
  scene: "page" | "social";
  mode: "light" | "dark";
  /** The picture's name in .github/assets, without its extension. */
  name: string;
  size: { width: number; height: number };
  scale: number;
  /** Brings the scene to the state it is shown in. */
  pose: (page: Page) => Promise<void>;
  /** What a change in the library could push out of place without anyone noticing. */
  faults: (page: Page) => Promise<string[]>;
}

async function bundle(scene: Shot["scene"]): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: here,
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    oxc: { jsx: { runtime: "automatic" } },
    build: {
      write: false,
      minify: false,
      lib: { entry: join(here, `${scene}.tsx`), formats: ["iife"], name: "scene" },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  return output?.output[0].code ?? "";
}

/** The docs site's Archivo faces, from its export, with the files inside. */
function fontFaces(): string {
  const next = join(repo, "apps", "docs", "out", "_next");
  const faces = readdirSync(next, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".css"))
    .flatMap((path) => {
      const css = readFileSync(join(next, path), "utf8");
      return (css.match(/@font-face\{font-family:Archivo;[^}]*\}/g) ?? []).map((face) =>
        face.replace(/url\(([^)]+)\)/g, (_, url: string) => {
          const file = readFileSync(join(next, dirname(path), url));
          return `url(data:font/woff2;base64,${file.toString("base64")})`;
        }),
      );
    });
  if (faces.length === 0) throw new Error("No Archivo in apps/docs/out: run npm run docs:build");
  return faces.join("");
}

/** The page as it looks once nothing on it changes any more: fonts, chart sizes, the open popover. */
async function settled(page: Page): Promise<Buffer> {
  await page.evaluate(() => document.fonts.ready);
  let last = await page.screenshot({ omitBackground: true });
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(150);
    const next = await page.screenshot({ omitBackground: true });
    if (next.equals(last)) return next;
    last = next;
  }
  throw new Error("The page never came to rest");
}

async function pageFaults(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    const bottom = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect().bottom ?? Number.NaN;
    const left = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect().left ?? Number.NaN;
    const right = (selector: string) =>
      document.querySelector(selector)?.getBoundingClientRect().right ?? Number.NaN;
    const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
    if (scrollWidth > clientWidth || scrollHeight > clientHeight)
      found.push("the page is larger than the picture");
    if (!(bottom(".queue") <= bottom(".window"))) found.push("the window cuts the table");
    if (!(bottom(".adjust") < bottom(".firing"))) found.push("the popover reaches the table");
    if (!(right(".curve") < left(".adjust"))) found.push("the popover covers the chart");
    for (const cell of document.querySelectorAll(".queue th, .queue td"))
      if (cell.scrollWidth > cell.clientWidth) found.push(`"${cell.textContent}" is cut off`);
    if (![...document.fonts].some((font) => font.status === "loaded"))
      found.push("Archivo did not load");
    return found;
  });
}

/**
 * The same pixels in a smaller file. Chromium filters every row before it compresses, which suits a
 * photograph and costs a page of flat areas about a third.
 */
const pack = (shot: Buffer) =>
  sharp(shot).png({ compressionLevel: 9, adaptiveFiltering: false }).toBuffer();

async function openAdjust(page: Page): Promise<void> {
  // The pointer stays on the button, so it shows which control opened the popover.
  await page.getByRole("button", { name: "Adjust" }).click();
  await page.getByRole("dialog", { name: "Adjust firing" }).waitFor();
}

async function socialFaults(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
    const [copy, sample] = [box(".copy"), box(".sample")];
    if (!copy || !sample || !(copy.right < sample.left && sample.top > 40 && sample.bottom < 600))
      found.push("the card isn't beside the words");
    if (![...document.fonts].some((font) => font.status === "loaded"))
      found.push("Archivo did not load");
    return found;
  });
}

const components = {
  scene: "page",
  size: { width: 960, height: 620 },
  scale: 2,
  pose: openAdjust,
  faults: pageFaults,
} as const;

const shots: Shot[] = [
  { ...components, mode: "light", name: "components-light" },
  { ...components, mode: "dark", name: "components-dark" },
  {
    scene: "social",
    mode: "light",
    name: "social-preview",
    size: { width: 1280, height: 640 },
    scale: 1,
    pose: (page) => page.getByRole("textbox", { name: "Project name" }).focus(),
    faults: socialFaults,
  },
];

const styles = readFileSync(join(repo, "packages", "ui", "dist", "styles.css"), "utf8");
const fonts = fontFaces();

async function take(browser: Browser, shot: Shot): Promise<void> {
  const { scene, mode, name, size, scale, pose, faults } = shot;
  const page = await browser.newPage({
    viewport: size,
    deviceScaleFactor: scale,
    colorScheme: mode,
    // Holds the Aurora at its first moment, and opens the popover and draws the chart at once.
    reducedMotion: "reduce",
    locale: "en-US",
    timezoneId: "UTC",
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  // Nothing on the page asks for the time or for chance today. A component may one day.
  await page.clock.setFixedTime("2026-01-14T16:00:00Z");
  const layout = readFileSync(join(here, `${scene}.css`), "utf8");
  await page.setContent(
    `<!doctype html><html lang="en" class="${mode === "dark" ? "dark" : ""}"><head>` +
      `<script>Math.random = () => 0.5</script>` +
      `<style>${fonts}</style><style>${styles}</style><style>${layout}</style></head>` +
      `<body><div id="root"></div></body></html>`,
  );
  await page.addScriptTag({ content: await bundle(scene) });
  await pose(page);

  const picture = await settled(page);
  errors.push(...(await faults(page)));
  if (errors.length > 0) throw new Error(`${name}: ${errors.join("; ")}`);

  const png = await pack(picture);
  const path = `.github/assets/${name}.png`;
  if (png.length > 300_000)
    throw new Error(`${path} would be ${png.length} bytes: 300,000 is the most`);
  writeFileSync(join(repo, path), png);
  console.log(`${path}: ${png.length} bytes`);
  await page.close();
}

const browser = await chromium.launch();
try {
  for (const shot of shots) await take(browser, shot);
} finally {
  await browser.close();
}
