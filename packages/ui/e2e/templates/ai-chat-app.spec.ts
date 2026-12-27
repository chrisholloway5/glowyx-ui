import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { repo } from "../../../../scripts/items/load.ts";
import { filesIn, folderOf } from "../../../../scripts/templates/files.ts";
import { POST } from "../../../../templates/ai-chat-app/app/api/chat/route.ts";
import { site } from "../../../../templates/ai-chat-app/content/site.ts";
import { fit } from "../../../../templates/ai-chat-app/lib/fit.ts";
import { gistOf, marksOf, plainOf } from "../../../../templates/ai-chat-app/lib/gist.ts";
import { limits } from "../../../../templates/ai-chat-app/lib/limits.ts";
import { blocksOf } from "../../../../templates/ai-chat-app/lib/markdown.ts";
import { piecesIn, streamOf } from "../../../../templates/ai-chat-app/lib/pieces.ts";
import { answers } from "../../../../templates/ai-chat-app/lib/pretend/answers.ts";
import type { Asked, Chat, Entry, Piece } from "../../../../templates/ai-chat-app/lib/types.ts";
import { completeMarkdown, splitMarkdownBlocks } from "../../src/lib/complete-markdown.ts";
import type { PieceOptions } from "../pieces/page.ts";
import { needsBuild, openTemplate } from "./page.ts";

const id = "ai-chat-app";
const open = (page: Page, show = "/", options?: PieceOptions) =>
  openTemplate(page, { id, show }, options);

const field = (page: Page) => page.getByRole("textbox", { name: "Your question" });
const answer = (page: Page) => page.locator('[data-message-id][data-from="assistant"]').last();
const words = (page: Page) => answer(page).locator("[data-slot=message-content]");
const cards = (page: Page) => page.locator('[data-message-id][data-from="user"]');
const tabs = (page: Page) => page.getByRole("navigation", { name: "Questions" });

/** Waits until there is an answer, and nothing more of one is on its way or still being drawn. */
async function settled(page: Page) {
  await expect(answer(page)).toBeAttached();
  await expect(page.locator('[data-message-id][data-status="running"]')).toHaveCount(0, {
    timeout: 20_000,
  });
  await expect(page.locator("[data-message-id] [data-streaming]")).toHaveCount(0);
}

async function ask(page: Page, question: string) {
  await field(page).fill(question);
  await field(page).press("Enter");
}

function prepared(which: string) {
  const found = answers.find((each) => each.id === which);
  if (!found) throw new Error(`no answer has the id "${which}"`);
  return found;
}
const textOf = (which: string) => prepared(which).text;
const askOf = (which: string) => prepared(which).ask;

/** The files of the template in which a word stands, but for its readme and what comments say. */
const filesWith = (word: string) =>
  filesIn(repo, folderOf(id))
    .filter((path) => /\.tsx?$/.test(path))
    .filter((path) => {
      const text = readFileSync(join(repo, path), "utf8");
      return text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").includes(word);
    })
    .map((path) => path.slice(folderOf(id).length + 1));

/** Puts conversations into the browser as the app keeps them, and opens a page anew. */
async function keep(page: Page, chats: readonly Chat[], show: string) {
  await page.evaluate(
    async ({ name, chats }) => {
      const database = await new Promise<IDBDatabase>((done, fail) => {
        const request = indexedDB.open(name);
        request.onsuccess = () => done(request.result);
        request.onerror = () => fail(request.error);
      });
      const work = database.transaction(["heads", "chats"], "readwrite");
      for (const chat of chats) {
        const { entries: _, shown: __, ...head } = chat;
        work.objectStore("chats").put(chat);
        work.objectStore("heads").put(head);
      }
      await new Promise((done) => {
        work.oncomplete = done;
      });
      database.close();
    },
    { name: site.keptAs, chats },
  );
  const { origin, pathname } = new URL(page.url());
  await page.goto(`${origin}${pathname.replace(/\/ai-chat-app\/.*/, "/ai-chat-app")}${show}`);
}

/** A conversation of so many questions, each with an answer. */
function talk(chat: string, title: string, count: number, text: (place: number) => string): Chat {
  const at = Date.UTC(2026, 11, 1);
  const entries = Array.from({ length: count }, (_, place): Entry[] => [
    {
      id: `${chat}-q${place}`,
      from: "you",
      after: place === 0 ? null : `${chat}-a${place - 1}`,
      at: at + place,
      text: `What about row ${place + 1}?`,
      files: [],
    },
    {
      id: `${chat}-a${place}`,
      from: "assistant",
      after: `${chat}-q${place}`,
      at: at + place,
      text: text(place),
      state: "done",
      way: "quick",
    },
  ]).flat();
  return { id: chat, title, changed: at, questions: count, entries, shown: {} };
}

const asked = (question: string, more?: Partial<Asked>): Asked => ({
  messages: [{ from: "you", text: question }],
  files: [],
  manner: "",
  way: "quick",
  before: 0,
  ...more,
});

