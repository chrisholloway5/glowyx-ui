/** What Portfolio promises beyond what every template does. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { repo } from "../../../../scripts/items/load.ts";
import { pathOf, SITE } from "../../../../scripts/templates/build.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import { notes } from "../../../../templates/portfolio/content/notes.tsx";
import { desk, kinds, projects } from "../../../../templates/portfolio/content/projects.ts";
import { site } from "../../../../templates/portfolio/content/site.ts";
import { serve } from "../pieces/page.ts";
import { needsBuild, openTemplate } from "./page.ts";

const id = "portfolio";
const open = (page: Page, show: string) => openTemplate(page, { id, show });
const wall = (page: Page) => page.locator("main li[data-motion-key]");
const filter = (page: Page) => page.getByRole("group", { name: "Show" });
const titlesOf = (kind: keyof typeof kinds) =>
  projects.filter(({ kinds }) => (kinds as readonly string[]).includes(kind)).map((p) => p.title);

/** The files of the template in which a word stands, but for its readme and what comments say. */
const filesWith = (word: string) =>
  filesIn(repo, folderOf(id))
    .filter((path) => /\.(tsx?|css)$/.test(path))
    .filter((path) => {
      const text = readFileSync(join(repo, path), "utf8");
      return text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").includes(word);
    })
    .map((path) => path.slice(folderOf(id).length + 1));

test("has its name, its address and its promises in one file", () => {
  for (const word of [site.name, new URL(site.url).host, site.trade, "March 2027", "working day"]) {
    expect(filesWith(word), word).toEqual(["content/site.ts"]);
  }
});

test("has one place for what changes with a language or a year", () => {
  // A German noun keeps its capital, so how a word stands in a sentence is said once, where the words are.
  const ours = filesWith("toLowerCase()").filter((path) => !path.includes("/not-found-page/"));
  expect(ours).toEqual(["content/words.ts"]);
  expect(filesWith('"en-US"')).toEqual(["content/words.ts"]);
  expect(filesWith("©")).toEqual(["components/site-end.tsx"]);
  expect(filesWith("© 20")).toEqual([]);
});

test("shows all of a long name, and what stands beside it stays there", async ({ page }) => {
  for (const width of [1280, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "/");
    const brand = page.locator("header [data-slot=navbar-brand]");
    await brand.evaluate((node, name) => {
      const text = document.createTreeWalker(node, NodeFilter.SHOW_TEXT).nextNode();
      if (text) text.textContent = name;
    }, "Friederike Schweinsteiger-Oberländerhausen");
    const cut = () =>
      brand.evaluate((node) =>
        [node, ...node.querySelectorAll("*")].some(
          (each) => !each.matches(".sr-only") && each.scrollWidth > each.clientWidth + 1,
        ),
      );
    expect(await cut(), `cut off at ${width}`).toBe(false);
    const [name, toggle, menu] = await Promise.all(
      [brand, page.locator("header button"), page.locator("header nav a").first()].map(
        async (each) => (await each.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 },
      ),
    );
    if (!name || !toggle || !menu) throw new Error("not drawn");
    expect(toggle.y, `beside the name at ${width}`).toBeLessThan(name.y + name.height);
    expect(toggle.x).toBeGreaterThan(name.x + name.width - 1);
    // Nothing of it lies on the menu.
    if (width < 768) expect(menu.y).toBeGreaterThanOrEqual(name.y + name.height);
    else expect(menu.x).toBeGreaterThanOrEqual(name.x + name.width);
  }
});

