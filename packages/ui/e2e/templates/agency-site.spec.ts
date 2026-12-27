/** What Agency promises beyond what every template does. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { repo } from "../../../../scripts/items/load.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import { name, phone, url } from "../../../../templates/agency-site/content/office.ts";
import { faultOfLink } from "../../../../templates/agency-site/lib/addresses.ts";
import { refusalOf, replyOf, timesIn } from "../../../../templates/agency-site/lib/answers.ts";
import { ContentFile } from "../../../../templates/agency-site/lib/files.ts";
import { sketchOf, strideOf } from "../../../../templates/agency-site/lib/stair.ts";
import { openTemplate, pagesOfTemplate } from "./page.ts";

const id = "agency-site";
const folder = join(repo, folderOf(id));

/** The files of a folder in content/, with what stands at their tops. */
const contentOf = (kind: string) =>
  readdirSync(join(folder, "content", kind))
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const source = readFileSync(join(folder, "content", kind, file), "utf8");
      return { id: file.replace(".md", ""), facts: new ContentFile(kind, file, source) };
    });
const projects = contentOf("projects").sort((a, b) =>
  b.facts.text("finished").localeCompare(a.facts.text("finished")),
);

/** Opens a page at a moment, and the clock goes on from there: a Monday in January 2027, at ten in Ireland. */
async function open(page: Page, show: string, time = "2027-01-11T10:00:00Z") {
  await page.clock.install({ time: new Date(time) });
  await openTemplate(page, { id, show });
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const title = (page: Page) => page.locator("h1");
const slots = (page: Page) => page.locator("[data-slot=time-slot]");
const schemas = async (page: Page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) =>
    JSON.parse(text),
  );

test("has its name, its phone number and its address on the web in one file", () => {
  const filesWith = (word: string) =>
    filesIn(repo, folderOf(id))
      .filter((path) => /\.(?:tsx?|css)$/.test(path))
      .filter((path) => {
        const text = readFileSync(join(repo, path), "utf8");
        return text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").includes(word);
      })
      .map((path) => path.slice(folderOf(id).length + 1));
  for (const word of [name, phone, new URL(url).host])
    expect(filesWith(word)).toEqual(["content/office.ts"]);
});