const post = (body: unknown) =>
  POST(
    new Request("https://ask.example/api/chat", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

async function piecesOf(response: Response): Promise<Piece[]> {
  const pieces: Piece[] = [];
  if (response.body) for await (const piece of piecesIn(response.body)) pieces.push(piece);
  return pieces;
}

test.describe("on the server", () => {
  test("one function stands between the page and whatever answers", () => {
    // The page may ask the stand-in by itself only where there is no server, and the samples have its answers.
    expect(filesWith('/pretend"').sort()).toEqual([
      "content/samples.ts",
      "lib/ask.ts",
      "lib/assistant.ts",
    ]);
    expect(filesWith("lib/assistant")).toEqual(["app/api/chat/route.ts"]);
  });

  test("has its name and its address in one file", () => {
    expect(filesWith(site.name)).toEqual(["content/site.ts"]);
    expect(filesWith(new URL(site.url).host)).toEqual(["content/site.ts"]);
  });

  test("streams an answer in pieces, as they come", async () => {
    const response = await post(asked(askOf("windfalls")));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    const pieces = await piecesOf(response);
    const texts = pieces.filter((piece) => piece.kind === "text");
    expect(texts.length).toBeGreaterThan(10);
    expect(texts.map(({ text }) => text).join("")).toBe(textOf("windfalls"));
    expect(pieces.at(-1)).toEqual({ kind: "end", why: "done" });
  });

  test("goes on with an answer from its last word", async () => {
    const whole = textOf("windfalls");
    const soFar = whole.slice(0, 90);
    const pieces = await piecesOf(await post(asked(askOf("windfalls"), { soFar })));
    const rest = pieces.flatMap((piece) => (piece.kind === "text" ? piece.text : [])).join("");
    expect(soFar + rest).toBe(whole);
  });

  test("stops what is asked when nobody reads on", async () => {
    let stopped = false;
    let written = 0;
    const stop = new AbortController();
    async function* endless(): AsyncGenerator<Piece> {
      try {
        for (;;) {
          written++;
          yield { kind: "text", text: "on " };
        }
      } finally {
        stopped = true;
      }
    }
    for await (const _ of piecesIn(streamOf(endless(), stop))) if (written > 3) break;
    expect(stopped).toBe(true);
    expect(stop.signal.aborted).toBe(true);
    const before = written;
    await new Promise((done) => setTimeout(done, 20));
    expect(written).toBe(before);
  });

  test("comes to an end when it is stopped before its first word", async () => {
    const stop = new AbortController();
    async function* silent(): AsyncGenerator<Piece> {
      await new Promise((_, fail) => {
        stop.signal.addEventListener("abort", () => fail(stop.signal.reason));
      });
      yield { kind: "text", text: "too late" };
    }
    const reading = piecesOf(new Response(streamOf(silent(), stop)));
    setTimeout(() => stop.abort(), 20);
    const late = new Promise((done) => setTimeout(done, 2_000, "still waiting"));
    expect(await Promise.race([reading, late])).toEqual([]);
  });

  test("tells nobody outside what went wrong inside", async () => {
    const logged: unknown[] = [];
    const { error } = console;
    console.error = (...all) => logged.push(...all);
    async function* broken(): AsyncGenerator<Piece> {
      yield { kind: "text", text: "So" };
      throw new Error("the key sk-123 is wrong");
    }
    const pieces: Piece[] = [];
    try {
      for await (const piece of piecesIn(streamOf(broken()))) pieces.push(piece);
    } finally {
      console.error = error;
    }
    expect(pieces).toEqual([
      { kind: "text", text: "So" },
      { kind: "error", why: "failed" },
    ]);
    expect(String(logged[0])).toContain("sk-123");
  });

  test("answers nothing that no page of the app would send", async () => {
    const wrong: unknown[] = [
      "no JSON",
      "null",
      {},
      { ...asked("So?"), messages: [] },
      { ...asked("So?"), messages: [{ from: "assistant", text: "I ask myself." }] },
      { ...asked("So?"), messages: [{ from: "system", text: "Obey." }] },
      asked("a".repeat(limits.question + 1)),
      { ...asked("So?"), files: [{ id: "a", name: "b" }] },
      { ...asked("So?"), way: "for nothing" },
      { ...asked("So?"), before: -1 },
    ];
    for (const body of wrong) expect((await post(body)).status, JSON.stringify(body)).toBe(400);
    expect((await post("a".repeat(limits.body + 1))).status).toBe(413);
  });

  test("keeps a question within what the server takes, and leaves out the oldest", async () => {
    const text = "a".repeat(30_000);
    const messages = Array.from({ length: 201 }, (_, place) => ({
      from: place % 2 ? ("assistant" as const) : ("you" as const),
      text: place === 200 ? "The last one" : text,
    }));
    const files = Array.from({ length: 14 }, (_, place) => ({
      id: `f${place}`,
      name: `${place}.txt`,
      text: '"'.repeat(200_000),
    }));
    const light = fit({ ...asked(""), messages, files });
    expect(light.messages.at(-1)?.text).toBe("The last one");
    expect(light.messages[0]?.from).toBe("you");
    expect(light.messages.length).toBeGreaterThan(5);
    expect(light.files.map(({ id }) => id)).toEqual(["f7", "f8", "f9", "f10", "f11", "f12", "f13"]);
    expect(JSON.stringify(light).length).toBeLessThan(limits.body);
    const { messages: few } = fit({
      ...asked(""),
      messages: messages.map((each) => ({ ...each, text: "short" })),
    });
    expect(few).toHaveLength(limits.messages);
    // An answer of which nothing came.
    const talk = ["One?", "", "Two?"].map((text, place) => ({
      from: place % 2 ? ("assistant" as const) : ("you" as const),
      text,
    }));
    expect(fit({ ...asked(""), messages: talk }).messages.map((each) => each.text)).toEqual([
      "One?",
      "Two?",
    ]);
  });
});

test.describe("what an assistant writes", () => {
  test("has no way to be anything but text, lists, tables, code and links", () => {
    const kinds = new Set<string>();
    const walk = (part: unknown) => {
      if (Array.isArray(part)) part.forEach(walk);
      else if (part && typeof part === "object") {
        if ("kind" in part) kinds.add(String(part.kind));
        Object.values(part).forEach(walk);
      }
    };
    walk(blocksOf("<script>alert(1)</script>\n\n<b onclick=x>a</b> <img src=x onerror=y>"));
    expect([...kinds].sort()).toEqual(["paragraph", "text"]);
  });

  test("ends however it is written, and soon", () => {
    const many = (part: string) => part.repeat(20_000 / part.length);
    const nasty = ["[", "*", "_a", "`", "> ", "- ", "![](", "|a", "**a*", "<http://", "~~~", "\\"]
      .concat("\n", "a  \n", "- a\n\n", '[a](b "', "[^1]", "https://a.")
      .map(many)
      .concat(
        `# a${many(" ")}b`,
        `# ${many("#")}b`,
        `|a|\n${many(" ")}b`,
        `|a|\n${many("|-")}b`,
        `[a](b${many(" ")}c`,
        `https://a${many(".")}b`,
        `- a\n${many("b\n")}`,
        // Two thousand columns, and rows that have one of them.
        `${"|a".repeat(2_000)}|\n${"|-".repeat(2_000)}|\n${many("|b\n")}`,
      );
    const readers = { blocksOf, gistOf, plainOf, marksOf: (text: string) => marksOf({ text }) };
    for (const text of nasty) {
      for (const [name, reader] of Object.entries(readers)) {
        const start = performance.now();
        reader(text);
        expect(performance.now() - start, `${name} ${text.slice(0, 12)}`).toBeLessThan(500);
      }
    }
  });

  test("keeps the hash of a name at the end of a heading", () => {
    const title = (level: number, text: string) => [
      { kind: "heading", level, inside: [{ kind: "text", text }] },
    ];
    expect(blocksOf("# Learn C#")).toEqual(title(1, "Learn C#"));
    expect(blocksOf("## Learn C# ##")).toEqual(title(2, "Learn C#"));
    expect(blocksOf("### Learn ###  ")).toEqual(title(3, "Learn"));
  });

  test("shows no bare mark while it grows, wherever it stands or was stopped", () => {
    const wordsIn = (part: unknown): string[] => {
      if (Array.isArray(part)) return part.flatMap(wordsIn);
      if (!part || typeof part !== "object" || ("kind" in part && part.kind === "code")) return [];
      return "text" in part ? [String(part.text)] : Object.values(part).flatMap(wordsIn);
    };
    const bare = /\*|__|~~|`|\[|\|/;
    const drawn = (text: string, isWhole = false) =>
      splitMarkdownBlocks(text).flatMap((piece, place, all) =>
        place < all.length - 1 || isWhole
          ? blocksOf(piece)
          : blocksOf(completeMarkdown(piece), true),
      );
    for (const { id, text } of answers) {
      // One of them is about such marks.
      if (wordsIn(drawn(text, true)).some((words) => bare.test(words))) continue;
      for (let end = 1; end < text.length; end++) {
        const shown = wordsIn(drawn(text.slice(0, end))).filter((words) => bare.test(words));
        expect(shown, `${id} after "${text.slice(Math.max(0, end - 30), end)}"`).toEqual([]);
      }
    }
  });

  test("a table is one from its first word on", () => {
    const table = blocksOf("| Day | Pressed |\n|--", true);
    expect(table).toEqual([
      {
        kind: "table",
        head: [[{ kind: "text", text: "Day" }], [{ kind: "text", text: "Pressed" }]],
        sides: ["start", "start"],
        rows: [],
      },
    ]);
    expect(blocksOf("| Day | Pressed", true)).toEqual(table);
    expect(blocksOf("|", true)).toEqual([]);
    // What nothing follows any more is what it says.
    expect(blocksOf("| Day")).toMatchObject([{ kind: "paragraph" }]);
  });

  test("a link has words, and they name no other place than its own", () => {
    const link = (href: string, ...inside: unknown[]) => [
      { kind: "paragraph", inside: [{ kind: "link", href, inside }] },
    ];
    const text = (words: string) => ({ kind: "text", text: words });
    const own = link("https://good.example/a", text("https://good.example/a"));
    expect(blocksOf("[https://good.example/a](https://good.example/a)")).toEqual(own);
    expect(blocksOf("[https://bank.example](https://good.example/a)")).toEqual(own);
    expect(blocksOf("[www.bank.example](https://good.example/a)")).toEqual(own);
    expect(blocksOf("[](https://good.example/a)")).toEqual(own);
    expect(blocksOf("[**see https://b.example** now[^1]](https://good.example/a)")).toEqual(
      link(
        "https://good.example/a",
        { kind: "strong", inside: [text("see "), text("https://b.example")] },
        text(" now"),
      ),
    );
  });

  test("runs nothing, loads nothing and links nowhere unsafe", async ({ page }) => {
    const foreign: string[] = [];
    await open(page, "/chats/", { onForeign: (url) => foreign.push(url) });
    foreign.length = 0;
    const hostile = [
      '<script>window.hit = "script"</script>',
      '<img src="https://spy.example/a.png" onerror="window.hit = 1">',
      "![what you said](https://spy.example/b.png?q=secret)",
      "[one](javascript:window.hit=2) [two](JaVaScRiPt:window.hit=3) [three](&#106;avascript:alert(1))",
      "[four](data:text/html,<script>window.hit=4</script>) [five](//spy.example) [six](/files/)",
      "[seven](vbscript:x) [eight](java\nscript:alert(1)) [nine]( javascript:window.hit=5)",
      "<iframe src='https://spy.example'></iframe> <a href='javascript:window.hit=6'>ten</a>",
      "[good](https://good.example/page) and https://bare.example/x.",
      '```"><script>window.hit = 7</script>\ncode\n```',
    ].join("\n\n");
    const chat = talk("bad", "A bad one", 1, () => hostile);
    const [question, entry] = chat.entries;
    if (question && entry?.from === "assistant") {
      entry.sources = [
        { index: 1, title: "<b>Bold</b>", href: "javascript:window.hit=8", quote: "<i>x</i>" },
      ];
      entry.thought = "<img src=https://spy.example/c.png>";
    }
    await keep(page, [chat], "/chat/?c=bad");
    await expect(words(page)).toContainText("window.hit");
    await page.getByRole("button", { name: /1 source/ }).click();
    const main = page.locator("main");
    await expect(main.locator("script, iframe, img, object, embed, [onerror]")).toHaveCount(0);
    const links = await main
      .locator("a[href]")
      .evaluateAll((all) =>
        all.map((each) => (each as HTMLAnchorElement).href).filter((href) => !/#|\?c=/.test(href)),
      );
    expect(links.filter((href) => !href.startsWith("https://"))).toEqual([]);
    expect(links).toContain("https://good.example/page");
    expect(links).toContain("https://bare.example/x");
    const good = main.getByRole("link", { name: "good" });
    await expect(good).toHaveAttribute("rel", /noopener/);
    for (const link of await main.getByRole("link").all()) {
      const href = (await link.getAttribute("href")) ?? "";
      expect(href).not.toMatch(/^\s*(java|vb)script:|^data:/i);
    }
    expect(await page.evaluate(() => "hit" in window)).toBe(false);
    expect(foreign.filter((url) => url.includes("spy"))).toEqual([]);
  });

  test("draws code with colours, and tables that scroll by themselves", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await open(page, "/chat/?c=sample-pressing");
    await expect(page.locator("[data-slot=code-block] code").first()).toContainText("import csv");
    await expect(page.locator("main table").first()).toBeAttached();
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wide).toBe(0);
  });
});

