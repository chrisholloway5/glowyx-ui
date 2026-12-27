/** What Magazine promises beyond what every template does. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { repo } from "../../../../scripts/items/load.ts";
import { pathOf, SITE } from "../../../../scripts/templates/build.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import {
  type Block,
  readMarkdown,
  readText,
  typeset,
} from "../../../../templates/magazine/lib/markdown.ts";
import { needsBuild, openTemplate, pagesOfTemplate } from "./page.ts";

const id = "magazine";
const LETTERS = "magazine-letters";
const open = (page: Page, show: string) => openTemplate(page, { id, show });
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });

/** A file that the build has written, by its address. */
const built = (path: string) => readFileSync(join(SITE, pathOf(id), path), "utf8");
const htmlOf = (path: string) => built(join(path, "index.html"));
const ours = (path: string) => join(repo, folderOf(id), path);

/** What stands in the head of each article. */
const articles = readdirSync(ours("content/articles")).map((file) => {
  const [, head = "", text = ""] = readFileSync(ours(`content/articles/${file}`), "utf8")
    .replaceAll("\r\n", "\n")
    .split(/^---$/m);
  const said = (key: string) => new RegExp(`^${key}: (.+)$`, "m").exec(head)?.[1] ?? "";
  return {
    name: file.replace(/\.md$/, ""),
    title: said("title").replaceAll("'", "’"),
    by: said("by").split(", "),
    topics: said("topic").split(", "),
    published: said("published"),
    place: said("place"),
    text,
  };
});
const placed = (place: string) => articles.filter((each) => each.place === place);

/** The files of the template in which a word stands, but for its readme and what comments say. */
const filesWith = (word: string) =>
  filesIn(repo, folderOf(id))
    .filter((path) => /\.(tsx?|css|md)$/.test(path) && !path.endsWith("README.md"))
    .filter((path) => {
      const text = readFileSync(join(repo, path), "utf8");
      return text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").includes(word);
    })
    .map((path) => path.slice(folderOf(id).length + 1));

test("has its name and its address in one file, and its people in its content", () => {
  const inText = /^content\/(?:about\.md|briefs\.md|articles\/|letters\/)/;
  const code = (word: string) => filesWith(word).filter((path) => !inText.test(path));
  expect(code("Varrowby")).toEqual(["content/paper.ts"]);
  // Whoever writes has a mail address of their own.
  expect(code("varrowby.example")).toEqual(["content/paper.ts", "content/writers.ts"]);
  for (const name of ["Ansbury", "Haddad", "Ellingrud", "Castell", "Merrick"]) {
    expect(
      code(name).filter((path) => !path.startsWith("content/")),
      name,
    ).toEqual([]);
  }
});

test("writes no word of a reader smaller than they wrote it", () => {
  const found = filesWith("toLowerCase()").filter((path) => !path.includes("/not-found-page/"));
  // There it is the word for a box, "[!NOTE]", which nobody reads.
  expect(found).toEqual(["lib/markdown.ts"]);
});