test.describe("a file of content", () => {
  const read = (lines: string) => new ContentFile("projects", "boat.md", lines);
  const said = (run: () => unknown) => {
    try {
      run();
    } catch (error) {
      return `${error}`;
    }
    return "nothing";
  };

  test("says in which line something is wrong", () => {
    expect(said(() => read("title: A boat"))).toContain("content/projects/boat.md:1: it begins");
    expect(said(() => read("---\ntitle: A boat\ntitle: Two\n---\n"))).toContain("boat.md:3:");
    expect(said(() => read("---\ntitle: A boat\n---\nWords.\n\n# Large\n"))).toContain(
      "boat.md:6: a heading begins with ##",
    );
    expect(said(() => read("---\ntitle: A boat\n---\n<b>Words</b>\n"))).toContain("boat.md:4:");
    const file = read("---\nfinished: 2026-06-31\nrows:\n- one\n- one | two\ntitel: A boat\n---\n");
    expect(said(() => file.day("finished"))).toContain("boat.md:2: finished: a day such as");
    expect(said(() => file.rows("rows", 2))).toContain("boat.md:4: rows: 2 parts");
    expect(said(() => file.text("title"))).toContain("title: it is missing");
    expect(said(() => file.end())).toContain('boat.md:6: nobody reads "titel"');
    expect(said(() => new ContentFile("projects", "My boat.md", "---\n---\n"))).toContain(
      "a name here is an address",
    );
  });

  test("loses nothing in silence: what it can't show, it names", () => {
    const text = (words: string) =>
      said(() => read(`---\ntitle: A boat\n---\nWords.\n\n${words}\n`));
    for (const strange of [
      "A **boat without an end",
      "A <b>boat</b>",
      "A `boat`",
      "A _boat_ of wood",
      "Look: ![A boat](boat.webp)",
      'A [boat](/work/boat "Ours")',
      "* one",
      "1. one",
      "- one\n  - two",
      "| a | b |",
      "---",
      "## A **boat**",
      "> A **boat**\n> -- Robin",
      "A ~~red~~ boat",
      "A [boat][1]",
      "A boat[^1]",
      "- [ ] a boat",
      "61&nbsp;boats",
      "A boat,\\\nand another",
    ])
      expect(text(strange), strange).toContain("boat.md:");
    for (const fine of [
      "3 \\* 4 is 12, and 2 < 3",
      "In 1986. It was wet",
      "A snake_case_name, 5 - 3, and a [boat](https://example.com/a_b_c)",
      "**A [red *boat*](/work/boat)**, and more",
      "- one\n  goes on\n- two",
      "Winder & Newel; [R&D; and more](https://example.com/?a=1&b=2)",
      "About ~5 cm",
    ])
      expect(text(fine), fine).toBe("nothing");
    expect(said(() => read("---\nhome: true\n---\n").is("home"))).toContain(
      "boat.md:2: home: yes or no",
    );
  });

  test("has facts in plain words, and a sign that isn't meant as one has a \\ before it", () => {
    const facts = (words: string) => read(`---\ntitle: ${words}\nrows:\n- one | ${words}\n---\n`);
    for (const strange of ["A **red** boat", "A *red* boat", "A [boat](/work/boat)", "A<br>boat"]) {
      expect(
        said(() => facts(strange).text("title")),
        strange,
      ).toContain("boat.md:2: title:");
      expect(
        said(() => facts(strange).rows("rows", 2)),
        strange,
      ).toContain("boat.md:4: rows:");
    }
    const file = facts("3 \\* 4, a \\| b, 2 < 3 & snake_case_name");
    expect(file.text("title")).toBe("3 * 4, a | b, 2 < 3 & snake_case_name");
    expect(file.rows("rows", 2)).toEqual([["one", "3 * 4, a | b, 2 < 3 & snake_case_name"]]);
    expect(read("---\npicture: boat.webp | A \\| B\n---\n").parts("picture")).toEqual([
      "boat.webp",
      "A | B",
    ]);
  });

  test("asks for numbers that a stair can have", () => {
    const number = (text: string) => read(`---\nsteps: ${text}\n---\n`);
    expect(number("16.8").maybeNumber("steps", { min: 2, max: 60 })).toBe(16.8);
    expect(number("21").maybeNumber("steps", { min: 1, isWhole: true })).toBe(21);
    for (const [text, limits] of [
      ["21.5", { isWhole: true }],
      ["0", { min: 1 }],
      ["168", { max: 60 }],
      ["1e9", { max: 60 }],
      ["-3", {}],
      ["0x10", {}],
      ["412,000", {}],
    ] as const)
      expect(
        said(() => number(text).maybeNumber("steps", limits)),
        text,
      ).toContain("boat.md:2:");
  });

  test("leads nowhere that isn't there", () => {
    const { blocks } = read("---\n---\n## A red boat\n");
    const isThere = (path: string) => ["/", "/services/repairs", "/boat.pdf"].includes(path);
    const faultOf = (href: string) => faultOfLink(href, isThere, blocks);
    for (const fine of [
      "/",
      "/services/repairs",
      "/services/repairs/?a=1#b",
      "/boat.pdf",
      "#a-red-boat",
      "https://example.com/a",
      "mailto:robin@example.com",
      "tel:+353209130147",
    ])
      expect(faultOf(fine), fine).toBeUndefined();
    for (const wrong of [
      "/services/repair",
      "services/repairs",
      "./repairs",
      "www.example.com",
      "//example.com",
      "https:/example.com",
      "robin@example.com",
      "javascript:alert(1)",
      "#a-boat",
    ])
      expect(faultOf(wrong), wrong).toEqual(expect.any(String));
  });

  test("may come from another machine", () => {
    const file = read("\uFEFF---\r\ntitle: 11:30, a boat\r\n---\r\nWords.\r\nMore.\r\n");
    expect(file.text("title")).toBe("11:30, a boat");
    expect(file.blocks).toHaveLength(1);
  });
});

test.describe("what a server answers", () => {
  const answer = (body: BodyInit | null, status = 200) => new Response(body, { status });

  test("is read whatever it is, and only words are taken from it", async () => {
    for (const nothing of [null, "", "null", "[]", "7", '"yes"', "<p>Thanks</p>", "{}"])
      expect(await replyOf(answer(nothing)), `${nothing}`).toEqual({});
    const whole = {
      href: "https://example.com/1",
      errors: { email: "Another one?" },
      message: "No.",
    };
    expect(await replyOf(answer(JSON.stringify(whole)))).toEqual(whole);
    const odd = '{"href": 7, "errors": {"email": null, "name": ""}, "message": {"text": "No."}}';
    expect(await replyOf(answer(odd))).toEqual({});
  });

  test("is a no, also when it says no word about it", async () => {
    for (const mute of ["", "null", "{}", '{"errors": {}}', '{"message": ""}'])
      expect(refusalOf(await replyOf(answer(mute, 422)), "No, and no reason.")).toEqual({
        message: "No, and no reason.",
      });
    expect(refusalOf({ errors: { email: "Another one?" } }, "No.")).toEqual({
      errors: { email: "Another one?" },
    });
  });

  test("is no list of free times, unless every one of them is a moment", () => {
    expect(timesIn(["2027-01-12T14:00:00Z", "2027-01-12T14:30+01:00"])).toHaveLength(2);
    expect(timesIn([])).toEqual([]);
    for (const wrong of [null, {}, { times: [] }, "", [null], ["soon"], ["2027-01-12T14:00"]])
      expect(() => timesIn(wrong), JSON.stringify(wrong)).toThrow();
  });
});

