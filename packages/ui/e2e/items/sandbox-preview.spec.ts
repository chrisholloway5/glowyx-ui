import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("sandbox-preview");

/** The page itself is in a frame of ours, which is in the preview's. */
const inside = (page: Page) => page.frameLocator("iframe").frameLocator("iframe");
const root = (page: Page) => page.locator("[data-slot=sandbox-preview]");
const ready = (page: Page) => expect(root(page)).toHaveAttribute("data-state", "running");

test("a page sees nothing of yours, and has a storage of its own", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Curious");
  await page.evaluate(() => {
    document.title = "Mine";
    // biome-ignore lint/suspicious/noDocumentCookie: Firefox and Safari had no other way for long
    document.cookie = "secret=1";
    // An address may be a secret too, as one in a mail that lets people in.
    history.replaceState(null, "", "?token=secret");
  });
  await page.getByRole("button", { name: "Reload" }).click();
  await ready(page);
  const found = inside(page).locator("li");
  await expect(found).toHaveText([
    "parent: SecurityError",
    "top: SecurityError",
    /^cookie: (none|SecurityError)$/,
    "origin: null",
    "address: https://page.invalid/",
    "storage: 1null1",
  ]);
  for (const frame of await page.locator("iframe").all()) {
    expect(await frame.getAttribute("sandbox")).toBe("allow-scripts allow-forms");
  }
});

test("it reaches the origins it was given and no other", {
  tag: "@engines",
}, async ({ page }) => {
  const asked: string[] = [];
  await page.route(/\.example\//, (route) => {
    asked.push(route.request().url());
    return route.fulfill({
      headers: { "access-control-allow-origin": "*", "content-type": "text/html" },
      body: "hello",
    });
  });
  // The browser writes of its own what it has refused.
  page.removeAllListeners("console");
  await open(page, "Asking");
  await ready(page);
  await inside(page).getByRole("button", { name: "Open" }).click();
  await expect(inside(page).locator("#answer")).toHaveText("hello");
  await inside(page).getByRole("button", { name: "Closed" }).click();
  await expect(inside(page).locator("#answer")).toHaveText("refused");
  // Its script hears of a form, which goes nowhere by itself.
  await inside(page).getByRole("button", { name: "Add" }).click();
  await expect(inside(page).locator("#answer")).toHaveText("added");
  await inside(page).getByRole("link", { name: "Link" }).click();
  await page.getByRole("button", { name: "Console" }).click();
  await expect(root(page).getByRole("listitem")).toHaveText([
    /^Blocked: https:\/\/closed\.example/,
    "Blocked: https://closed.example/link",
  ]);
  // A link to a place in the page goes there, and not to a place in yours.
  await inside(page).getByRole("link", { name: "Below" }).click();
  await expect(inside(page).locator("#below")).toBeInViewport();
  expect(asked).toEqual(["https://open.example/data"]);
});

test("it can't lead its frame elsewhere", { tag: "@engines" }, async ({ page, browserName }) => {
  const asked: string[] = [];
  await page.route(/closed\.example/, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "gone" });
  });
  // The browser writes of its own what it has refused.
  page.removeAllListeners("console");
  await open(page, "Asking");
  await ready(page);
  await inside(page).getByRole("button", { name: "Away" }).click();
  await page.getByRole("button", { name: "Console" }).click();
  const lines = root(page).getByRole("listitem");
  await expect(lines.first()).toHaveText(/^Blocked: https:\/\/closed\.example/);
  // Firefox leaves the page there. Elsewhere the frame is empty then.
  if (browserName !== "firefox") await expect(lines.last()).toContainText("tried to go elsewhere");
  expect(asked).toEqual([]);
  await page.getByRole("button", { name: "Reload" }).click();
  await expect(inside(page).locator("#answer")).toHaveText("Nothing yet");
});

test("it doesn't take the focus, scroll your page or lead it back by itself", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  // The browser writes of its own that it has refused the focus.
  page.removeAllListeners("console");
  await open(page, "Pushy");
  await expect(page.locator("#done")).toHaveText("true");
  await page.evaluate(() => history.pushState(null, "", "#second"));
  const field = page.getByRole("textbox", { name: "Your question" });
  await field.focus();
  const state = await page.evaluate(async () => {
    scrollTo(0, 0);
    // A press by a script leaves the focus where it is.
    document.querySelector<HTMLElement>("[data-slot=sandbox-preview-bar] button")?.click();
    // Read at once: it may be running again before anybody asks from outside.
    await Promise.resolve();
    return document.querySelector<HTMLElement>("[data-slot=sandbox-preview]")?.dataset.state;
  });
  expect(state).toBe("loading");
  await expect(inside(page).locator("#end")).toBeAttached();
  await ready(page);
  await page.getByRole("button", { name: "Console" }).evaluate((e: HTMLElement) => e.click());
  await expect(root(page).getByRole("listitem")).toHaveText([
    "Blocked: history.back()",
    "Blocked: history.go()",
  ]);
  await expect(field).toBeFocused();
  expect(new URL(page.url()).hash).toBe("#second");
  // Firefox lets a frame scroll what is around it.
  if (browserName !== "firefox") expect(await page.evaluate(() => scrollY)).toBe(0);
  // Once somebody has pressed something in it, it sets the focus as any page does.
  await inside(page).getByRole("button", { name: "To the field" }).click();
  await expect(inside(page).locator("#field")).toBeFocused();
});