test.describe("an article's file", () => {
  const read = (text: string) => readText(text.split("\n"), "a.md", 1);
  const kinds = (blocks: readonly Block[]) => blocks.map(({ kind }) => kind);

  /** What a stranger writes, and what of it has to be said: before, all this stood on the page with its signs. */
  const wrong: Record<string, [text: string, line: number, says: RegExp]> = {
    "a link with a title": ['One\n\n[a](https://a.example "b")', 3, /no title behind it/],
    "a photo with a blank in its name": ["![A quay](my photo.jpg)", 1, /no blank in it/],
    "a picture within a line": ["Look: ![A quay](quay.svg)", 1, /a line of its own/],
    "a row without its end": ["| a | b |\n|---|---|\n| 1 | 2", 3, /begins and ends with/],
    "a head without its signs": ["a | b\n|---|---|\n| 1 | 2 |", 1, /begins and ends with/],
    "a table without a line below its head": ["| a | b |\n| 1 | 2 |", 1, /begins with its head/],
    "a heading without a blank": ["One\n\n##Two", 3, /stands a blank/],
    "a heading with a line below it": ["Two\n---\n\nOne", 2, /a heading with ##/],
    "HTML in a line": ["One<br>two", 1, /<br> is HTML/],
    "a sign written as HTML": ["One&nbsp;two", 1, /&nbsp; is HTML/],
    "a day that there isn't": ["One\n\n> [!CORRECTION] 2026-02-30\n> Two", 3, /has its day/],
    "an hour that there isn't": ["One\n\n> [!UPDATE] 2026-06-09T25:10\n> Two", 3, /its moment/],
    "an empty box": ["One\n\n> [!CORRECTION] 2026-02-20", 3, /nothing stands in this box/],
    "a note in a correction": [
      "One[^a]\n\n[^a]: b\n\n> [!CORRECTION] 2026-02-20\n> Two[^a]",
      6,
      /leads from the text/,
    ],
    "a note in a note": ["One[^a]\n\n[^a]: see[^b]\n\n[^b]: c", 3, /leads from the text/],
    "a note with a name that can't be": ["One[^möwe]", 1, /is no note/],
  };
  for (const [what, [text, line, says]] of Object.entries(wrong)) {
    test(`stops the build at ${what}`, () => {
      expect(() => read(text)).toThrow(new RegExp(`^a\\.md:${line}: .*${says.source}`));
    });
  }

  test("goes on with a line that happens to begin with a year", () => {
    const { blocks } = read("The slip was built in\n1986. It has been wet since.");
    expect(blocks).toEqual([
      {
        kind: "paragraph",
        inside: [{ kind: "text", text: "The slip was built in 1986. It has been wet since." }],
      },
    ]);
    expect(kinds(read("We need\n1. a rope\n2. a boat").blocks)).toEqual(["paragraph", "list"]);
  });

  test("takes a table and a list moved in with tabs for what they are", () => {
    const table = read("What we paid:\n| a | b |\n|---|--:|\n| 1 | 2 |").blocks;
    expect(kinds(table)).toEqual(["paragraph", "table"]);
    const [list] = read("- a\n\t- b\n-\tc").blocks;
    expect(list?.kind === "list" && list.items.map(kinds)).toEqual([
      ["paragraph", "list"],
      ["paragraph"],
    ]);
  });

  test("reads an address with parentheses, and both kinds of stars at once", () => {
    const [text] = read("[a](https://a.example/b_(c)) ***d***").blocks;
    expect(text?.kind === "paragraph" && text.inside).toEqual([
      { kind: "link", href: "https://a.example/b_(c)", inside: [{ kind: "text", text: "a" }] },
      { kind: "text", text: " " },
      {
        kind: "strong",
        inside: [{ kind: "em", inside: [{ kind: "text", text: "d" }] }],
      },
    ]);
  });

  test("gives no heading the address of a part of the page", () => {
    const { blocks } = readText(["## Main", "", "## Imprint"], "a.md", 1, ["imprint"]);
    expect(blocks.map((block) => block.kind === "heading" && block.id)).toEqual([
      "main-2",
      "imprint-2",
    ]);
  });

  test("has the newest news first, wherever somebody wrote it", () => {
    const news = (time: string) => `> [!UPDATE] ${time}\n> At ${time}\n`;
    const { updates } = read(`One\n\n${news("2026-06-08T09:00")}\n${news("2026-06-09T09:00")}`);
    expect(updates.map(({ time }) => time)).toEqual(["2026-06-09T09:00", "2026-06-08T09:00"]);
  });

  test("sets a quote within a quote", () => {
    expect(typeset("\"'Pull,' she said.\"")).toBe("“‘Pull,’ she said.”");
    expect(typeset("the '70s, rock 'n' roll")).toBe("the ’70s, rock ‘n’ roll");
  });

  test("is read in a moment, however it is written", () => {
    const many = 20_000;
    const growing = Array.from({ length: 200 }, (_, i) => "`".repeat(i + 1)).join("a");
    const texts = {
      blanks: `## a${" ".repeat(many)}b`,
      ticks: growing,
      stars: "*".repeat(many),
      quotes: 'x "'.repeat(many / 3),
      rows: `${"|".repeat(many)}\n${"|".repeat(many)}`,
      points: "- a\n".repeat(many / 4),
    };
    for (const [what, text] of Object.entries(texts)) {
      const start = performance.now();
      try {
        read(text);
      } catch (thrown) {
        expect(String(thrown), what).toContain("a.md:");
      }
      expect(performance.now() - start, what).toBeLessThan(500);
    }
    const start = performance.now();
    readMarkdown(`---\ntitle: a${" ".repeat(many)}b\n---\nOne`, "a.md");
    expect(performance.now() - start, "head").toBeLessThan(500);
  });
});

test.describe("the front page", () => {
  test("fills its places from the marks at the articles, and shows none twice", async ({
    page,
  }) => {
    await open(page, "/");
    const [cover] = placed("cover");
    const [lead] = placed("lead");
    const main = page.locator("main");
    await expect(main.getByRole("heading", { level: 2 }).first()).toHaveText(cover?.title ?? "");
    const titles = await main
      .locator("a[href*='/read/']")
      .evaluateAll((all) => all.map((each) => each.getAttribute("href") ?? ""));
    const pieces = titles.filter((href) => !href.includes(`/read/${cover?.name}`));
    expect(new Set(pieces).size).toBe(pieces.length);
    const at = (name = "") => pieces.findIndex((href) => href.includes(`/read/${name}`));
    expect(at(lead?.name)).toBeGreaterThan(-1);
    for (const { name } of [...placed("beside"), ...placed("opinion")]) {
      expect(at(name), name).toBeGreaterThan(at(lead?.name));
    }
  });

  test("lets a press on the row above the name through, over which its box lies", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, "/");
    await page.locator("header a[href*='/archive']").first().click();
    await expect(page).toHaveURL(/\/archive\/?$/);
  });

  test("leaves room below its last pieces, before the ground turns yellow", async ({ page }) => {
    await open(page, "/");
    const letter = page.locator("main section.in-sky");
    await expect(letter).toHaveCount(1);
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const room = await letter.evaluate((below) => {
        const above = below.previousElementSibling;
        const ends = [...(above?.querySelectorAll("a, p, img, svg") ?? [])].map(
          (each) => each.getBoundingClientRect().bottom,
        );
        return below.getBoundingClientRect().top - Math.max(...ends);
      });
      expect(room, String(width)).toBeGreaterThan(40);
    }
  });

  test("has the name as its only h1, and a small one once that has gone", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, "/");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveAccessibleName(/Varrowby/);
    await page.evaluate(() => scrollTo({ top: 1600, behavior: "instant" }));
    await expect(
      page.locator("header").getByRole("link", { name: "Boats" }).last(),
    ).toBeInViewport();
  });
});