test("a sketch keeps to the stride, whatever the room", () => {
  for (let height = 220; height <= 400; height += 1) {
    for (const room of [200, 460, 700]) {
      const sketch = sketchOf(height, room);
      expect(sketch.steps * sketch.rise).toBeCloseTo(height);
      expect(sketch.rise).toBeGreaterThanOrEqual(15);
      expect(sketch.rise).toBeLessThanOrEqual(19);
      expect(strideOf(sketch)).toBeCloseTo(63);
      expect(sketch.fits).toBe(sketch.length <= room);
    }
  }
});

test("each file has its page, and a draft would have none", () => {
  const pages = pagesOfTemplate(id);
  for (const [kind, path] of [
    ["projects", "work"],
    ["services", "services"],
    ["jobs", "jobs"],
  ] as const) {
    const own = pages.filter((page) => new RegExp(`^/${path}/.+/$`).test(page));
    expect(own).toEqual(contentOf(kind).map((each) => `/${path}/${each.id}/`));
  }
});

test.describe("the first page", () => {
  test("stops the marks that glide, and lets them go on", async ({ page }) => {
    await open(page, "/");
    const row = page.getByRole("list", { name: "They go up and down on our work every day" });
    const running = () =>
      row.evaluate(
        (each) =>
          each.getAnimations({ subtree: true }).filter(({ playState }) => playState === "running")
            .length,
      );
    await row.scrollIntoViewIfNeeded();
    await expect.poll(running).toBeGreaterThan(0);
    await button(page, "Stop the moving marks").click();
    await expect.poll(running).toBe(0);
    await button(page, "Let the marks move again").click();
    await expect.poll(running).toBeGreaterThan(0);
  });

  test("lets its full stop come down once, and never for those who want no motion", async ({
    page,
  }) => {
    const balls = () =>
      page.locator("h1").evaluate((each) =>
        each
          .getAnimations({ subtree: true })
          .map((one) => ("animationName" in one ? one.animationName : ""))
          .filter((one) => `${one}`.startsWith("ball")),
      );
    await openTemplate(page, { id, show: "/" });
    await expect(title(page)).toHaveText("We only build stairs.");
    await expect.poll(balls).toEqual([]);
    await expect(page.locator(".stair-stop")).toBeVisible();
    for (const ball of await page.locator(".stair-ball").all()) await expect(ball).toBeHidden();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    expect(await balls()).toEqual([]);
    await expect(page.locator(".stair-stop")).toBeVisible();
  });

  test("names every stair of its drawing, the highest first", async ({ page }) => {
    await open(page, "/");
    const part = page.locator("section", {
      has: page.getByRole("heading", { name: "All of them, at one scale" }),
    });
    const heights = projects
      .map(({ facts }) => ({
        name: facts.text("name"),
        height: Number(facts.text("steps")) * Number(facts.text("rise")),
      }))
      .sort((a, b) => b.height - a.height);
    const rows = part.getByRole("listitem");
    await expect(rows).toHaveCount(heights.length);
    for (const [at, { name }] of heights.entries()) await expect(rows.nth(at)).toContainText(name);
    await rows.last().getByRole("link").click();
    await expect(page).toHaveURL(/\/work\/between-roofs\/$/);
  });
});

test("whoever comes to the open workshop says so in a mail, and not in the booking of a talk", async ({
  page,
}) => {
  await open(page, "/");
  await expect(page.getByRole("link", { name: "Say that you are coming" })).toHaveAttribute(
    "href",
    /^mailto:.+\?subject=.+/,
  );
});

test("nobody has worked on a stair before they came", () => {
  // Femi is in the second year of learning.
  const began = projects.filter(({ facts }) => facts.text("finished") < "2025-06");
  for (const { id: own, facts } of began) {
    const [, by = ""] = facts.rows("facts", 2).find(([term]) => term === "From us") ?? [];
    expect(by, own).not.toContain("Femi");
  }
});

test("the kinds of work stand in the address, and a page that is loaded again keeps them", async ({
  page,
}) => {
  await open(page, "/work/");
  const shown = page.locator("main h3");
  await expect(shown).toHaveText(projects.map(({ facts }) => facts.text("name")));
  await page.getByRole("radio", { name: "Homes" }).check();
  await expect(page).toHaveURL(/\?kind=Homes$/);
  await expect(shown).toHaveCount(2);
  await page.reload();
  await expect(shown).toHaveCount(2);
  await page.getByRole("radio", { name: "All" }).check();
  await expect(shown).toHaveCount(projects.length);
  await expect(page).toHaveURL(/\/work\/$/);
});

