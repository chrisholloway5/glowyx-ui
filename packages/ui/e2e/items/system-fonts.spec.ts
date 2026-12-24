import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

const sheet = readFileSync(join(import.meta.dirname, "../../src/styles/system-fonts.css"), "utf8");

/** What Tailwind's own theme and reset say about fonts, in its layers. */
const tailwind = `@layer theme, base, components, utilities;
  @layer theme {
    :root {
      --font-sans: Verdana; --font-serif: Times; --font-mono: Monaco;
      --default-font-family: var(--font-sans); --default-mono-font-family: var(--font-mono);
    }
  }
  @layer base {
    html { font-family: var(--default-font-family) }
    code, kbd, samp, pre { font-family: var(--default-mono-font-family) }
  }
  @layer utilities { .font-serif { font-family: var(--font-serif) } }`;

const open = (page: Page, classes: string, body: string, lang = "en") =>
  page.setContent(
    `<!doctype html><html lang="${lang}" class="${classes}"><style>${tailwind}</style><style>${sheet}</style><body>${body}</body></html>`,
  );

const face = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluate((element) => getComputedStyle(element).fontFamily.split(",")[0]?.replaceAll('"', ""));

test("classes on html set the text, the headings, the code and font-serif", async ({ page }) => {
  await open(
    page,
    "font-stack-sturdy font-stack-humanist font-stack-typewriter font-stack-heading-bookish",
    `<h1>Tides</h1><p>High water at noon.</p><code>tide</code><p class="font-serif" id="serif">Low water</p>`,
  );
  expect(await face(page, "p >> nth=0")).toBe("Gill Sans");
  expect(await face(page, "h1")).toBe("Charter");
  expect(await face(page, "code")).toBe("Courier New");
  expect(await face(page, "#serif")).toBe("Georgia");
});

test("a class on a part changes that part alone", async ({ page }) => {
  await open(
    page,
    "",
    `<p id="around">Around</p>
     <article class="font-stack-old-style font-stack-code font-stack-heading-slab">
       <h2>Tides</h2><p id="inside">Inside</p><pre>tide</pre>
       <aside class="font-stack-narrow">Beside</aside>
     </article>`,
  );
  expect(await face(page, "#around")).toBe("Verdana");
  expect(await face(page, "#inside")).toBe("Iowan Old Style");
  expect(await face(page, "h2")).toBe("Rockwell");
  expect(await face(page, "pre")).toBe("ui-monospace");
  expect(await face(page, "aside")).toBe("Avenir Next Condensed");
});

test("a part in Japanese or Chinese gets fonts of its own", async ({ page }) => {
  await open(
    page,
    "font-stack-interface",
    `<p id="en">Tides</p><p lang="ja">潮</p><p lang="zh-TW">潮汐</p>
     <p lang="ko" class="font-stack-sturdy" id="own">조수</p>`,
  );
  expect(await face(page, "#en")).toBe("system-ui");
  expect(await face(page, "[lang=ja]")).toBe("Hiragino Sans");
  expect(await face(page, "[lang=zh-TW]")).toBe("PingFang TC");
  expect(await face(page, "#own")).toBe("Georgia");
  await open(page, "font-stack-interface", `<p>潮</p>`, "ja");
  expect(await face(page, "p")).toBe("Hiragino Sans");
});