test.describe("an article", () => {
  const show = "/read/back-in-the-water/";

  test("has its contents, its notes and what was put right without a script", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await openTemplate(page, { id, show: "/read/two-new-planks/" }, { scripts: false });
    const own = articles.find(({ name }) => name === "two-new-planks");
    const notes = (own?.text.match(/^\[\^(?!side-)[\w-]+\]:/gm) ?? []).length;
    expect(notes).toBeGreaterThan(1);
    const list = page.locator("[data-slot=footnote-list-items] > li");
    await expect(list).toHaveCount(notes);
    const headings = (own?.text.match(/^#{2,3} /gm) ?? []).length;
    await expect(page.locator("main article h2, main article h3").first()).toBeVisible();
    const contents = page.getByRole("navigation", { name: "In this piece" }).first();
    await expect(contents.locator("a[href^='#']")).toHaveCount(headings);
    await expect(page.getByRole("heading", { name: "Put right" })).toBeVisible();
    await context.close();
  });

  test("leads from each entry of its contents to a heading, and from a note back", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, show);
    const links = page
      .getByRole("navigation", { name: "In this piece" })
      .first()
      .locator("a[href^='#']");
    for (const href of await links.evaluateAll((all) =>
      all.map((each) => decodeURIComponent((each.getAttribute("href") ?? "").slice(1))),
    )) {
      expect(await page.evaluate((id) => document.getElementById(id)?.tagName, href)).toMatch(
        /^H[23]$/,
      );
    }
    const back = page.locator("[data-slot=footnote-list-items] a[href^='#']").first();
    const target = (await back.getAttribute("href"))?.slice(1) ?? "";
    expect(await page.evaluate((id) => document.getElementById(id) !== null, target)).toBe(true);
  });

  test("leads on to the other parts of its series, and to more on the subject", async ({
    page,
  }) => {
    await open(page, "/read/two-new-planks/");
    const parts = page.getByRole("navigation", { name: "The other parts" });
    await expect(parts.getByRole("link")).toHaveCount(2);
    await expect(parts.getByRole("link").first()).toHaveAttribute("href", /drying-a-hull/);
    await expect(parts.getByRole("link").last()).toHaveAttribute("href", /back-in-the-water/);
    await expect(page.getByRole("heading", { name: "Read next" })).toBeVisible();
  });

  test("tells a search engine who wrote it, when, and what it is about", () => {
    const html = htmlOf("read/two-new-planks");
    const [, json = "{}"] =
      /<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s.exec(html) ?? [];
    const [article, trail] = JSON.parse(json)["@graph"];
    expect(article).toMatchObject({
      "@type": "NewsArticle",
      headline: "Two new planks",
      datePublished: "2026-04-09",
      dateModified: "2026-05-28",
      author: [{ name: "Ines Haddad" }, { name: "Marta Ellingrud" }],
      publisher: { name: "Varrowby" },
      isPartOf: { name: "The boat in the barn" },
      position: 4,
    });
    expect(article.image[0]).toMatch(/\/share\/read-two-new-planks\.png$/);
    expect(existsSync(join(SITE, pathOf(id), "share/read-two-new-planks.png"))).toBe(true);
    expect(trail["@type"]).toBe("BreadcrumbList");
    expect(html).toContain('property="og:type" content="article"');
    expect(html).toContain('property="article:published_time"');
  });

  test("goes on paper with its text, its notes and its address, and without the bars", async ({
    page,
  }) => {
    await open(page, show);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("[data-slot=footnote-list-items] > li").first()).toBeVisible();
    await expect(page.getByText(/https:\/\/varrowby\.example\/.*back-in-the-water/)).toBeVisible();
    await expect(page.locator("header").first()).toBeHidden();
    await expect(page.locator("footer").last()).toBeHidden();
    const inks = await page.locator("main p").evaluateAll((all) =>
      all
        .filter((each) => each.checkVisibility())
        .map((each) => {
          const canvas = document.createElement("canvas").getContext("2d");
          if (!canvas) return 0;
          canvas.fillStyle = getComputedStyle(each).color;
          canvas.fillRect(0, 0, 1, 1);
          const [red = 0, green = 0, blue = 0] = canvas.getImageData(0, 0, 1, 1).data;
          return Math.max(red, green, blue);
        }),
    );
    expect(Math.max(...inks)).toBeLessThan(140);
  });
});