test.describe("the page of a project", () => {
  test("begins with what came of it, and leads through all the others", async ({ page }) => {
    const [first] = projects;
    await open(page, `/work/${first?.id}/`);
    const seen: string[] = [];
    for (const { id: own, facts } of projects) {
      await expect(page).toHaveURL(new RegExp(`/work/${own}/$`));
      await expect(title(page)).toHaveText(facts.text("title"));
      seen.push(own);
      const [value = ""] = facts.rows("results", 3)[0] ?? [];
      const result = page.locator("main dl").first();
      await expect(result).toContainText(value);
      const text = page.getByRole("heading", { name: "How it began" });
      const [a, b] = [await result.boundingBox(), await text.boundingBox()];
      expect(a?.y).toBeLessThan(b?.y ?? 0);
      await page
        .locator("section", { has: page.getByRole("heading", { name: "Go on to" }) })
        .getByRole("listitem")
        .last()
        .locator("xpath=preceding-sibling::li")
        .getByRole("link")
        .click();
    }
    expect(new Set(seen).size).toBe(projects.length);
  });

  test("goes down its own stair, and the foot has counted it", async ({ page }) => {
    await open(page, "/work/beach/");
    // What CSS counts is on no element. The page of the sample has no other steps.
    const counted = await page
      .locator(".own-stair")
      .evaluate((each) => each.style.counterIncrement);
    expect(counted).toBe("steps 214 cm 3595");
    await expect(page.locator(".own-stair")).toContainText("36 m");
    await expect(page.locator(".own-stair")).toContainText("€1,925");
    await expect(page.locator(".flight, .stair-title")).toHaveCount(0);
  });
});

test("what one can work out from a stair stands beside it in whole lines", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  for (const { id: own } of projects) {
    await openTemplate(page, { id, show: `/work/${own}/` });
    const words = await page.locator(".own-stair-words > dl").boundingBox();
    expect(words?.width, own).toBeGreaterThan(280);
  }
});

test("a pixel is a centimetre wherever the foot of the page says so", async ({ page }) => {
  const sentence = page.getByText("a pixel is a centimetre");
  const seen: string[] = [];
  for (const width of [660, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const { id: own } of projects) {
      await openTemplate(page, { id, show: `/work/${own}/` });
      if (!(await sentence.isVisible())) continue;
      seen.push(own);
      const perCm = await page
        .locator(".own-stair-body > svg")
        .evaluate((svg) => (svg as SVGSVGElement).getScreenCTM()?.a);
      expect(perCm, `${own} at ${width}`).toBeCloseTo(1, 1);
    }
  }
  expect(new Set(seen)).toEqual(new Set(["house-in-a-row", "between-roofs"]));
});

test("on paper as well, the numbers of a stair stand clear of what comes before them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 718, height: 1000 });
  await open(page, "/work/beach/");
  await page.emulateMedia({ media: "print" });
  const room = await page.getByRole("heading", { name: "214 steps", exact: true }).evaluate((h) => {
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const top = h.getBoundingClientRect().top;
    let last = 0;
    for (let text = texts.nextNode(); text && !h.contains(text); text = texts.nextNode()) {
      if (!text.parentElement?.checkVisibility() || !text.textContent?.trim()) continue;
      range.selectNodeContents(text);
      last = Math.max(last, range.getBoundingClientRect().bottom);
    }
    return top - last;
  });
  expect(room).toBeGreaterThan(24);
});

test.describe("the drawing board", () => {
  test("draws with the keys alone, and the stair goes along to the talk", async ({ page }) => {
    await open(page, "/services/stairs-in-houses/");
    const height = page.getByRole("slider", { name: "From floor to floor" });
    const room = page.getByRole("slider", { name: "Room along the wall" });
    const board = page.locator("section", { has: height });
    await expect(board).toContainText("It runs straight");
    await height.focus();
    await page.keyboard.press("End");
    await expect(height).toHaveValue("4");
    await expect(board).toContainText("23");
    await room.focus();
    await page.keyboard.press("Home");
    await expect(board).toContainText("so it has to turn");
    await board.getByRole("link", { name: "Take it along to a talk" }).click();
    await expect(page).toHaveURL(/\/contact\/?\?stair=400-200$/);
    await expect(page.locator("main")).toContainText("A stair 400 cm high, with 200 cm of room");
    await button(page, "Leave it out").click();
    await expect(page).toHaveURL(/\/contact\/$/);
    await expect(page.locator("main")).not.toContainText("A stair 400 cm high");
  });

  for (const nonsense of ["about=hats", "stair=9-9", "stair=999-999", "about=__proto__"]) {
    test(`a talk about ?${nonsense} is a talk like any other`, async ({ page }) => {
      await open(page, `/contact/?${nonsense}`);
      await expect(slots(page).first()).toBeVisible();
      await expect(page.getByText("This goes along with it")).toHaveCount(0);
    });
  }
});