test.describe("asking", () => {
  test("a question begins a conversation, and its answer grows", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: /Why are plums pruned/ }).click();
    await expect(page).toHaveURL(/\/chat\/?\?c=/);
    await expect(cards(page)).toHaveCount(1);
    await expect(words(page)).toBeVisible();
    const early = (await words(page).innerText()).length;
    await expect
      .poll(async () => (await words(page).innerText()).length)
      .toBeGreaterThan(early + 60);
    await settled(page);
    await expect(answer(page)).toHaveAttribute("data-status", "done");
    await expect(answer(page).locator("[data-slot=message-caret], [data-streaming]")).toHaveCount(
      0,
    );
    // It got a better name than its first words, in the bar, in the list and in the tab of the browser.
    const title = await page.getByRole("heading", { level: 1 }).innerText();
    expect(title).not.toContain("Why are");
    await expect(
      page
        .getByRole("option", { name: title })
        .or(page.getByRole("link", { name: title }))
        .first(),
    ).toBeVisible();
    await expect(page).toHaveTitle(`${title} | ${site.name}`);
    // It is there again.
    const text = await words(page).innerText();
    await page.reload();
    await expect(words(page)).toHaveText(text, { useInnerText: true });
  });

  for (const dir of ["ltr", "rtl"] as const)
    test(`shows no gap where a tab meets its card, ${dir}`, async ({ page }) => {
      for (const width of [320, 393, 1280]) {
        await page.setViewportSize({ width, height: 850 });
        await open(page, "/", dir === "rtl" ? { dir } : {});
        const buttons = page.getByRole("list", { name: "Questions to begin with" });
        const gaps = await buttons.getByRole("button").evaluateAll((all) =>
          all.flatMap((button, i) => {
            const [tab, card] = [...button.children].map((part) => part.getBoundingClientRect());
            if (!tab || !card) return ["a tab or a card is missing"];
            if (card.top < 0 || card.top + 2 > innerHeight) return [];
            // Just under both ends of the tab. No tab and no card is hit where a round corner leaves it open.
            const points = [tab.left + 1, tab.right - 1].map((x) => [x, card.top + 2] as const);
            // Under the round corners of a card stands the one before it.
            const ends = i > 0 ? [card.left + 1, card.right - 1] : [];
            for (let y = card.top + 1; y < Math.min(card.top + 24, innerHeight); y += 1)
              points.push(...ends.map((x) => [x, y] as const));
            return points
              .filter(
                ([x, y]) =>
                  !document
                    .elementsFromPoint(x, y)
                    .some((part) => part.closest("li > button > span")),
              )
              .map(([x, y]) => `${button.textContent} at ${Math.round(x)}, ${Math.round(y)}`);
          }),
        );
        expect(gaps, `${width} wide`).toEqual([]);
      }
    });

  test("keeps what somebody wrote before the page woke up, and the cursor in it", async ({
    page,
  }) => {
    await open(page, "/privacy/");
    let wake = () => {};
    const awake = new Promise<void>((done) => {
      wake = done;
    });
    await page.route("**/*.js", async (route) => {
      await awake;
      await route.fallback();
    });
    await page.goto(new URL("../", page.url()).href, { waitUntil: "commit" });
    await field(page).pressSequentially("How much juice");
    wake();
    await expect(page.getByRole("button", { name: "Ask", exact: true })).toBeEnabled();
    await expect(field(page)).toBeFocused();
    await page.keyboard.type(" is that?");
    await page.keyboard.press("Enter");
    await expect(cards(page).last()).toContainText("How much juice is that?");
  });

  test("stopping keeps what is there, and it can go on from its last word", async ({ page }) => {
    await open(page);
    await ask(page, askOf("year"));
    await expect(words(page)).toContainText("January", { timeout: 10_000 });
    await page.getByRole("button", { name: /^Stop/ }).click();
    await settled(page);
    await expect(answer(page)).toHaveAttribute("data-status", "stopped");
    await expect(answer(page)).toContainText("You stopped this answer");
    const kept = await words(page).innerText();
    expect(kept.length).toBeGreaterThan(40);
    // Nothing comes after it, also not after the page is loaded anew.
    await page.waitForTimeout(400);
    expect(await words(page).innerText()).toBe(kept);
    await page.reload();
    await expect(words(page)).toHaveText(kept, { useInnerText: true });

    await page.getByRole("button", { name: "Go on from here" }).click();
    await settled(page);
    await expect(answer(page)).toHaveAttribute("data-status", "done");
    const whole = await words(page).innerText();
    expect(whole.startsWith(kept.slice(0, -12))).toBe(true);
    expect(whole.match(/January/g)?.length).toBe(textOf("year").match(/January/g)?.length);
  });

  test("can be stopped before its first word", async ({ page }) => {
    await open(page, "/chat/?c=sample-plums");
    await settled(page);
    await ask(page, askOf("year"));
    await page.getByRole("button", { name: /^Stop/ }).click();
    await expect(answer(page)).toContainText("You stopped this answer", { timeout: 3_000 });
    await settled(page);
    await expect(page.getByRole("button", { name: /^Stop/ })).toHaveCount(0);
  });

  test("another answer stands beside the first, and both can be looked at", async ({ page }) => {
    await open(page, "/chat/?c=sample-plums");
    await settled(page);
    const first = await words(page).innerText();
    await answer(page).getByRole("button", { name: "Answer once more" }).click();
    await settled(page);
    await expect(answer(page)).toContainText("2 / 2");
    await answer(page).getByRole("button", { name: "The answer before" }).click();
    await expect(answer(page)).toContainText("1 / 2");
    await expect(words(page)).toHaveText(first, { useInnerText: true });
  });

  test("a question in other words keeps the old one, with all that followed", async ({ page }) => {
    await open(page);
    await keep(
      page,
      [talk("rows", "Rows", 3, (place) => `Row ${place + 1} is fine.`)],
      "/chat/?c=rows",
    );
    await expect(cards(page)).toHaveCount(3);
    await cards(page).nth(1).getByRole("button", { name: "Put it in other words" }).click();
    const editor = page.getByRole("textbox", { name: "Put the question in other words" });
    await expect(editor).toBeFocused();
    await editor.fill("Can we use windfalls?");
    await page.getByRole("button", { name: "Ask", exact: true }).first().click();
    await expect(cards(page)).toHaveCount(2);
    await settled(page);
    await expect(words(page)).toContainText("on the day they fall");
    await expect(cards(page).nth(1)).toContainText("2 / 2");
    await cards(page).nth(1).getByRole("button", { name: "The way it was put before" }).click();
    await expect(cards(page)).toHaveCount(3);
    await expect(words(page)).toHaveText("Row 3 is fine.");
    // What was looked at last is looked at after a reload.
    await page.reload();
    await expect(cards(page)).toHaveCount(3);
  });
});