test("each picture is there in every width, in the size that the list says", async () => {
  const folder = join(repo, folderOf(id), "public/work");
  const shown = [...projects.flatMap(({ cover, rows }) => [cover, ...rows.flat()]), desk];
  const used = new Set<string>();
  for (const { src, srcSet = "", width, height, alt } of shown) {
    expect(alt.length, src).toBeGreaterThan(40);
    for (const [path = "", wide] of srcSet.split(", ").map((each) => each.split(" "))) {
      const file = path.replace(/^.*\/work\//, "");
      used.add(file);
      const is = await sharp(join(folder, file)).metadata();
      expect(`${is.width}w`, file).toBe(wide);
      expect(is.height, file).toBe(Math.round(((is.width ?? 0) / width) * height));
    }
  }
  const all = readdirSync(folder, { recursive: true, encoding: "utf8" });
  expect(
    all
      .map((path) => path.replaceAll("\\", "/"))
      .filter((path) => path.endsWith(".webp"))
      .sort(),
  ).toEqual([...used].sort());
});

test("the words of the large sentence lead to the works of that kind", async ({ page }) => {
  await open(page, "/");
  await page.locator("h1").getByRole("link", { name: "signs" }).click();
  await expect(page).toHaveURL(/\/work\/?\?kind=signs$/);
  await expect(wall(page).locator("h2")).toHaveText(titlesOf("signs"));
  await expect(filter(page).getByRole("button", { name: "Signs" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the filter writes the kind into the address, and Back undoes it", async ({ page }) => {
  await open(page, "/work/");
  await expect(wall(page)).toHaveCount(projects.length);
  for (const kind of ["posters", "books", "maps"] as const) {
    await filter(page).getByRole("button", { name: kinds[kind] }).click();
    await expect(page).toHaveURL(new RegExp(`\\?kind=${kind}$`));
    await expect(wall(page).locator("h2")).toHaveText(titlesOf(kind));
    // For those who don't see the wall.
    await expect(page.getByText(`${kinds[kind]}: 2 works`)).toBeAttached();
  }
  await page.goBack();
  await expect(wall(page).locator("h2")).toHaveText(titlesOf("books"));
  // A second press takes the choice back.
  await filter(page).getByRole("button", { name: "Books" }).click();
  await expect(wall(page)).toHaveCount(projects.length);
  await expect(page).toHaveURL(/\/work\/?$/);
});

test("the pictures glide to their places, but not for those who want no motion", async ({
  page,
}) => {
  const gliding = () =>
    wall(page).evaluateAll((all) => all.flatMap((each) => each.getAnimations()).length);
  await open(page, "/work/");
  await filter(page).getByRole("button", { name: "Maps" }).click();
  await expect(wall(page)).toHaveCount(2);
  expect(await gliding()).toBeGreaterThan(0);
  await expect.poll(gliding).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await filter(page).getByRole("button", { name: "Everything" }).click();
  await expect(wall(page)).toHaveCount(projects.length);
  expect(await gliding()).toBe(0);
});

test("a link to one kind shows those works at once, and nothing jumps", async ({ page }) => {
  await open(page, "/work/?kind=books");
  await expect(wall(page).locator("h2")).toHaveText(titlesOf("books"));
  await expect(wall(page).first()).toBeVisible();
  const moved = await page.evaluate(
    () =>
      new Promise<number>((done) => {
        let sum = 0;
        new PerformanceObserver((list) => {
          for (const each of list.getEntries()) sum += (each as unknown as { value: number }).value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => done(sum), 800);
      }),
  );
  expect(moved).toBeLessThan(0.01);
});

test("a kind that nobody has heard of shows everything", async ({ page }) => {
  await open(page, "/work/?kind=hats");
  await expect(wall(page)).toHaveCount(projects.length);
  await expect(wall(page).first()).toBeVisible();
});

test("without scripts all works are there, and no filter that does nothing", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await openTemplate(page, { id, show: "/work/?kind=books" }, { scripts: false });
  await expect(wall(page)).toHaveCount(projects.length);
  await expect(wall(page).first()).toBeVisible();
  await expect(filter(page)).toBeHidden();
  await context.close();
});

test("the list brings the picture of the work that the keyboard is at", async ({ page }) => {
  await open(page, "/");
  const row = page.locator("[data-slot=preview-list]").getByRole("link", { name: "Five Evenings" });
  await row.focus();
  const shown = page.locator('img[src*="five-evenings/three"]:visible');
  await expect(shown.first()).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("h1")).toHaveText("Five Evenings");
});

test("a picture opens large, and the arrow keys go on to the last and around", async ({ page }) => {
  const [project] = projects;
  const pictures = project?.rows.flat() ?? [];
  await open(page, `/work/${project?.id}/`);
  const second = page.locator("main figure a").nth(1);
  await second.click();
  const dialog = page.getByRole("dialog", { name: `Pictures of ${project?.title}` });
  await expect(dialog).toContainText(`2 of ${pictures.length}`);
  await expect(dialog).toContainText(pictures[1]?.caption ?? "none");
  for (const at of [3, 4, 1]) {
    await page.keyboard.press("ArrowRight");
    await expect(dialog).toContainText(`${at} of ${pictures.length}`);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("a swipe goes on to the next picture on a phone", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await open(page, "/work/five-evenings/");
  await page.locator("main figure a").first().tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("1 of 4");
  await page.waitForTimeout(500);
  const touch = await context.newCDPSession(page);
  const at = (x: number) => ({ touchPoints: [{ x, y: 400 }] });
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", ...at(330) });
  for (const x of [280, 220, 150, 80]) {
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", ...at(x) });
  }
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(dialog).toContainText("2 of 4");
  await context.close();
});

test("each work leads on to the next one, until all have been seen", async ({ page }) => {
  await open(page, `/work/${projects[0]?.id}/`);
  for (const at of projects.keys()) {
    const next = projects[(at + 1) % projects.length];
    await page.locator("main section").last().getByRole("link").click();
    await expect(page.locator("h1")).toHaveText(next?.title ?? "none");
    // The menu still says where one is.
    await expect(page.locator("header [aria-current]")).toHaveText("Work");
  }
});

test("notes stand by their days, the newest first, and lead to each other", async ({ page }) => {
  const sorted = [...notes].sort((a, b) => (a.date < b.date ? 1 : -1));
  await open(page, "/notes/");
  await expect(page.locator("main li h2")).toHaveText(sorted.map(({ title }) => title));
  await page.locator("main li a").first().click();
  for (const { title } of sorted.slice(1)) {
    await page.getByRole("navigation", { name: "More notes" }).getByText(title).click();
    await expect(page.locator("h1")).toHaveText(title);
  }
  await expect(page.getByRole("navigation", { name: "More notes" }).getByRole("link")).toHaveCount(
    1,
  );
});

for (const format of ["A4", "Letter"] as const) {
  test(`the life prints alone, on two sheets of ${format}`, async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => document.documentElement.setAttribute("data-printed", "");
    });
    await open(page, "/about/");
    await page.getByRole("button", { name: "Print or save as PDF" }).click();
    await expect(page.locator("html[data-printed]")).toHaveCount(1);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#life").getByText(site.email)).toBeVisible();
    await expect(page.locator("#life").getByText("Chosen works")).toBeVisible();
    await expect(page.locator("header, footer").first()).toBeHidden();
    await expect(page.locator("main h1")).toBeHidden();
    const pdf = (await page.pdf({ format })).toString("latin1");
    expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(2);
  });
}

const letter = (page: Page) => page.getByRole("form", { name: "Write to me" });
async function write(page: Page, email: string) {
  await letter(page).getByLabel("Name").fill("Ines Moreau");
  await letter(page).getByLabel("Email address").fill(email);
  await letter(page).getByLabel("Your letter").fill("A sign for a door that sticks.");
}

test("the form says what is missing, and refuses a day that has passed", async ({ page }) => {
  await open(page, "/contact/");
  await letter(page).getByRole("button", { name: "Send the letter" }).click();
  await expect(letter(page)).toContainText("Enter your name.");
  await expect(letter(page)).toContainText("Enter your email address.");
  await write(page, "ines@example.com");
  const day = letter(page).getByRole("group", { name: /When does it have to be there/ });
  await day.getByRole("spinbutton").first().click();
  await page.keyboard.type("01022020");
  await letter(page).getByRole("button", { name: "Send the letter" }).click();
  await expect(letter(page)).toContainText("or later.");
});

test("the form keeps what somebody types before the page wakes up, the day as well", async ({
  page,
}) => {
  await open(page, "/contact/");
  let wake = () => {};
  const awake = new Promise<void>((done) => {
    wake = done;
  });
  await page.route("**/*.js", async (route) => {
    await awake;
    await route.fallback();
  });
  await page.goto(page.url(), { waitUntil: "commit" });
  await letter(page).getByLabel("Name").pressSequentially("Ines Moreau");
  const parts = letter(page).getByRole("spinbutton");
  await parts.first().click();
  // Without its code the first part takes all of it, and nothing goes on to the next.
  await page.keyboard.type("12/24/20");
  wake();
  await expect(parts.last()).toBeFocused();
  await page.keyboard.type("90");
  const values = () =>
    parts.evaluateAll((all) => all.map((part) => (part as HTMLInputElement).value));
  await expect.poll(values).toEqual(["12", "24", "2090"]);
  await expect(letter(page).getByLabel("Name")).toHaveValue("Ines Moreau");
});

test("the form takes files up to its limits, and says which it can't take", async ({ page }) => {
  await open(page, "/contact/");
  const picker = letter(page).locator("input[type=file]");
  await picker.setInputFiles([
    { name: "door.png", mimeType: "image/png", buffer: Buffer.alloc(2000, 1) },
    { name: "film.mov", mimeType: "video/quicktime", buffer: Buffer.alloc(2000, 1) },
    { name: "wall.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(11 * 1024 * 1024, 1) },
  ]);
  const files = letter(page).locator("[data-slot=file-upload]");
  await expect(files.locator("[data-slot=file-upload-list] li")).toHaveText(/door.png/);
  await expect(files.locator("[data-slot=file-upload-refused]")).toContainText("film.mov");
  await expect(files.locator("[data-slot=file-upload-refused]")).toContainText("wall.pdf");
});

test("a letter arrives as a sample, and says so", async ({ page }) => {
  await open(page, "/contact/");
  await write(page, "ines@example.com");
  await letter(page).getByLabel("Budget").selectOption("I don’t know yet");
  await letter(page).getByRole("button", { name: "Send the letter" }).click();
  await expect(page.locator("main")).toContainText("I have your letter");
  await expect(page.locator("main")).toContainText("This is a sample, and nothing was sent.");
  await expect(page.locator("main")).toContainText(site.reply);
});

test("a letter that nobody answers stays, and can go as a mail", async ({ page }) => {
  await open(page, "/contact/");
  await write(page, "offline@example.com");
  await letter(page).getByRole("button", { name: "Send the letter" }).click();
  await expect(letter(page)).toContainText("Your message wasn't sent.");
  const mail = letter(page).locator('a[href^="mailto:"]');
  await expect(mail).toHaveAttribute("href", new RegExp(`^mailto:${site.email}\\?.*door`));
  await expect(letter(page).getByLabel("Your letter")).toHaveValue(/door that sticks/);
});

test("a letter that was begun is still there after a reload", async ({ page }) => {
  await open(page, "/contact/");
  await write(page, "ines@example.com");
  await page.reload();
  await expect(letter(page).getByLabel("Your letter")).toHaveValue(/door that sticks/);
});

test("without scripts there is an address to write to, and no form that would lose a letter", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await openTemplate(page, { id, show: "/contact/" }, { scripts: false });
  await expect(page.locator("main form")).toBeHidden();
  const instead = page.locator("main p", { hasText: "script" });
  await expect(instead.getByRole("link")).toHaveAttribute("href", `mailto:${site.email}`);
  await expect(page.locator("header button")).toBeHidden();
  await context.close();
});

test("keeps on the device what the privacy notice names, for as long as it says", async ({
  page,
}) => {
  await open(page, "/contact/");
  await page.locator("header button").click();
  await write(page, "ines@example.com");
  await expect
    .poll(() => page.evaluate(() => Object.values(sessionStorage).join()))
    .toContain("door that sticks");
  const kept = await page.evaluate(() => ({
    cookies: document.cookie,
    forGood: Object.values(localStorage),
  }));
  expect(kept.cookies).toBe("");
  expect(kept.forGood).toEqual([expect.stringMatching(/^"?(dark|light)"?$/)]);
  await open(page, "/privacy/");
  await expect(page.locator("main")).toContainText(
    "Your browser remembers whether you chose day or night. It also keeps a letter that you haven’t sent yet, until you close the tab.",
  );
});

test("says on every page that the person and the works are samples", async ({ page }) => {
  for (const show of ["/", "/work/low-water/", "/about/"]) {
    await open(page, show);
    await expect(page.locator("footer")).toContainText("the works and those they were made for");
  }
});

test("guesses which work was meant by an address with a slip in it", async ({ page }) => {
  needsBuild(id);
  const origin = await serve(page, SITE, undefined);
  const body = readFileSync(join(SITE, pathOf(id), "404.html"), "utf8");
  await page.route(/low-watr$/, (route) =>
    route.fulfill({ status: 404, contentType: "text/html; charset=utf-8", body }),
  );
  await page.goto(`${origin}${pathOf(id)}/work/low-watr`);
  await page.locator("main").getByRole("link", { name: "Low Water" }).click();
  await expect(page.locator("h1")).toHaveText("Low Water");
});