test.describe("a talk", () => {
  async function toForm(page: Page, email: string) {
    await open(page, "/contact/?about=repairs");
    await expect(page.getByText("This goes along with it: One bad step")).toBeVisible();
    await slots(page).first().click();
    await button(page, "Next").click();
    await page.getByLabel("Name").fill("Robin");
    await page.getByLabel("Email address").fill(email);
  }

  for (const [zone, clock, offset] of [
    ["America/Los_Angeles", "Los Angeles", -8],
    ["Asia/Tokyo", "Tokyo", 9],
  ] as const) {
    test.describe(`from ${zone}`, () => {
      test.use({ timezoneId: zone });
      test("is offered by the visitor's own clock, and says the office's too", async ({ page }) => {
        await open(page, "/contact/");
        await expect(slots(page).first()).toBeVisible();
        const [first = ""] = await slots(page).first().locator("time, span").allTextContents();
        await slots(page).first().click();
        await button(page, "Next").click();
        const line = page.getByText(new RegExp(`^${clock} time .* in Ardlacken$`));
        await expect(line).toBeVisible();
        const office = /(\d\d):(\d\d) in Ardlacken/.exec((await line.textContent()) ?? "") ?? [];
        const own = /(\d\d):(\d\d)/.exec(first) ?? [];
        expect((Number(office[1]) + offset + 24) % 24).toBe(Number(own[1]) % 24);
        // Nobody at the office is asked to be there at night.
        expect(Number(office[1])).toBeGreaterThanOrEqual(9);
        expect(Number(office[1])).toBeLessThan(17);
      });
    });
  }

  test("is booked, says that it is a sample, and is free no more", async ({ page }) => {
    await open(page, "/contact/");
    const first = slots(page).first();
    await first.click();
    const time = (await first.textContent()) ?? "";
    const day = await page.locator("[data-slot=appointment-picker-heading]").textContent();
    await button(page, "Next").click();
    await page.getByLabel("Name").fill("Robin");
    await page.getByLabel("Email address").fill("robin@example.com");
    await button(page, "Book this time").click();
    const booked = page.getByRole("heading", { name: "This would be booked now" });
    await expect(booked).toBeFocused();
    await expect(booked).toBeInViewport({ ratio: 1 });
    await expect(page.locator("main")).toContainText("no email goes to robin@example.com");
    await page.reload();
    await expect(slots(page).first()).toBeVisible();
    if ((await page.locator("[data-slot=appointment-picker-heading]").textContent()) === day)
      await expect(slots(page).first()).not.toHaveText(time);
  });

  test("that is refused says why, beside the field", async ({ page }) => {
    await toForm(page, "refused@example.com");
    await button(page, "Book this time").click();
    await expect(page.getByLabel("Email address")).toHaveAccessibleDescription(/doesn't reach/);
    await expect(page.getByLabel("Name")).toHaveValue("Robin");
  });

  test("whose time is gone offers others, and keeps what was written", async ({ page }) => {
    await toForm(page, "taken@example.com");
    await button(page, "Book this time").click();
    await expect(page.getByText(/was taken a moment ago/).first()).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveValue("Robin");
  });

  for (const [email, wait] of [
    ["offline@example.com", 1_000],
    ["never@example.com", 31_000],
  ] as const) {
    test(`without an answer (${email}) claims neither the one nor the other`, async ({ page }) => {
      await toForm(page, email);
      await button(page, "Book this time").click();
      await page.clock.runFor(wait);
      await expect(page.getByText(/we can't say whether it is booked/).first()).toBeVisible();
      await expect(page.getByLabel("Name")).toHaveValue("Robin");
    });
  }
});

test.describe("an application", () => {
  const files = (page: Page) => page.locator("#apply input[type=file]");
  const send = (page: Page) => button(page, "Send the application");
  async function fill(page: Page, email = "robin@example.com") {
    await page.getByLabel("Name", { exact: true }).fill("Robin");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel(/^What have you made/).fill("A gate that shuts by itself.");
    await page.getByLabel(/^From when/).fill("In April");
  }

  test("is short, and says what is missing before it goes", async ({ page }) => {
    await open(page, "/jobs/stair-joiner/");
    await expect(page.locator("#apply").getByRole("textbox")).toHaveCount(6);
    await send(page).click();
    await expect(page.locator("#apply")).toContainText("Enter your name.");
    await expect(page.locator("#apply")).toContainText("No answer yet: What have you made");
  });

  test("keeps what somebody wrote before the page woke up, and sends it", async ({ page }) => {
    await open(page, "/contact/");
    let wake = () => {};
    const awake = new Promise<void>((done) => {
      wake = done;
    });
    await page.route("**/*.js", async (route) => {
      await awake;
      await route.fallback();
    });
    await page.goto(new URL("../jobs/stair-joiner/", page.url()).href, { waitUntil: "commit" });
    await fill(page);
    wake();
    await page.waitForFunction(() => {
      const form = document.querySelector("#apply form");
      return form && Object.keys(form).some((key) => key.startsWith("__reactFiber$"));
    });
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Robin");
    await expect(page.getByLabel(/^What have you made/)).toHaveValue(/gate/);
    await send(page).click();
    await expect(page.getByRole("heading", { name: "This would have arrived now" })).toBeVisible();
  });

  test("refuses files that are too large, of another kind or too many", async ({ page }) => {
    await open(page, "/jobs/stair-joiner/");
    const file = (name: string, mimeType: string, size = 10) => ({
      name,
      mimeType,
      buffer: Buffer.alloc(size),
    });
    await files(page).setInputFiles([
      file("gate.pdf", "application/pdf"),
      file("huge.pdf", "application/pdf", 10_000_001),
      file("run.exe", "application/octet-stream"),
    ]);
    const list = page.locator("#apply");
    await expect(list.getByText("gate.pdf", { exact: true })).toBeVisible();
    await fill(page);
    await send(page).click();
    await expect(page.getByRole("heading", { name: "This would have arrived now" })).toBeVisible();
    await expect(list).toContainText("gate.pdf");
    await expect(list).not.toContainText("huge.pdf");
    await expect(list).not.toContainText("run.exe");
    await expect(list).toContainText("nobody gets to read it");
  });

  test("that is refused, or comes too late, says so and keeps everything", async ({ page }) => {
    await open(page, "/jobs/stair-joiner/");
    await fill(page, "refused@example.com");
    await send(page).click();
    await expect(page.getByLabel("Email", { exact: true })).toHaveAccessibleDescription(
      /doesn't reach/,
    );
    // The list of faults holds the focus for a moment, until a key or the pointer says where it goes.
    await page.getByLabel("Email", { exact: true }).click();
    await page.getByLabel("Email", { exact: true }).fill("gone@example.com");
    await send(page).click();
    await expect(page.getByText(/This job was given away a moment ago/).first()).toBeVisible();
    await expect(page.getByLabel(/^What have you made/)).toHaveValue(/gate/);
  });

  test("without an answer says that nobody knows, and lets one stop waiting", async ({ page }) => {
    await open(page, "/jobs/stair-joiner/");
    await fill(page, "never@example.com");
    await send(page).click();
    await page.clock.runFor(9_000);
    await expect(page.getByText(/Still on its way/).first()).toBeVisible();
    await button(page, "Stop").click();
    await expect(page.getByText(/nobody knows whether your application/).first()).toBeVisible();
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Robin");
  });

  test("for a job that is over isn't possible, and the page names the others", async ({ page }) => {
    await open(page, "/people/#jobs");
    const places = page.locator("#jobs");
    await expect(places.getByRole("link", { name: /Stair joiner/ })).toBeVisible();
    await expect(places.getByRole("link", { name: /Site lead/ })).toHaveCount(0);
    await open(page, "/jobs/site-lead/");
    await expect(page.getByRole("heading", { name: "This job is no longer free" })).toBeVisible();
    await expect(page.locator("#apply")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Apply" })).toHaveCount(0);
    await page.getByRole("link", { name: "Stair joiner" }).click();
    await expect(title(page)).toHaveText("Stair joiner");
  });
});

test("search engines hear of the office, and of no job that doesn't exist", async ({ page }) => {
  await openTemplate(page, { id, show: "/" });
  const [office] = await schemas(page);
  expect(office).toMatchObject({
    "@type": "ProfessionalService",
    name,
    url,
    telephone: phone,
    address: { "@type": "PostalAddress", addressCountry: "IE" },
  });
  await openTemplate(page, { id, show: "/work/beach/" });
  expect(await schemas(page)).toMatchObject([
    { "@type": "BreadcrumbList", itemListElement: [{ item: `${url}/templates/${id}/work` }, {}] },
  ]);
  await openTemplate(page, { id, show: "/jobs/stair-joiner/" });
  expect(await schemas(page)).toEqual([]);
  await expect(page.locator("main").getByText("Sample", { exact: true })).toBeVisible();
});

test("without scripts one reads all of it, and learns how else to write", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const show = (path: string) => openTemplate(page, { id, show: path }, { scripts: false });
  await show("/");
  await expect(title(page)).toBeVisible();
  await expect(page.getByRole("link", { name: "Services" }).first()).toBeVisible();
  await show("/work/");
  await expect(page.locator("main h3")).toHaveCount(projects.length);
  await show("/services/");
  await expect(page.getByText("An example: a storey of 2.73 m")).toBeVisible();
  await expect(page.getByRole("slider").first()).toBeHidden();
  await show("/contact/");
  await expect(page.locator("main").getByRole("link", { name: phone }).first()).toBeVisible();
  await expect(page.getByText("61 Rope Lane").first()).toBeVisible();
  await show("/jobs/stair-joiner/");
  await expect(page.getByText(/The form needs JavaScript/)).toBeVisible();
  await expect(page.locator("#apply").getByRole("link", { name: /@/ })).toBeVisible();
  await context.close();
});

test("nobody on a step covers a word, and the edge of the page cuts nobody", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const show of ["/", "/services/", "/people/", "/jobs/site-lead/", "/contact/"]) {
      await openTemplate(page, { id, show });
      const covered = await page.evaluate(() => {
        const people = [...document.querySelectorAll(".somebody")].map((each) =>
          each.getBoundingClientRect(),
        );
        return [...document.querySelectorAll("main :is(h1, h2, h3, p, a, dd, dt, li, button)")]
          .filter((each) => !each.closest("[aria-hidden=true]") && each.textContent?.trim())
          .flatMap((each) => {
            const range = document.createRange();
            range.selectNodeContents(each);
            const boxes = [...range.getClientRects()].filter(({ width }) => width > 1);
            const isUnder = boxes.some((box) =>
              people.some(
                (one) =>
                  box.left < one.right &&
                  box.right > one.left &&
                  box.top < one.bottom &&
                  box.bottom > one.top,
              ),
            );
            return isUnder ? [each.textContent?.trim().slice(0, 40)] : [];
          });
      });
      expect(covered, `${show} at ${width}`).toEqual([]);
      const cut = await page
        .locator(".somebody, .people-stair img")
        .evaluateAll(
          (all, right) =>
            all
              .map((each) => each.getBoundingClientRect())
              .filter((box) => box.width && (box.left < 0 || box.right > right)).length,
          width,
        );
      expect(cut, `${show} at ${width}`).toBe(0);
    }
  }
});