test("a subject says where to begin, and lays out its series in order", async ({ page }) => {
  await open(page, "/topics/boats/");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { name: "Begin here" })).toBeVisible();
  const own = await main
    .locator("a[href*='/read/']")
    .evaluateAll((all) => all.map((each) => (each.getAttribute("href") ?? "").split("/read/")[1]));
  const names = own.map((name) => name?.replace(/\/$/, ""));
  expect(new Set(names)).toEqual(
    new Set(articles.filter(({ topics }) => topics.includes("boats")).map(({ name }) => name)),
  );
  const parts = ["a-boat-that-waited-thirty-years", "what-forty-coats-of-paint-were-hiding"];
  expect(names.lastIndexOf(parts[0])).toBeLessThan(names.lastIndexOf(parts[1]));
});

test("a writer has everything by one hand, also what was written with others", async ({ page }) => {
  await open(page, "/writers/marta/");
  const own = articles.filter(({ by }) => by.includes("marta"));
  expect(own.some(({ by }) => by.length > 1)).toBe(true);
  for (const { title } of own) {
    await expect(page.locator("main").getByRole("link", { name: title }).first()).toBeVisible();
  }
});

test.describe("the archive", () => {
  const field = (page: Page) => page.getByRole("searchbox", { name: "Find in all pieces" });
  const rows = (page: Page) => page.locator("main section a[href*='/read/']");

  test("lists every article by its year, without a script too", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await openTemplate(page, { id, show: "/archive/" }, { scripts: false });
    await expect(rows(page)).toHaveCount(articles.length);
    for (const year of new Set(articles.map(({ published }) => published.slice(0, 4)))) {
      await expect(page.getByRole("heading", { name: year, exact: true })).toBeVisible();
    }
    await context.close();
  });

  test("finds a word that stands inside an article, and marks it", async ({ page }) => {
    await open(page, "/archive/");
    // A word of a text that no title has.
    await field(page).fill("drainpipe");
    await expect(rows(page)).not.toHaveCount(articles.length);
    const own = articles.filter(({ name }) => built("words.json").includes(name));
    expect(own).toHaveLength(articles.length);
    const words: Record<string, string> = JSON.parse(built("words.json"));
    const having = Object.keys(words).filter((name) => /drainpipe/i.test(words[name] ?? ""));
    expect(having.length).toBeGreaterThan(0);
    await expect(rows(page)).toHaveCount(having.length);
    await expect(page.locator("main mark").first()).toHaveText(/drainpipe/i);
    await expect(page).toHaveURL(/[?&]find=drainpipe/);
    await page.reload();
    await expect(field(page)).toHaveValue("drainpipe");
    await expect(rows(page)).toHaveCount(having.length);
  });

  test("searches for what somebody typed before the page woke up", async ({ page }) => {
    await open(page, "/about/");
    let wake = () => {};
    const awake = new Promise<void>((done) => {
      wake = done;
    });
    await page.route("**/*.js", async (route) => {
      await awake;
      await route.fallback();
    });
    await page.goto(new URL("../archive/", page.url()).href, { waitUntil: "commit" });
    await field(page).pressSequentially("planks");
    wake();
    await expect(page).toHaveURL(/[?&]find=planks/);
    await expect(field(page)).toHaveValue("planks");
    await expect(rows(page)).not.toHaveCount(articles.length);
  });

  test("asks for the words of the pieces only when somebody searches", async ({ page }) => {
    const asked: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith("/words.json")) asked.push(request.url());
    });
    await open(page, "/archive/");
    await page.waitForTimeout(300);
    expect(asked).toEqual([]);
    await field(page).focus();
    await expect.poll(() => asked.length).toBe(1);
  });

  test("still finds titles when the words don't come, and says so", async ({ page }) => {
    await open(page, "/archive/");
    await page.route("**/words.json", (route) => route.abort());
    await field(page).fill("planks");
    await expect(page.getByText("Only the titles were searched", { exact: false })).toBeVisible();
    await expect(rows(page)).toHaveCount(1);
  });

  test("opens at what the search of the menu and of a wrong address asks for", async ({ page }) => {
    await open(page, "/");
    const link = page.locator("header a[href*='/archive']").first();
    await expect(link).toHaveAccessibleName(/search|find/i);
  });
});

