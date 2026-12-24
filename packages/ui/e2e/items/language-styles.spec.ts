import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { compile } from "tailwindcss";
import { textClasses } from "../../src/lib/type-classes.js";
import type { TextStyle } from "../../src/lib/type-scale.js";

const everywhere = { tag: "@engines" };
const sheet = readFileSync(
  join(import.meta.dirname, "../../src/styles/language-styles.css"),
  "utf8",
);
const styles: TextStyle[] = ["display-lg", "title-lg", "body", "eyebrow", "code"];

/** What Tailwind makes of the text parts' own classes, and of two that an app may add. */
let utilities = "";
test.beforeAll(async () => {
  const { build } = await compile(
    "@layer theme, base, utilities; @layer utilities { @tailwind utilities; }",
  );
  const classes = styles.map((size) => textClasses({ size })).join(" ");
  utilities = build([...classes.split(" "), "italic", "break-all"]);
});

const open = (page: Page, body: string, lang = "en") =>
  page.setContent(
    `<!doctype html><html lang="${lang}"><style>${sheet}</style><style>${utilities}</style><body>${body}</body></html>`,
  );

const computed = (page: Page, id: string, name: string) =>
  page
    .locator(`#${id}`)
    .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), name);

test(
  "Arabic has no letter spacing in any text style, and an English part has its own",
  everywhere,
  async ({ page }) => {
    const text = (size: TextStyle, id: string) =>
      `<p class="${textClasses({ size })}" id="${id}">خبز</p>`;
    await open(
      page,
      `${styles.map((size) => text(size, size)).join("")}<div lang="en">${text("display-lg", "en")}</div>`,
      "ar-EG",
    );
    for (const size of styles) {
      expect(["0px", "normal"], size).toContain(await computed(page, size, "letter-spacing"));
    }
    expect(Number.parseFloat(await computed(page, "en", "letter-spacing"))).toBeLessThan(0);
    const line = async (id: string) =>
      Number.parseFloat(await computed(page, id, "line-height")) /
      Number.parseFloat(await computed(page, id, "font-size"));
    expect((await line("display-lg")) - (await line("en"))).toBeCloseTo(0.15, 2);
  },
);

test(
  "emphasis is dots in Japanese, weight in its titles and in Arabic, a slant in Latin",
  everywhere,
  async ({ page }) => {
    await open(
      page,
      `<p>とても<em id="ja">大切</em>な<span lang="en">a <em id="en">very</em> good</span></p>
     <h2>とても<em id="title">大切</em></h2>
     <p lang="zh-Hans">很<em id="zh">重要</em></p>
     <p lang="ar">هذا <em id="ar">مهم</em> <cite id="cite">كتاب</cite></p>
     <p lang="ja-Latn">totemo <em id="romaji">taisetsu</em></p>`,
      "ja",
    );
    const look = async (id: string) => [
      await computed(page, id, "font-style"),
      (await computed(page, id, "text-emphasis-style")).includes("dot"),
      Number(await computed(page, id, "font-weight")) > 400,
    ];
    expect(await look("ja")).toEqual(["normal", true, false]);
    expect(await look("zh")).toEqual(["normal", true, false]);
    expect(await look("title")).toEqual(["normal", false, true]);
    expect(await look("ar")).toEqual(["normal", false, true]);
    expect((await look("cite"))[0]).toBe("normal");
    expect(await look("en")).toEqual(["italic", false, false]);
    expect(await look("romaji")).toEqual(["italic", false, false]);
  },
);

test(
  "lines break by the language, and by the next one inside it again",
  everywhere,
  async ({ page }) => {
    await open(
      page,
      `<p id="ko">안녕하세요</p><p id="ja" lang="ja">日本</p><p lang="ja"><span lang="en" id="en">Paris</span></p>`,
      "ko",
    );
    expect(await computed(page, "ko", "word-break")).toBe("keep-all");
    expect(await computed(page, "ja", "word-break")).toBe("normal");
    expect(await computed(page, "ja", "line-break")).toBe("strict");
    expect(await computed(page, "en", "line-break")).toBe("auto");
  },
);

test("a class of the app wins over every rule", everywhere, async ({ page }) => {
  await open(
    page,
    `<p id="ko" class="break-all">안녕</p><p lang="ja"><em id="em" class="italic">大切</em></p>`,
    "ko",
  );
  expect(await computed(page, "ko", "word-break")).toBe("break-all");
  expect(await computed(page, "em", "font-style")).toBe("italic");
});

test("a page without a language is as without the stylesheet", async ({ page }) => {
  await page.setContent(
    `<!doctype html><style>${sheet}</style><p id="p">A <em id="em">good</em> day</p>`,
  );
  expect(await computed(page, "em", "font-style")).toBe("italic");
  expect(await computed(page, "em", "font-weight")).toBe("400");
  expect(await computed(page, "p", "word-break")).toBe("normal");
  expect(await computed(page, "p", "--glowyx-text-tracking")).toBe("");
});