test("read from right to left, all words keep off the edge of the page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const show of ["/", "/services/", "/work/beach/", "/people/", "/jobs/site-lead/"]) {
      await openTemplate(page, { id, show });
      await page.evaluate(() => {
        document.documentElement.dir = "rtl";
      });
      const cut = await page.evaluate((right) => {
        const cut: string[] = [];
        const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (texts.nextNode()) {
          const { currentNode: text } = texts;
          const around = text.parentElement;
          if (!text.textContent?.trim() || !around?.checkVisibility()) continue;
          if (around.closest("[aria-hidden=true], .sr-only, [data-slot^=marquee]")) continue;
          const range = document.createRange();
          range.selectNodeContents(text);
          for (const box of range.getClientRects())
            if (box.width > 1 && (box.left < 8 || box.right > right - 8))
              cut.push(text.textContent.trim().slice(0, 40));
        }
        return cut;
      }, width);
      expect(cut, `${show} at ${width}`).toEqual([]);
    }
  }
});
/** What is drawn from one ground down to the next, how high a step of it is at most, and on which pages. */
const drawn = [
  [".flight", 17, ["/", "/work/", "/services/", "/people/", "/contact/"]],
  [".own-stair-body", 17, ["/work/beach/", "/work/water-tower/"]],
  [".people-stair-steps", 34, ["/people/"]],
  [".stair-title", 110, ["/", "/services/stairs-in-houses/"]],
] as const;
/** What of it is no ground. */
const NO_GROUND = `.somebody, .people-stair-steps :is(img, p), .people-stair-title, .stair-line > *, .in-the-air,
  .own-stair g, .own-stair-words`;

