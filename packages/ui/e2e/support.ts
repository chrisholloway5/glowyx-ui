import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Locator, type Page, test } from "@playwright/test";
import { build, type Rolldown } from "vite";
import { checkReact, reactAlias } from "./react.ts";

const here = import.meta.dirname;

/** A file of React's own, whichever it is. */
const isReact = /[\\/]node_modules[\\/]react(?:-dom)?(?:-18)?[\\/]/;

/** Bundles fixture/<name>.tsx against the built package (npm run build). */
async function bundle(name: string): Promise<string> {
  const result = await build({
    configFile: false,
    logLevel: "error",
    root: join(here, "fixture"),
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    oxc: { jsx: { runtime: "automatic" } },
    resolve: { alias: reactAlias },
    build: {
      write: false,
      minify: false,
      lib: { entry: join(here, "fixture", `${name}.tsx`), formats: ["iife"], name: "fixture" },
    },
  });
  const [output] = (Array.isArray(result) ? result : [result]) as Rolldown.RolldownOutput[];
  const { code: script = "", modules = {} } = output?.output[0] ?? {};
  // The page of a plain function, such as Tabbable's, has none.
  if (Object.keys(modules).some((id) => isReact.test(id))) checkReact(script);
  return script;
}

/**
 * Text for screen readers only, as an app without Tailwind writes it: styles.css keeps its `sr-only`
 * to our own elements, so a span of the app's inside a Button needs the app's own.
 */
export const srOnly =
  ".sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}";

/**
 * Waits until nothing on the page moves any more but what never ends, such as a spinner; with a
 * part of the page, until that is shown first. An animation that is stopped refuses its promise, and
 * another may stand in its place, so it is asked again until there is none.
 */
export async function settled(what: Page | Locator) {
  if ("waitFor" in what) await what.waitFor();
  await ("waitFor" in what ? what.page() : what).evaluate(async () => {
    await new Promise(requestAnimationFrame);
    const moving = () =>
      document
        .getAnimations()
        .filter(
          (one) =>
            one.playState === "running" && one.effect?.getComputedTiming().endTime !== Infinity,
        );
    while (moving().length > 0) await Promise.allSettled(moving().map((one) => one.finished));
  });
}

/** A CSS colour, such as `var(--ring)` or `GrayText`, as this page computes it. */
export function computedColor(page: Page, color: string): Promise<string> {
  return page.evaluate((color) => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = color;
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }, color);
}

export interface PageOptions {
  /** Puts the `dark` class on the html element. */
  dark?: boolean;
  /** The html element's direction. Default "ltr". */
  dir?: "ltr" | "rtl";
  /** The page's own CSS, loaded after the library's. */
  host?: string;
}

/**
 * fixture/<name>.tsx as an app without Tailwind that loads glowyx-ui/styles.css and nothing else of
 * ours. `app` is CSS of the app's own that every test needs, loaded after ours. Call this once at the
 * top of a spec file, and the function it returns in each test. The fixture renders into `#root`
 * itself. Set forced colours, reduced motion and the viewport with `test.use`: changing them on an
 * open page drops Playwright's forced colours.
 */
export function fixture(name: string, app = "") {
  let script = "";
  let styles = "";
  test.beforeAll(async () => {
    styles = readFileSync(join(here, "..", "dist", "styles.css"), "utf8");
    script = await bundle(name);
  });
  return async (page: Page, { dark = false, dir = "ltr", host = "" }: PageOptions = {}) => {
    await page.setContent(
      `<!doctype html><html dir="${dir}" class="${dark ? "dark" : ""}"><head>` +
        `<style>${styles}</style><style>${app}${host}</style></head>` +
        `<body style="font-family: Georgia, 'Liberation Serif', serif"><div id="root"></div></body></html>`,
    );
    await page.addScriptTag({ content: script });
    await page.locator("#root > *").first().waitFor({ state: "attached" });
  };
}