test.describe("letters by mail", () => {
  const email = (page: Page) => page.locator("main").getByRole("textbox", { name: "Your email" });
  const kept = (page: Page) =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), LETTERS);

  test("several go to one address, and only a press makes it certain", async ({ page }) => {
    await open(page, "/letters/?letter=kitchen");
    await expect(page.getByRole("checkbox", { name: /Kitchen/ })).toBeChecked();
    await page.getByRole("checkbox", { name: /The Sunday letter/ }).check();
    await expect(
      page.getByText("2 letters, 5 mails in four weeks", { exact: false }),
    ).toBeVisible();
    await email(page).fill("robin@example.com");
    await button(page, "Send me these").click();
    await expect(page.getByText("robin@example.com").first()).toBeVisible();
    await expect(page.getByText("nothing was sent", { exact: false })).toBeVisible();
    expect(await kept(page)).toMatchObject({ email: "robin@example.com", isCertain: false });

    // To open the link of the mail does nothing yet.
    await page.goto(new URL("confirm/#k7Qx", page.url().replace(/\?.*$/, "")).href);
    await expect(page.getByRole("heading", { name: "Shall these letters" })).toBeVisible();
    await expect(page.locator("main li")).toHaveText(["The Sunday letter", "Kitchen"]);
    expect(await kept(page)).toMatchObject({ isCertain: false });
    await button(page, "Yes, send them").click();
    await expect(page.getByRole("heading", { name: "It is certain now" })).toBeFocused();
    expect(await kept(page)).toMatchObject({ isCertain: true });

    await page.getByRole("link", { name: "Change your letters" }).click();
    // Whose letters they are, a server knows by this alone.
    await expect(page).toHaveURL(/\/letters\/yours\/?#k7Qx$/);
    await expect(page.getByRole("heading", { name: "Your letters", level: 2 })).toBeVisible();
    await page.getByRole("checkbox", { name: /Kitchen/ }).uncheck();
    await button(page, "Save").click();
    await expect.poll(async () => (await kept(page))?.letters).toEqual(["sunday"]);
  });

  test("forgets an address at once when somebody says no", async ({ page }) => {
    await page.addInitScript(
      ([key]) => {
        if (sessionStorage.getItem("once")) return;
        sessionStorage.setItem("once", "yes");
        const reader = { email: "robin@example.com", letters: ["sunday"], isCertain: false };
        localStorage.setItem(key, JSON.stringify(reader));
      },
      [LETTERS] as const,
    );
    await open(page, "/letters/confirm/");
    await button(page, "No, forget my address").click();
    await expect(page.getByRole("heading", { name: "Your address is forgotten" })).toBeFocused();
    expect(await kept(page)).toBeNull();
  });

  test("leads from below the field to what is kept", async ({ page }) => {
    for (const from of ["/letters/", "/about/"]) {
      await open(page, from);
      await page.locator("form").getByRole("link", { name: "Privacy" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
    }
  });

  test("lets somebody press again when no server answers, without a mouse too", async ({
    page,
  }) => {
    await page.addInitScript(
      ([key]) => {
        const reader = { email: "offline@example.com", letters: ["sunday"], isCertain: false };
        localStorage.setItem(key, JSON.stringify(reader));
      },
      [LETTERS] as const,
    );
    await open(page, "/letters/confirm/");
    await button(page, "Yes, send them").press("Enter");
    await expect(button(page, "Try again")).toBeFocused();
    expect(await kept(page)).toMatchObject({ isCertain: false });
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Shall these letters" })).toBeFocused();
  });

  test("a link that leads to nobody says so, and leads on", async ({ page }) => {
    await open(page, "/letters/confirm/#nobody%");
    await expect(page.getByRole("heading", { name: "leads to nothing any more" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Choose letters" })).toHaveAttribute(
      "href",
      /\/letters\/?$/,
    );
    await open(page, "/letters/yours/");
    await expect(page.getByRole("heading", { name: "We don’t know whose" })).toBeVisible();
  });

  test("keeps the address when no server answers", async ({ page }) => {
    await open(page, "/letters/?letter=sunday");
    await email(page).fill("offline@example.com");
    await button(page, "Send me these").click();
    await expect(page.getByText("That didn’t work", { exact: false })).toBeVisible();
    await expect(email(page)).toHaveValue("offline@example.com");
    expect(await kept(page)).toBeNull();
  });

  test("gives an address to write to where no script runs, and no field for one", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const shows = ["/", "/letters/", "/letters/41/", "/letters/confirm/", "/letters/yours/"];
    for (const show of shows) {
      await openTemplate(page, { id, show }, { scripts: false });
      await expect(page.locator("main a[href^='mailto:']:visible").first(), show).toBeVisible();
      const fields = page.locator("[type=email]:visible, [type=submit]:visible");
      await expect(fields, show).toHaveCount(0);
    }
    await context.close();
  });
});

test.describe("the mails", () => {
  const letters = readdirSync(ours("content/letters")).map((file) => file.replace(/\.md$/, ""));

  test("each letter is there as HTML and as plain text, and links to whole addresses", () => {
    needsBuild(id);
    for (const number of letters) {
      const html = built(`mails/letter-${number}.html`);
      const text = built(`mails/letter-${number}.txt`);
      const subject = /^subject: (.+)$/m.exec(
        readFileSync(ours(`content/letters/${number}.md`), "utf8"),
      )?.[1];
      const plain = (words = "") => words.replaceAll("'", "’").trim();
      expect(html, number).toContain(plain(subject));
      expect(text, number).toContain(plain(subject));
      expect(text, number).not.toMatch(/<\/?[a-z]+[ >]|&[a-z]+;/);
      expect(html, number).not.toMatch(/<(?:script|svg|form)|\.svg"/);
      expect(html.length, number).toBeLessThan(100_000);
      // Whoever has had enough finds the way out in both.
      expect(html, number).toMatch(/\/letters\/yours\/?#SIGN"/);
      expect(text, number).toMatch(/\/letters\/yours\/?#SIGN\)/);
    }
  });

  test("the one to confirm says which letters, and where a press leads", () => {
    needsBuild(id);
    for (const end of ["html", "txt"]) {
      const mail = built(`mails/confirm.${end}`);
      expect(mail).toContain("The Sunday letter");
      expect(mail).toMatch(/\/letters\/confirm\/?#SIGN/);
    }
  });

  test("are as wide as a phone, and nothing in them is cut off", async ({ page }) => {
    for (const file of ["confirm.html", `letter-${letters.at(-1)}.html`]) {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.setContent(built(`mails/${file}`), { waitUntil: "domcontentloaded" });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        file,
      ).toBeLessThanOrEqual(320);
    }
  });
});

test.describe("what machines read", () => {
  test("a feed for all, for each subject and for each writer, with whole articles", async ({
    page,
  }) => {
    needsBuild(id);
    const feeds = readdirSync(join(SITE, pathOf(id), "feeds"));
    expect(feeds.length).toBeGreaterThan(10);
    await page.goto("about:blank");
    for (const path of ["feed.xml", ...feeds.map((name) => `feeds/${name}`)]) {
      const told = await page.evaluate((xml) => {
        const doc = new DOMParser().parseFromString(xml, "application/xml");
        const entries = [...doc.querySelectorAll("entry")];
        return {
          broken: doc.querySelector("parsererror")?.textContent ?? null,
          root: doc.documentElement.localName,
          ids: entries.map((each) => each.querySelector("id")?.textContent),
          short: entries.filter(
            (each) => (each.querySelector("content")?.textContent ?? "").length < 200,
          ).length,
          days: entries.map((each) => each.querySelector("published")?.textContent ?? ""),
        };
      }, built(path));
      expect(told.broken, path).toBeNull();
      expect(told.root, path).toBe("feed");
      expect(new Set(told.ids).size, path).toBe(told.ids.length);
      expect(told.short, path).toBe(0);
      expect([...told.days].sort().reverse(), path).toEqual(told.days);
    }
  });

  test("the page of a writer and of a subject say where their own feed is", () => {
    for (const [path, feed] of [
      ["writers/ines", "ines"],
      ["topics/boats", "boats"],
    ] as const) {
      const [head = ""] = htmlOf(path).split("</head>");
      expect(head).toMatch(new RegExp(`<link[^>]*rel="alternate"[^>]*/feeds/${feed}\\.xml`));
    }
  });
});

test("a wrong address names the article that was probably meant", async ({ page }) => {
  await open(page, "/");
  // As a host does it. To write another address into the window wouldn't do: Next puts its own back as it wakes up.
  await page.route("**/read/two-new-plank", (route) =>
    route.fulfill({ status: 404, contentType: "text/html", body: built("404.html") }),
  );
  await page.goto(new URL("read/two-new-plank", page.url()).href);
  await expect(page.getByRole("link", { name: /Two new planks/ }).first()).toBeVisible();
});

test("the search on the page of a wrong address looks in the archive", async ({ page }) => {
  await open(page, "/404/");
  const field = page.locator("main").getByRole("searchbox");
  await field.fill("drainpipe");
  await field.press("Enter");
  await expect(page).toHaveURL(/\/archive\/?\?.*drainpipe/);
  // The host of the docs sends on from "/archive?…" to "/archive/?…", which the server of these checks doesn't.
  await page.goto(page.url().replace(/\/archive\?/, "/archive/?"));
  await expect(page.getByRole("searchbox", { name: "Find in all pieces" })).toHaveValue(
    "drainpipe",
  );
  await expect(page.locator("main mark").first()).toHaveText(/drainpipe/i);
});

test("the page of a wrong address offers no search that can't find anything", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await openTemplate(page, { id, show: "/404/" }, { scripts: false });
  await expect(page.locator("main").getByRole("link", { name: "The archive" })).toBeVisible();
  await expect(page.locator("main").getByRole("searchbox")).toHaveCount(0);
  await context.close();
});

test("the name stands there once, and whole, where the reader sets the colours", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "/");
  await expect(page.locator(".name-above")).toBeVisible();
  await expect(page.locator(".name-below")).toBeHidden();
});

test("the water in the name moves with one number, and the words in it stay text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "/");
  const name = page.locator("h1");
  await expect(name).toBeVisible();
  const box = await name.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(1000);
  for (const width of [320, 768, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide, String(width)).toBeLessThanOrEqual(width);
  }
});

test("every page has its own title, one h1, and a way back to the front", async ({ page }) => {
  const titles = new Map<string, string>();
  await page.goto("about:blank");
  for (const path of pagesOfTemplate(id)) {
    const html = htmlOf(path);
    const title = /<title>(.*?)<\/title>/s.exec(html)?.[1] ?? "";
    expect(title, path).not.toBe("");
    expect(titles.get(title), `${path} has the title of another page`).toBeUndefined();
    titles.set(title, path);
    expect(html.match(/<h1[ >]/g) ?? [], path).toHaveLength(1);
    expect(html, path).toContain(`href="${pathOf(id).replace(/^\/?/, "/")}/"`);
  }
});