test("a page that writes itself anew hasn't gone elsewhere", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Written");
  await expect(inside(page).locator("p")).toHaveText("Written");
  await page.getByRole("button", { name: /^Console/ }).click();
  const lines = root(page).getByRole("listitem");
  await expect(lines).toHaveText(["anew", browserName === "webkit" ? /Script error/ : /later/]);
  // Another load of the frame is judged 100 ms after it.
  await page.waitForTimeout(300);
  await expect(lines).toHaveCount(2);
});

test("its console, its errors and its messages arrive", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await open(page, "Talking");
  await ready(page);
  const button = page.getByRole("button", { name: /^Console/ });
  await expect(button).toHaveAccessibleName("Console 2 errors");
  await button.click();
  const lines = root(page).getByRole("listitem");
  await expect(lines).toHaveCount(3);
  await expect(lines.first()).toHaveText('a {"b":1} [2]');
  // Safari tells a closed frame no more of an error than that there was one.
  const isSafari = browserName === "webkit";
  await expect(lines.nth(1)).toContainText(isSafari ? "Script error" : "missing");
  await expect(lines.nth(2)).toContainText("later");
  // Where it is in the HTML as it was given.
  await expect(page.locator("#line")).toHaveText(isSafari ? "0" : "5");
  await inside(page).getByRole("button", { name: "Send" }).click();
  await expect(page.locator("#heard")).toHaveText('{"score":3}');
});

test("a message from another window doesn't count", async ({ page }) => {
  await open(page, "Talking");
  await ready(page);
  await page.evaluate(() => {
    const other = document.createElement("iframe");
    other.srcdoc =
      "<script>parent.postMessage({'glowyx-sandbox':'message',data:'false'},'*');parent.postMessage('sent','*')</script>";
    const sent = new Promise((resolve) =>
      window.addEventListener("message", ({ data }) => data === "sent" && resolve(0)),
    );
    document.body.append(other);
    return sent;
  });
  await expect(page.locator("#heard")).toHaveText("nothing");
});

test("five changes at once make one reload", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Typed");
  await expect(page.locator("body")).toHaveAttribute("data-loads", "1");
  await page.evaluate(async () => {
    const button = document.querySelector("button");
    for (let i = 0; i < 5; i += 1) {
      button?.click();
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  });
  await expect(inside(page).locator("#n")).toHaveText("Number 5");
  await expect(page.locator("body")).toHaveAttribute("data-loads", "2");
});

test("without scripts it is still shown", { tag: "@engines" }, async ({ page }) => {
  // The browser writes of its own what it has refused.
  page.removeAllListeners("console");
  await open(page, "Still");
  await ready(page);
  await expect(inside(page).locator("body")).toHaveText("Text", { useInnerText: true });
});

test("Stop takes it out, Run brings it back", async ({ page }) => {
  await open(page, "Curious");
  await ready(page);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Run" }).last().click();
  await ready(page);
});

test("a phone's width is drawn smaller where there is no room, and the page goes on", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Typed");
  await ready(page);
  const width = () =>
    inside(page)
      .locator("html")
      .evaluate(() => innerWidth);
  const drawn = async () => (await page.locator("iframe").boundingBox())?.width ?? 0;
  await page.getByRole("radio", { name: "Tablet" }).click();
  await expect.poll(width).toBe(768);
  expect(await drawn()).toBeLessThan(640);
  await page.getByRole("radio", { name: "Phone" }).click();
  await expect.poll(width).toBe(390);
  expect(Math.round(await drawn())).toBe(390);
  await expect(page.locator("body")).toHaveAttribute("data-loads", "1");
});

test("Tab goes into the page and out of it, and a button passes it by", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Its Tab passes by links");
  await open(page, "Talking");
  await ready(page);
  const skip = page.getByRole("button", { name: "Skip the preview" });
  await page.getByRole("radio", { name: "Full width" }).focus();
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  const button = page.getByRole("button", { name: /^Console/ });
  await expect(button).toBeFocused();
  const ground = page.locator("[data-slot=sandbox-preview-page]");
  await expect(ground).not.toHaveAttribute("data-focus-within");
  await page.keyboard.press("Shift+Tab");
  await expect(ground).toHaveAttribute("data-focus-within");
  // A browser may stop at the page itself too, which can scroll.
  for (let i = 0; i < 3; i += 1) {
    if (
      await inside(page)
        .getByRole("button", { name: "Send" })
        .evaluate((e) => e === document.activeElement && document.hasFocus())
    )
      break;
    await page.keyboard.press("Shift+Tab");
  }
  await expect(inside(page).getByRole("button", { name: "Send" })).toBeFocused();
  for (let i = 0; i < 3; i += 1) {
    if (await button.evaluate((e) => e === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(button).toBeFocused();
  await expect(ground).not.toHaveAttribute("data-focus-within");
});

test("a site with a strict content policy is told why nothing runs", {
  tag: "@engines",
}, async ({ page }) => {
  // The browser writes of its own what it has refused.
  page.removeAllListeners("console");
  await open(page, "Typed", { head: "Strict" });
  await page.getByRole("button", { name: "Console" }).click();
  await expect(root(page).getByRole("listitem")).toContainText("own content policy forbids them");
  await ready(page);
  await expect(page.locator("body")).not.toHaveAttribute("data-loads");
});