/** The two grounds of a picture as a and b, line by line from its top to its foot, and what is neither as "-". */
async function linesOf(picture: Buffer): Promise<string[]> {
  const { data, info } = await sharp(picture)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const counts = new Map<number, number>();
  for (let at = 0; at < data.length; at += 3) {
    const colour = data.readUIntBE(at, 3);
    counts.set(colour, (counts.get(colour) ?? 0) + 1);
  }
  const partsOf = (colour = 0) => [colour >> 16, (colour >> 8) & 255, colour & 255];
  const [a = [], b = []] = [...counts]
    .sort((one, two) => two[1] - one[1])
    .map(([colour]) => partsOf(colour));
  const is = (ground: number[], at: number) =>
    ground.every((part, nth) => Math.abs(part - (data[at + nth] ?? 0)) < 5);
  // Where a point of the page is no whole number of them, the outermost lines of a picture are cut.
  return Array.from({ length: info.width - 1 }, (_, x) =>
    Array.from({ length: info.height - 2 }, (_, y) => {
      const at = ((y + 1) * info.width + x) * 3;
      return is(a, at) ? "a" : is(b, at) ? "b" : "-";
    }).join(""),
  );
}

for (const [width, scale] of [
  [360, 3],
  [412, 2.625],
  [768, 2],
  [1366, 1.25],
] as const) {
  test(`no ground shows through another at ${width} pixels, ${scale} to one`, async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      deviceScaleFactor: scale,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const faults: string[] = [];
    // One goes over into the other once. Where the edge of a step falls between two lines of the screen, it is neither
    // for as long as that step is high.
    for (const [shape, step, paths] of drawn) {
      const edge = `-{0,${Math.ceil((step + 1) * scale)}}`;
      const isWhole = new RegExp(`^(?:a*${edge}b*|b*${edge}a*)$`);
      for (const show of paths) {
        await openTemplate(page, { id, show });
        await page.addStyleTag({ content: `${NO_GROUND} { visibility: hidden !important }` });
        for (const [at, each] of (await page.locator(shape).all()).entries()) {
          await each.evaluate((one) => scrollBy(0, one.getBoundingClientRect().top - 100));
          const { y, height } = await each.evaluate((one) => {
            const { top, height } = one.getBoundingClientRect();
            // With a little of what comes next, which has the same ground.
            return { y: Math.ceil(top), height: Math.floor(height) + 3 };
          });
          const lines = await linesOf(await page.screenshot({ clip: { x: 0, y, width, height } }));
          const broken = lines.flatMap((line, x) => (isWhole.test(line) ? [] : [{ line, x }]));
          if (broken[0]) {
            const line = broken[0].line.replace(/(.)\1*/g, (run, one) => `${one}${run.length} `);
            faults.push(
              `${shape} ${at + 1} on ${show}: ${broken.length} from ${broken[0].x}: ${line}`,
            );
          }
        }
      }
    }
    expect(faults).toEqual([]);
    await context.close();
  });
}