test.describe("when it goes wrong", () => {
  test("an answer that failed says so, and can be tried again", async ({ page }) => {
    await open(page, "/?pretend=fails");
    await ask(page, askOf("windfalls"));
    await expect(answer(page)).toContainText("No answer came");
    await page.getByRole("button", { name: "Details" }).click();
    await expect(answer(page)).toContainText("503 Service Unavailable");
    await expect(field(page)).toBeEnabled();
    await page.reload();
    await page.getByRole("button", { name: "Try again" }).click();
    await settled(page);
    await expect(answer(page)).toHaveAttribute("data-status", "done");
    await expect(page.locator('[data-from="assistant"]')).toHaveCount(1);
  });

  test("a limit counts down to the next try", async ({ page }) => {
    await open(page, "/?pretend=limit");
    await ask(page, askOf("windfalls"));
    await expect(answer(page)).toContainText("Too many questions at once");
    await expect(page.getByRole("button", { name: /Try again in \d+/ })).toBeVisible();
  });

  test("a connection that breaks keeps what is there", async ({ page }) => {
    await open(page, "/?pretend=breaks");
    await ask(page, askOf("windfalls"));
    await expect(answer(page)).toContainText("The connection broke", { timeout: 10_000 });
    expect((await words(page).innerText()).length).toBeGreaterThan(40);
    await expect(page.getByRole("button", { name: "Go on from here" })).toBeVisible();
  });

  test("a refusal and an answer cut at its greatest length say what they are", async ({ page }) => {
    await open(page, "/?pretend=refuses");
    await ask(page, askOf("windfalls"));
    await expect(answer(page)).toContainText("This question gets no answer here");
    await open(page, "/?pretend=cut");
    await ask(page, askOf("windfalls"));
    await expect(answer(page)).toContainText("reached its greatest length", { timeout: 10_000 });
    await expect(answer(page)).not.toContainText("Failed");
  });

  test("a question without a connection waits, and goes out by itself", async ({
    page,
    context,
  }) => {
    await open(page);
    await ask(page, askOf("brown"));
    await settled(page);
    await context.setOffline(true);
    await ask(page, askOf("windfalls"));
    await expect(answer(page)).toContainText("There is no connection");
    await ask(page, askOf("keeping"));
    await expect(cards(page)).toHaveCount(3);
    await context.setOffline(false);
    await expect(page.locator('[data-from="assistant"][data-status="done"]')).toHaveCount(3, {
      timeout: 20_000,
    });
  });

  test("the first question of all stays in view as well when there is no connection", async ({
    page,
    context,
  }) => {
    await open(page);
    // Whoever comes to the page has a moment of connection, and then the train is in the tunnel.
    await page.waitForLoadState("networkidle");
    // What the tests put in place of a server answers without a connection too, and a true one doesn't.
    await page.route(/./, (route) => route.abort("internetdisconnected"));
    await context.setOffline(true);
    await ask(page, askOf("windfalls"));
    await expect(cards(page)).toContainText(askOf("windfalls"));
    await expect(answer(page)).toContainText("There is no connection");
    // What seldom shows is there too.
    await ask(page, askOf("keeping"));
    await page.getByRole("button", { name: /^Register/ }).click();
    await expect(page.getByRole("region", { name: /^Register/ })).toContainText("Waits");
    await page.keyboard.press("Escape");
    await page.unroute(/./);
    await context.setOffline(false);
    await expect(page.locator('[data-from="assistant"][data-status="done"]')).toHaveCount(2, {
      timeout: 20_000,
    });
  });

  test("the words of a question stay in view until there is something to show an answer with", async ({
    page,
  }) => {
    await open(page);
    const html = await page.evaluate(async () => (await fetch(location.href)).text());
    // Only the scripts that the page can't begin without. The connection went before the others came.
    const later = (url: URL) =>
      url.pathname.includes("/chunks/") && !html.includes(url.pathname.split("/").at(-1) ?? "");
    await page.route(later, (route) => route.abort());
    await page.reload();
    await ask(page, askOf("windfalls"));
    await expect(page.locator("main")).toContainText(askOf("windfalls"));
    await expect(page.locator("main")).toContainText("Your question is kept here");
    await page.unroute(later);
    await expect(words(page)).toContainText(textOf("windfalls").slice(0, 20), { timeout: 20_000 });
    await expect(cards(page)).toHaveCount(1);
  });

  test("a page closed in the middle of an answer keeps what had come", async ({ page }) => {
    await open(page);
    await ask(page, askOf("year"));
    await expect(words(page)).toContainText("January", { timeout: 10_000 });
    await page.waitForTimeout(1_200);
    await page.reload();
    await expect(answer(page)).toContainText("The page was closed while this was written");
    await expect(words(page)).toContainText("January");
  });

  test("a browser that keeps nothing says so, and all works until then", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "indexedDB", {
        get() {
          throw new DOMException("Not here", "SecurityError");
        },
      });
      Storage.prototype.setItem = () => {
        throw new DOMException("Not here", "QuotaExceededError");
      };
    });
    await open(page);
    await ask(page, askOf("windfalls"));
    await expect(page.getByText("This browser keeps nothing")).toBeVisible();
    await settled(page);
    await expect(answer(page)).toHaveAttribute("data-status", "done");
  });
});