test("the tails of a title are seen on the ground below it too", async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await openTemplate(page, { id, show: "/work/" });
    // "what we got wrong": two of its letters reach into the ink.
    const words = page.locator(".stair-line > span").last();
    const { x, y, w, tail } = await words.evaluate((each) => {
      const { left, bottom, width } = each.getBoundingClientRect();
      const tail = Number.parseFloat(getComputedStyle(each).fontSize) * 0.17;
      return { x: left, y: bottom - tail, w: width, tail };
    });
    const clip = { x, y: Math.ceil(y) + 1, width: w, height: Math.floor(tail) - 1 };
    const { channels } = await sharp(await page.screenshot({ clip }))
      .greyscale()
      .stats();
    expect(channels[0]?.max, `at ${width}`).toBeGreaterThan(200);
  }
});

test("what comes next cuts no tail of a title", async ({ page }) => {
  for (const width of [390, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const show of ["/", "/work/", "/services/"]) {
      await openTemplate(page, { id, show }, { mode: "dark" });
      const y = await page.locator(".stair-room").evaluate((room) => {
        for (const each of room.querySelectorAll(".stair-line > span")) each.textContent = "gypsy";
        for (const each of room.querySelectorAll("img")) each.remove();
        return room.getBoundingClientRect().bottom;
      });
      const clip = { x: 0, y: Math.floor(y) - 2, width, height: 1 };
      const { channels } = await sharp(await page.screenshot({ clip })).stats();
      expect(Math.max(...channels.map(({ stdev }) => stdev)), `${show} at ${width}`).toBe(0);
    }
  }
});

test("the picture above the steps goes no higher than the title, also with three steps", async ({
  page,
}) => {
  for (const width of [960, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await openTemplate(page, { id, show: "/" });
    for (const lines of [4, 3]) {
      const over = await page.locator(".stair-title").evaluate((title, lines) => {
        const all = [...title.querySelectorAll<HTMLElement>(".stair-line")];
        for (const each of all.slice(lines)) each.remove();
        title.parentElement?.style.setProperty("--lines", `${lines}`);
        const picture = title.parentElement?.querySelector("img")?.getBoundingClientRect();
        return title.getBoundingClientRect().top - (picture?.top ?? 0);
      }, lines);
      expect(over, `${lines} steps at ${width}`).toBeLessThan(24);
    }
  }
});