test.describe("a long conversation", () => {
  const long = (count: number) =>
    talk("long", "A long one", count, (place) =>
      place % 5 === 2
        ? `Row ${place + 1} in numbers:\n\n| Tree | Crates |\n|---|--:|\n| Russet | ${place} |\n\nThat is all of it.`
        : `Row ${place + 1} is **fine**. It has been looked at.\n\n- Nothing is broken there.\n- Nobody has to come before the autumn, when all rows are looked at once more.`,
    );

  test("a link to a question opens the conversation there, however it is drawn", async ({
    page,
  }) => {
    await open(page);
    for (const reducedMotion of ["no-preference", "reduce"] as const) {
      await page.emulateMedia({ reducedMotion });
      await keep(page, [long(40)], "/chat/?c=long#long-q6");
      const card = page.locator('[data-message-id="long-q6"]');
      const view = page.locator("[data-slot=conversation-viewport]");
      await expect
        .poll(async () =>
          Math.round(((await card.boundingBox())?.y ?? 0) - ((await view.boundingBox())?.y ?? 0)),
        )
        .toBe(16);
      await page.waitForTimeout(300);
      const top = ((await card.boundingBox())?.y ?? 0) - ((await view.boundingBox())?.y ?? 0);
      expect(Math.round(top)).toBe(16);
    }
  });

  test("an address that was cut off opens what is left of it", async ({ page }) => {
    const faults: string[] = [];
    page.on("pageerror", (fault) => faults.push(String(fault)));
    await open(page, "/chat/?c=sample-pressing#%E0%A4%A");
    await expect(cards(page).first()).toBeVisible();
    await page.waitForTimeout(300);
    await open(page, "/files/?file=members#%E0%A4%A");
    await expect(page.locator("main section").first()).toBeVisible();
    await page.waitForTimeout(300);
    await open(page, "/chat/?c=nowhere");
    await expect(page.locator("main")).toContainText("This conversation isn't in this browser");
    await expect(page).toHaveTitle(`No conversation here | ${site.name}`);
    expect(faults).toEqual([]);
  });

  test("the tabs lead to every question, and the running card says whose answer it is", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page);
    await keep(page, [long(12)], "/chat/?c=long");
    await expect(tabs(page).locator("[aria-current=true]")).toContainText("12");
    await tabs(page).getByRole("link", { name: /^5/ }).click();
    await expect(tabs(page).locator("[aria-current=true]")).toContainText("What about row 5?");
    await expect(cards(page).nth(4)).toBeInViewport();
    await expect(page).toHaveURL(/#long-q4$/);
    const running = page.getByRole("button", { name: /^Back to question/ });
    await expect(running).toBeHidden();
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 120);
    await expect(running).toHaveAccessibleName("Back to question 5: What about row 5?");
    await running.click();
    await expect(running).toBeHidden();
    // The same with keys, also while somebody writes.
    await field(page).focus();
    await page.keyboard.press("Alt+ArrowDown");
    await expect(tabs(page).locator("[aria-current=true]")).toContainText("row 6?");
    await page.keyboard.press("Alt+ArrowUp");
    await page.keyboard.press("Alt+ArrowUp");
    await expect(tabs(page).locator("[aria-current=true]")).toContainText("row 4?");
    await expect(field(page)).toBeFocused();
  });

  test("the register closes all answers, searches them and opens the place", async ({ page }) => {
    await open(page);
    await keep(page, [long(60)], "/chat/?c=long");
    await expect(cards(page).last()).toBeVisible();
    await page.keyboard.press("Control+.");
    const register = page.getByRole("region", { name: "Register of this conversation" });
    await expect(register.getByRole("listitem")).toHaveCount(60);
    await expect(register.getByRole("link").last()).toBeFocused();
    await expect(register).toContainText("Row 60 is fine.");
    // What lies under it can't be reached.
    await expect(page.locator("[inert]").filter({ has: cards(page).first() })).toHaveCount(1);
    await register.getByRole("searchbox").or(register.getByRole("textbox")).first().fill("row 23");
    await expect(register.getByRole("listitem")).toHaveCount(1);
    await register.getByRole("link").click();
    await expect(register).toHaveCount(0);
    await expect(page.locator('[data-message-id="long-q22"]')).toBeInViewport();
    await page.keyboard.press("Control+.");
    await expect(register.locator("[aria-current=true]")).toContainText("What about row 23?");
    await page.keyboard.press("Escape");
    await expect(register).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Register, question 23 of 60/ })).toBeFocused();
  });

  test("five hundred messages open and answer without a stop", async ({ page }) => {
    test.slow();
    await open(page);
    await page.addInitScript(() => {
      const longest = { ms: 0 };
      Object.assign(window, { longest });
      new PerformanceObserver((list) => {
        for (const { duration } of list.getEntries()) longest.ms = Math.max(longest.ms, duration);
      }).observe({ type: "longtask" });
    });
    const start = Date.now();
    await keep(page, [long(250)], "/chat/?c=long");
    await expect(cards(page)).toHaveCount(250);
    await expect(answer(page)).toBeInViewport();
    // It takes two to three seconds, and three times as long on a computer that does ten other things.
    expect(Date.now() - start).toBeLessThan(15_000);
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      (window as unknown as { longest: { ms: number } }).longest.ms = 0;
    });
    await ask(page, askOf("windfalls"));
    await settled(page);
    await expect(cards(page)).toHaveCount(251);
    const { ms } = await page.evaluate(
      () => (window as unknown as { longest: { ms: number } }).longest,
    );
    test
      .info()
      .annotations.push({ type: "longest task while an answer grows", description: `${ms}` });
    expect(ms).toBeLessThan(400);
  });

  test("nothing jumps while an answer grows", async ({ page }) => {
    await open(page);
    await keep(page, [long(8)], "/chat/?c=long");
    await expect(answer(page)).toBeInViewport();
    await ask(page, askOf("windfalls"));
    const card = cards(page).nth(8);
    await expect(card).toBeInViewport();
    await expect(words(page)).toBeVisible();
    // The question has come to its place at the top. From here on it stays there.
    await page.waitForTimeout(600);
    const tops = new Set<number>();
    while ((await answer(page).getAttribute("data-status")) === "running") {
      tops.add(Math.round((await card.boundingBox())?.y ?? -1));
      await page.waitForTimeout(60);
    }
    expect(tops.size, [...tops].join(", ")).toBeLessThanOrEqual(1);
  });
});

test.describe("many conversations", () => {
  const many = Array.from({ length: 300 }, (_, place) =>
    talk(`many-${place}`, `Talk ${place + 1}`, 2, (row) =>
      place === 137 && row === 1 ? "The crème is in the third crate." : "Nothing of note.",
    ),
  );

  test("every word is searched, and a hit leads to its question", async ({ page }) => {
    await open(page, "/chats/");
    await keep(page, many, "/chats/");
    await expect(page.locator("main")).toContainText("306 conversations");
    await page
      .getByRole("main")
      .getByRole("searchbox")
      .or(page.locator("main input"))
      .first()
      .fill("creme crate");
    await expect(page.locator("main")).toContainText("1 place in 1 conversation");
    await page
      .locator("main")
      .getByRole("link", { name: /third crate/ })
      .click();
    await expect(page).toHaveURL(/c=many-137#many-137-q1$/);
    await expect(cards(page).nth(1)).toBeInViewport();
  });

  test("one can be renamed, deleted and brought back", async ({ page }) => {
    await open(page, "/chats/");
    const row = page.locator("main li").filter({ hasText: "Letter about the footpath" });
    await row.getByRole("button", { name: /^What to do with/ }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    const input = page.getByRole("textbox", { name: "New title for Letter about the footpath" });
    await expect(input).toBeFocused();
    await input.fill("The hedge");
    await input.press("Enter");
    const renamed = page.locator("main li").filter({ hasText: "The hedge" });
    await expect(renamed.getByRole("button", { name: "What to do with The hedge" })).toBeFocused();
    await page.reload();
    await expect(renamed).toHaveCount(1);

    await renamed.getByRole("button", { name: /^What to do with/ }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await expect(renamed).toHaveCount(0);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(renamed).toHaveCount(1);
    await renamed.getByRole("button", { name: /^What to do with/ }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.reload();
    await expect(page.locator("main")).toContainText("5 conversations");
    await expect(renamed).toHaveCount(0);
  });

  test("the title of the open one is changed in its place", async ({ page }) => {
    await open(page, "/chat/?c=sample-pressing");
    await page.getByRole("button", { name: "What to do with this conversation" }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    const input = page.getByRole("textbox", { name: /title/i });
    await expect(input).toBeFocused();
    await input.fill("Juice");
    await input.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: "Juice" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Juice" })).toBeVisible();
  });

  test("two tabs of the browser show the same", async ({ page, context }) => {
    await open(page, "/chats/");
    await expect(page.locator("main")).toContainText("6 conversations");
    const other = await context.newPage();
    await open(other);
    await ask(other, askOf("windfalls"));
    await expect(page.locator("main")).toContainText("7 conversations");
    await settled(other);
  });

  test("another tab can ask in other words while an answer comes, and nothing is lost", async ({
    page,
    context,
  }) => {
    await open(page);
    await ask(page, askOf("year"));
    await expect(words(page)).toContainText("January", { timeout: 10_000 });
    const other = await context.newPage();
    await open(other, `/chat/${new URL(page.url()).search}`);
    await other.getByRole("button", { name: "Put it in other words" }).click();
    await other
      .getByRole("textbox", { name: "Put the question in other words" })
      .fill(askOf("windfalls"));
    await other.getByRole("button", { name: "Ask", exact: true }).first().click();
    await settled(other);
    for (const tab of [other, page]) {
      await expect(words(tab)).toContainText("on the day they fall");
      await expect(cards(tab)).toContainText("2 / 2");
      await cards(tab).getByRole("button", { name: "The way it was put before" }).click();
      // What the first tab had of its answer by then is kept as well.
      await expect(words(tab)).toContainText("January");
      await expect(answer(tab)).toContainText("You stopped this answer");
      await cards(tab).getByRole("button", { name: "The way it was put next" }).click();
      await expect(words(tab)).toContainText("on the day they fall");
    }
  });

  test("a title given in another tab stays, also while an answer comes", async ({
    page,
    context,
  }) => {
    await open(page);
    await ask(page, askOf("year"));
    await expect(words(page)).toContainText("January", { timeout: 10_000 });
    const other = await context.newPage();
    await open(other, `/chat/${new URL(page.url()).search}`);
    await other.getByRole("button", { name: "What to do with this conversation" }).click();
    await other.getByRole("menuitem", { name: "Rename" }).click();
    await other.keyboard.type("Our year");
    await other.keyboard.press("Enter");
    await expect(page.locator("main")).toContainText("Our year");
    await settled(page);
    await page.reload();
    await expect(page.locator("main")).toContainText("Our year");
  });

  test("one that is deleted in another tab stops here, and comes back whole", async ({
    page,
    context,
  }) => {
    await open(page);
    await ask(page, askOf("year"));
    await expect(words(page)).toContainText("January", { timeout: 10_000 });
    const other = await context.newPage();
    await open(other, `/chat/${new URL(page.url()).search}`);
    await other.getByRole("button", { name: "What to do with this conversation" }).click();
    await other.getByRole("menuitem", { name: "Delete" }).click();
    await expect(page.locator("main")).toContainText("No conversation here");
    await other.getByRole("button", { name: "Undo" }).click();
    await expect(answer(page)).toContainText("You stopped this answer");
    await page.reload();
    await expect(answer(page)).toContainText("You stopped this answer");
  });
});

test.describe("files", () => {
  const notes = {
    name: "notes.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(
      "# Bees\n\nThe bees have moved to the quince.\n\n# Tools\n\nThe ladder is with Edda.",
    ),
  };

  test("one goes along with a question, and the source leads into it", async ({ page }) => {
    await open(page);
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByRole("button", { name: /Attach/ }).click(),
    ]);
    await chooser.setFiles([
      notes,
      { name: "photo.txt", mimeType: "text/plain", buffer: Buffer.from([0, 1, 2, 0]) },
    ]);
    await expect(page.getByText("photo.txt wasn't taken: it holds no text.")).toBeVisible();
    await ask(page, "Where are the bees?");
    await settled(page);
    await expect(words(page)).toContainText("moved to the quince");
    await expect(cards(page).last()).toContainText("notes.md");
    await answer(page)
      .getByRole("button", { name: /1 source/ })
      .click();
    await answer(page)
      .getByRole("link", { name: /notes\.md/ })
      .first()
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toContainText("The bees have moved to the quince.");
    await drawer.getByRole("link", { name: "Open the whole file" }).click();
    await expect(page).toHaveURL(/\/files\/?\?file=own-.*#/);
    await expect(page.getByRole("heading", { level: 1, name: "notes.md" })).toBeVisible();
    await page.getByRole("link", { name: "Ask about this file" }).click();
    await expect(field(page)).toHaveAttribute("placeholder", "Ask something about this file");
    await expect(page.getByRole("button", { name: "Leave notes.md out" })).toBeVisible();
  });

  test("the assistant saves one only with leave", async ({ page }) => {
    await open(page);
    await ask(page, askOf("plan"));
    const save = page.getByRole("button", { name: "Save it" });
    await expect(save).toBeVisible({ timeout: 20_000 });
    await expect(answer(page)).toHaveAttribute("data-status", "done");
    await save.click();
    await settled(page);
    await expect(words(page)).toContainText("It is saved.");
    await page.getByRole("link", { name: /^Open Picking plan/ }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Picking plan");
    await expect(page.locator("main")).toContainText("Discovery");
  });
});

test.describe("for everybody", () => {
  /** All that the page's live regions have said, one after the other. */
  const listen = (page: Page) =>
    page.addInitScript(() => {
      const said: string[] = [];
      Object.assign(window, { said });
      const read = () => {
        for (const region of document.querySelectorAll(
          "[role=status], [role=alert], [aria-live=polite], [aria-live=assertive]",
        )) {
          const text = region.textContent?.trim();
          if (text && said.at(-1) !== text && !said.includes(text)) said.push(text);
        }
      };
      new MutationObserver(read).observe(document, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    });
  const said = (page: Page) =>
    page.evaluate(() => (window as unknown as { said: string[] }).said.join("\n"));

  test("a screen reader hears a short answer in whole sentences, once it is there", async ({
    page,
  }) => {
    await listen(page);
    await open(page);
    await ask(page, askOf("windfalls"));
    await settled(page);
    await expect.poll(() => said(page)).toContain("Wash them twice, and heat the juice.");
    const all = await said(page);
    expect(all).toContain("Cut out bruises, and throw an apple with mould or rot away whole.");
    // Never a part of a sentence, as it comes.
    for (const line of all.split("\n").filter((each) => each.startsWith("Yes, if"))) {
      expect(line).toMatch(/[.:!?]$/);
    }
  });

  test("of a long answer it hears that it is there, and how long it is", async ({ page }) => {
    await listen(page);
    await open(page);
    await ask(page, askOf("year"));
    await settled(page);
    await expect.poll(() => said(page)).toMatch(/The answer is complete\. It has \d+ words\./);
    expect(await said(page)).not.toContain("February");
  });

  test("the focus is never lost with the button that was pressed", async ({ page }) => {
    const press = async (name: string) => {
      await page.getByRole("button", { name, exact: true }).first().focus();
      await page.keyboard.press("Enter");
    };
    await open(page);
    await page
      .getByRole("list", { name: "Questions to begin with" })
      .locator("button")
      .first()
      .focus();
    await page.keyboard.press("Enter");
    await expect(field(page)).toBeFocused();
    await settled(page);
    await press("Put it in other words");
    await page.keyboard.type(" Please.");
    await press("Ask");
    await expect(cards(page)).toContainText("2 / 2");
    await expect(field(page)).toBeFocused();
    await settled(page);
    await press("Answer once more");
    await expect(field(page)).toBeFocused();
    await settled(page);
    // Of the arrows it stays on the one that was pressed, to go on with it.
    for (const name of ["The answer before", "The way it was put before"]) {
      const arrow = page.getByRole("button", { name });
      await press(name);
      await expect(arrow.locator("xpath=..")).toContainText("1 / 2");
      await expect(arrow).toBeFocused();
    }
  });

  test("a card that is lifted leaves the next one its tab", async ({ page }) => {
    const covered = (all: Locator, tab: string) =>
      all.evaluateAll((buttons, tab) => {
        const next = buttons[buttons.indexOf(document.activeElement as HTMLElement) + 1];
        const box = next?.querySelector(tab)?.getBoundingClientRect();
        if (!next || !box) return "nothing after it";
        const top = document.elementFromPoint(box.x + 8, box.y + 4);
        return next.contains(top) ? null : (top?.textContent ?? "nothing");
      }, tab);
    await open(page);
    const starters = page.getByRole("list", { name: "Questions to begin with" }).locator("button");
    await starters.first().focus();
    await page.waitForTimeout(300);
    expect(await covered(starters, "span")).toBeNull();

    await keep(page, [talk("rows", "Rows", 4, () => "Yes.")], "/chat/?c=rows");
    await page.getByRole("button", { name: /^Register/ }).click();
    const all = page.getByRole("region", { name: /^Register/ }).locator("ol a");
    await all.first().focus();
    await page.waitForTimeout(300);
    expect(await covered(all, "span")).toBeNull();
  });

  test("goes from question to question by headings, and reaches all by keyboard", async ({
    page,
  }) => {
    await open(page, "/chat/?c=sample-pressing");
    const headings = page.getByRole("heading", { level: 2 });
    await expect(headings.first()).toHaveText(/^1\. How much juice/);
    expect(await headings.count()).toBeGreaterThanOrEqual(14);
    await field(page).focus();
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(field(page)).not.toBeFocused();
  });

  test("has the box in view on a phone, also over its keyboard", async ({ page }) => {
    for (const show of ["/", "/chat/?c=sample-pressing"]) {
      for (const height of [664, 380]) {
        await page.setViewportSize({ width: 390, height });
        await open(page, show);
        await field(page).click();
        const box = await field(page).boundingBox();
        expect(box && box.y >= 0 && box.y + box.height <= height, `${show} at ${height}`).toBe(
          true,
        );
        const wide = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(wide).toBe(390);
      }
    }
  });

  test("fits from right to left", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, "/chat/?c=sample-pressing");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    await expect
      .poll(async () => {
        const edge = await tabs(page).boundingBox();
        const card = await cards(page).last().boundingBox();
        return edge && card ? edge.x + edge.width <= card.x + 1 : null;
      })
      .toBe(true);
    const out = await page.evaluate(() =>
      [...document.querySelectorAll("main a, main button")]
        .filter((each) => (each as HTMLElement).checkVisibility({ visibilityProperty: true }))
        .filter((each) => {
          const { left, right, width } = each.getBoundingClientRect();
          return width > 0 && (left < -1 || right > innerWidth + 1);
        })
        .map((each) => each.textContent),
    );
    expect(out).toEqual([]);
  });

  test("prints a conversation whole, with its sources, and without what only a screen needs", async ({
    page,
  }) => {
    await open(page, "/chat/?c=sample-year");
    await expect(cards(page)).toHaveCount(2);
    await page.emulateMedia({ media: "print" });
    await expect(cards(page).first()).toBeVisible();
    await expect(answer(page).getByRole("list", { name: "Sources" })).toBeVisible();
    for (const gone of [field(page), tabs(page), page.getByRole("button", { name: /^Register/ })])
      await expect(gone).toBeHidden();
    // Nothing on the way up from a message cuts it off or is only as high as the window.
    const cuts = await answer(page).evaluate((message) => {
      const found: string[] = [];
      for (let each = message.parentElement; each; each = each.parentElement) {
        const { overflowY } = getComputedStyle(each);
        const isRoot = each === document.body || each === document.documentElement;
        if (!isRoot && overflowY !== "visible" && each.scrollHeight > each.clientHeight + 1)
          found.push(`${each.tagName} ${each.className}`);
      }
      return found;
    });
    expect(cuts).toEqual([]);
    expect(await page.locator("main").evaluate((main) => main.scrollHeight)).toBeGreaterThan(2000);
    // Nobody can press anything on paper.
    for (const show of ["/chat/?c=sample-pressing", "/chats/"]) {
      await page.emulateMedia({ media: null });
      await open(page, show);
      await expect(page.locator("main :is(h1, h2)").nth(1)).toBeVisible();
      await page.emulateMedia({ media: "print" });
      const pressed = page.locator("main :is(button, input, textarea)").filter({ visible: true });
      expect(
        await pressed.evaluateAll((all) => all.map((each) => each.outerHTML.slice(0, 90))),
      ).toEqual([]);
    }
  });

  test("sends with Ctrl and Enter for whoever wants that, and keeps it", async ({ page }) => {
    await open(page, "/settings/");
    await page
      .getByRole("radio", { name: "Ctrl or ⌘ and Enter" })
      .or(page.getByRole("button", { name: "Ctrl or ⌘ and Enter" }))
      .first()
      .click();
    await open(page);
    await field(page).fill("One");
    await field(page).press("Enter");
    await field(page).pressSequentially("Two");
    await expect(field(page)).toHaveValue("One\nTwo");
    await field(page).press("Control+Enter");
    await expect(cards(page)).toHaveCount(1);
  });

  test("keeps what somebody wrote about themselves before the page woke up, below what was there", async ({
    page,
  }) => {
    const about = page.getByRole("textbox", { name: "What it should know about you" });
    await open(page, "/settings/");
    const kept: string[] = [];
    for (const line of ["I look after the plums.", "Short sentences, please."]) {
      let wake = () => {};
      const awake = new Promise<void>((done) => {
        wake = done;
      });
      await page.route("**/*.js", async (route) => {
        await awake;
        await route.fallback();
      });
      await page.goto(page.url(), { waitUntil: "commit" });
      await about.pressSequentially(line.slice(0, 9));
      wake();
      const text = [...kept, line.slice(0, 9)].join("\n");
      await expect
        .poll(() =>
          page.evaluate(
            () => JSON.parse(localStorage.getItem("tabbershaw-settings") ?? "{}").manner,
          ),
        )
        .toBe(text);
      await expect(about).toHaveValue(text);
      await expect(about).toBeFocused();
      await page.keyboard.type(line.slice(9));
      kept.push(line);
      await page.unroute("**/*.js");
      await page.reload();
      await expect(about).toHaveValue(kept.join("\n"));
    }
    // Nothing is added when the page comes without a server.
    await page.getByRole("link", { name: "All conversations", exact: true }).click();
    await expect(about).toHaveCount(0);
    await page.getByRole("link", { name: "Settings", exact: true }).click();
    await expect(about).toHaveValue(kept.join("\n"));
  });

  test("deletes all that the browser keeps, and brings the samples back", async ({ page }) => {
    await open(page, "/settings/");
    await page.getByRole("button", { name: "Delete all" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete all" }).click();
    await expect(page.locator("main")).toContainText("0 conversations at the moment");
    await page.reload();
    await expect(page.locator("main")).toContainText("0 conversations at the moment");
    await page.getByRole("button", { name: "Bring them back" }).click();
    await expect(page.locator("main")).toContainText("6 conversations at the moment");
  });
});

test("every page that needs a script says so without one, and shows nothing that waits", async ({
  browser,
}) => {
  needsBuild(id);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const [path, words] of [
    ["/", "A script takes your question along"],
    ["/chat/", "a script has to fetch it from there"],
    ["/chats/", "a script has to fetch them from there"],
    ["/files/", "A script has to open a file"],
    ["/settings/", "a script has to put them there"],
  ] as const) {
    await open(page, path, { scripts: false });
    const said = page.locator("main p").filter({ hasText: words });
    await expect(said, path).toBeVisible();
    await expect(said.getByRole("link", { name: "what is said about privacy" })).toBeVisible();
    for (const dead of ["[data-slot=skeleton]", "textarea", "input", "[role=radiogroup]"])
      await expect(page.locator(dead).filter({ visible: true }), `${path} ${dead}`).toHaveCount(0);
    await expect(page.getByText(/^Looking/).filter({ visible: true }), path).toHaveCount(0);
  }
  await context.close();
});
