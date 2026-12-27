import { expect, type FrameLocator, type Page, test } from "@playwright/test";
import { pages, site } from "../../../../templates/account-area/content/site.ts";
import { samplePassword as password } from "../../../../templates/account-area/stand-in/words.ts";
import type { PieceOptions } from "../pieces/page.ts";
import { serverTests } from "./account-area.server.ts";
import { needsBuild, openTemplate } from "./page.ts";

const id = "account-area";
const root = `/templates/${id}`;
const at = "snecklow.example";

/**
 * Opens a page, such as "/sign-in", in a state that stand-in/pretend.ts knows. The sample is as it was at first,
 * unless `state` begins with "+".
 */
async function open(page: Page, path: string, state = "", options?: PieceOptions) {
  const words = state.startsWith("+") ? state.slice(1) : `normal+${state}`;
  await openTemplate(page, { id, show: `${path}/?pretend=${words}` }, options);
  await wire(page);
}

/** A host knows "/keys" too, not only "/keys/", which the server of these tests doesn't. */
async function wire(page: Page) {
  await page.route(/^https?:\/\/[^/]+(?:\/[^./?#]+)+(?:\?.*)?$/, async (route) => {
    const url = new URL(route.request().url());
    if (!route.request().isNavigationRequest()) return route.fallback();
    url.pathname += "/";
    // No answer that sends the browser on: Playwright doesn't see where that leads.
    return route.fallback({ url: url.href });
  });
}

const go = (page: Page, path: string) => page.goto(new URL(`${root}${path}/`, page.url()).href);
/** Waits until a page of the template is there: its address, and whatever stands behind it. */
const isAt = (page: Page, path: string, rest = "") =>
  expect(page).toHaveURL(
    (url) => url.pathname.replace(/\/$/, "") === `${root}${path}` && url.search + url.hash === rest,
  );
const title = (page: Page) => page.locator("main h1");
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const nickname = (page: Page) => page.locator("main").getByLabel("What should we call you?");

async function signIn(page: Page, who: string, word = password) {
  await page.getByLabel("Email address").fill(`${who}@${at}`);
  await page.getByLabel("Password", { exact: true }).fill(word);
  await button(page, "Sign in").click();
}

/** Opens the letterbox of the sample, and the newest mail in it. */
async function post(page: Page): Promise<FrameLocator> {
  await button(page, /^Post/).click();
  await page.getByRole("dialog").getByRole("listitem").getByRole("button").first().click();
  const letter = page.frameLocator("iframe");
  await expect(letter.locator("body")).toContainText(site.address);
  return letter;
}

/** The six digits of the newest mail. */
async function codeByMail(page: Page): Promise<string> {
  const words = await (await post(page)).locator("body").innerText();
  await page.keyboard.press("Escape");
  const [code = ""] = /\b\d{3}\s?\d{3}\b/.exec(words) ?? [];
  expect(code).toMatch(/\d{3}/);
  return code.replace(/\s/, "");
}

async function typeCode(page: Page, code: string) {
  await page.getByRole("textbox").first().click();
  await page.keyboard.type(code);
}

/**
 * Its end comes without a word to this page, as when somebody signs out all others from another device. The lock is
 * the one of the sample: whatever the page is still asking for would write the old state over it.
 */
async function endAllVisits(page: Page) {
  await page.evaluate(() =>
    navigator.locks.request("sample-database", () => {
      const data = JSON.parse(localStorage.getItem("sample-database") ?? "");
      for (const visit of data.visits) visit.endsAt = 0;
      localStorage.setItem("sample-database", JSON.stringify(data));
    }),
  );
}

/** Everything that a browser keeps of a page after somebody has left it. */
async function kept(page: Page): Promise<string> {
  let all = "";
  // Some pages go on by themselves, such as the one that waits for a mail, and then it has to be read once more.
  await expect(async () => {
    all = await page.evaluate(async () => {
      // The empty page from before the first one keeps nothing, and WebKit refuses to look.
      if (location.href === "about:blank") return "";
      const databases = (await indexedDB.databases?.()) ?? [];
      return JSON.stringify([
        { ...localStorage },
        { ...sessionStorage },
        document.cookie,
        location.href,
        history.state,
        databases,
        await caches.keys(),
      ]);
    });
  }).toPass();
  return all;
}

test.describe("server", serverTests);

test.describe("getting in", () => {
  test("a new account leaves neither its password nor its link anywhere", async ({ page }) => {
    const said: string[] = [];
    const visited: string[] = [];
    page.on("console", (message) => said.push(message.text()));
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) visited.push(frame.url());
    });
    await open(page, "/sign-up", "out");
    const secret = "a wet dog in the hall";
    await page.getByLabel(/name/i).first().fill("Greta Olufsen");
    await page.getByLabel("Email address").fill("greta@people.example");
    await page.getByLabel("Password", { exact: true }).fill(secret);
    await button(page, /create|sign up/i).click();
    await isAt(page, "/sign-up/inbox");
    await expect(page.locator("main")).toContainText("greta@people.example");

    const link = (await post(page)).getByRole("link", { name: /it is mine/ }).first();
    const href = (await link.getAttribute("href")) ?? "";
    const [, hidden = ""] = href.split("#");
    expect(hidden.length).toBeGreaterThan(24);
    await link.click();
    await expect(title(page)).toHaveText("Is this your address?");
    await isAt(page, "/confirm");
    // Opened again in the middle, it still knows which mail it was.
    await page.reload();
    await button(page, /open my account/).click();
    await isAt(page, "/keys");
    await expect(page.locator("main")).toContainText("Greta’s place");

    for (const place of [await kept(page), said.join("\n")]) {
      expect(place).not.toContain(secret);
      expect(place).not.toContain(hidden);
    }
    // Neither does the way back lead over it.
    for (let step = 0; step < 4; step += 1) {
      await page.goBack().catch(() => null);
      if (page.url() === "about:blank") break;
      expect(page.url()).not.toContain(hidden);
      expect(await kept(page)).not.toContain(hidden);
    }
    expect(visited.filter((url) => url.includes(secret))).toEqual([]);

    await page.goto(href);
    await expect(title(page)).toHaveText("That is done already");
  });

  test("leads to the door and back to the same place, and says no more than it has to", async ({
    page,
  }) => {
    await open(page, "/settings/security", "out");
    const next = `?next=${encodeURIComponent(`${root}/settings/security/`)}`;
    await isAt(page, "/sign-in", next);
    const field = page.getByLabel("Password", { exact: true });
    await signIn(page, "nobody", "wrong");
    await expect(field).toHaveAccessibleDescription(/don’t match/);
    const unknown = await page.locator("main").innerText();
    await signIn(page, "maren", "wrong");
    await expect(button(page, "Sign in")).toBeEnabled();
    await expect(field).toHaveAccessibleDescription(/don’t match/);
    expect(await page.locator("main").innerText()).toBe(unknown);
    await signIn(page, "maren");
    await isAt(page, "/sign-in/code", next);
    const code = await codeByMail(page);
    // A reload in the middle of it asks for the same code.
    await page.reload();
    await typeCode(page, code);
    await isAt(page, "/settings/security");
    expect(await kept(page)).not.toContain(code);
  });

  test("puts no password into the address when somebody is faster than the scripts", async ({
    page,
  }) => {
    await open(page, "/sign-in", "out");
    // They never come.
    await page.route(/\.js(?:\?.*)?$/, (route) => route.abort());
    for (const path of ["/sign-in", "/sign-up"]) {
      await go(page, path);
      await page.getByLabel("Email address").fill(`nour@${at}`);
      const word = page.getByLabel("Password", { exact: true });
      await word.fill(password);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.isNavigationRequest()),
        word.press("Enter"),
      ]);
      expect([sent.method(), new URL(sent.url()).search], path).toEqual(["POST", ""]);
      await expect.poll(() => new URL(page.url()).search).toBe("");
    }
  });

  test("says nothing of a fault to whoever is led to the door", async ({ page }) => {
    // It would stand there for a tenth of a second, and a screen reader would read it out all the same.
    await page.addInitScript(() => {
      const seen = new Set<string>();
      Object.assign(window, { seen });
      new MutationObserver(() => {
        const words = document.querySelector("main")?.textContent ?? "";
        for (const fault of ["didn’t load", "No answer"])
          if (words.includes(fault)) seen.add(fault);
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
    for (const path of ["/keys", "/settings/security", "/settings/members", "/settings/billing"]) {
      await open(page, path, "out");
      await expect(title(page), path).toHaveText(`Sign in to ${site.name}`);
      const seen = await page.evaluate(() => [
        ...(window as unknown as { seen: Set<string> }).seen,
      ]);
      expect(seen, path).toEqual([]);
    }
  });

  test("a new password comes by mail, and a second link beside the first counts", async ({
    page,
  }) => {
    await open(page, "/forgot-password", "out");
    await page.getByLabel("Email address").fill(`maren@${at}`);
    await button(page, /send|link/i).click();
    await expect(title(page)).not.toHaveText(/forgot/i);
    const letter = await post(page);
    await letter
      .getByRole("link", { name: /Choose a password/ })
      .first()
      .click();
    await isAt(page, "/new-password");
    const word = "three blue bicycles left";
    await page.getByLabel("New password", { exact: true }).fill(word);
    // The page of another mail in the same window: only the end of the address changes.
    await page.evaluate(() => {
      window.location.hash = "e999.AAAAAAAAAAAAAAAAAAAAAAAAAA";
    });
    await expect(page.getByLabel("New password", { exact: true })).toHaveCount(0);
    expect(page.url()).not.toContain("AAAA");
    await expect(page.getByRole("link", { name: /link|mail/i }).first()).toHaveAttribute(
      "href",
      new RegExp(`^${pages.forgotPassword.href.replace(/^.*(?=\/f)/, ".*")}`),
    );
  });

  test("a link that was opened for somebody else waits until they are signed in", async ({
    page,
  }) => {
    await open(page, "/invite", "out+invite:other");
    await expect(page.locator("main")).toContainText("signed in as nour@");
    await expect(button(page, /^Join/)).toHaveCount(0);
  });

  test("says who is signed in already, and lets them go on", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "/sign-in", "owner");
    // The sample is there once its words are gone from the address.
    await isAt(page, "/sign-in");
    await page.evaluate(() =>
      navigator.locks.request("sample-database", () => {
        const data = JSON.parse(localStorage.getItem("sample-database") ?? "");
        for (const { profile } of data.people)
          profile.name = "Friederike Schwalbensteig-Oberländerhausen";
        localStorage.setItem("sample-database", JSON.stringify(data));
      }),
    );
    await page.reload();
    const link = page.getByRole("link", { name: "Go on" });
    // A long name may not push the link out of sight.
    await expect(link).toBeInViewport({ ratio: 1 });
    await link.click();
    await isAt(page, "/keys");
  });
});

test.describe("while somebody is in", () => {
  test("the mail of an invitation is a way back in, also after they have joined", async ({
    page,
  }) => {
    await open(page, "/settings/members", "owner+proven");
    const addresses = page.getByRole("textbox", { name: "Email addresses" });
    await addresses.fill("wendeline@people.example");
    await addresses.press("Enter");
    await button(page, "Send 1 invitation").click();
    await expect(page.locator("main")).toContainText("1 invitation is on its way");
    const link = (await post(page)).getByRole("link").first();
    const href = (await link.getAttribute("href")) ?? "";
    await page.keyboard.press("Escape");
    await button(page, /^Account: /).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await isAt(page, "/sign-in");
    await page.goto(href);
    await page.getByLabel("Your name").fill("Wendeline Osk");
    await page.getByLabel("Password", { exact: true }).fill("a wet dog in the hall");
    await button(page, /join/).click();
    await isAt(page, "/keys");
    for (const again of [() => page.goBack(), () => page.goto(href)]) {
      await again();
      await expect(page.locator("main")).toContainText("Have you joined already?");
      await page.getByRole("link", { name: "Sign in" }).click();
      await expect(page.locator("main")).toContainText("Wendeline Osk");
      await page.getByRole("link", { name: "Go on" }).click();
      await isAt(page, "/keys");
    }
  });

  test("a session that ends while somebody types keeps their words", async ({ page }) => {
    await open(page, "/settings/profile", "holder+short:4");
    await nickname(page).fill("Nour, or No");
    const again = page.getByRole("alertdialog", { name: /sign|end|out/i });
    await expect(button(page, "Sign in again")).toBeVisible();
    await again.getByLabel("Password", { exact: true }).fill("wrong");
    await button(page, "Sign in again").click();
    await expect(again).toContainText("isn’t your password");
    await again.getByLabel("Password", { exact: true }).fill(password);
    await button(page, "Sign in again").click();
    await expect(again).toHaveCount(0);
    await expect(nickname(page)).toHaveValue("Nour, or No");
    await isAt(page, "/settings/profile");
    expect(await kept(page)).not.toContain(password);
  });

  test("what is saved after the end of a session is saved once somebody is in again", async ({
    page,
  }) => {
    await open(page, "/settings/profile", "holder");
    await nickname(page).fill("Not lost");
    await endAllVisits(page);
    await button(page, /^Save/).first().click();
    const again = page.getByRole("alertdialog");
    await again.getByLabel("Password", { exact: true }).fill(password);
    await button(page, "Sign in again").click();
    await expect(again).toHaveCount(0);
    await page.reload();
    await expect(nickname(page)).toHaveValue("Not lost");
  });

  test("saves nothing for somebody who has signed in meanwhile in another tab", async ({
    page,
    context,
  }) => {
    await open(page, "/settings/profile", "holder");
    await nickname(page).fill("Written by Nour");
    const other = await context.newPage();
    await open(other, "/keys", "+guest");
    await expect(button(other, /Tobiah/)).toBeVisible();
    await button(page, /^Save/).first().click();
    await expect(page.getByRole("alertdialog")).toContainText("Somebody else has signed in");
    await button(page, "Back to the page").click();
    await expect(nickname(page)).toHaveValue("Written by Nour");
    await go(other, "/settings/profile");
    await expect(nickname(other)).toHaveValue("Tobiah");
  });

  test("the keys keep their words whole on a phone with large text", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "/keys", "owner");
    const keys = page.locator("main ul > li");
    const inOneRow = () =>
      keys.evaluateAll(([first, ...rest]) => {
        const top = first?.getBoundingClientRect().top;
        return 1 + rest.filter((each) => each.getBoundingClientRect().top === top).length;
      });
    await expect(keys).toHaveCount(8);
    expect(await inOneRow()).toBe(2);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await inOneRow()).toBe(1);
  });

  test("a long word on a button at the door stays on it", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "/settings/plan/end", "owner");
    const end = button(page, /^End it on/);
    await expect(end).toBeVisible();
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await end.evaluate((it) => it.scrollWidth - it.clientWidth)).toBeLessThanOrEqual(0);
  });

  test("the search in the settings leads to things that are there", async ({ page }) => {
    await open(page, "/settings", "owner");
    const found = new Set<string>();
    for (const letter of "aeioutnspwb") {
      await page.getByRole("searchbox").fill(letter);
      const hits = page.locator("[data-settings-hits] a");
      await expect(hits.first()).toBeVisible();
      for (const hit of await hits.all()) found.add((await hit.getAttribute("href")) ?? "");
    }
    const places = [...found].filter((href) => href.includes("#")).sort();
    expect(places).toHaveLength(19);
    for (const href of places) {
      const [path = "", place] = href.split("#");
      const wanted = `${path.replace(/\/?$/, "/")}`;
      if (new URL(page.url()).pathname !== wanted) {
        await page.goto(new URL(wanted, page.url()).href);
      }
      await expect(page.locator(`[id="${place}"]`), href).toHaveCount(1);
    }
  });

  test("signing out empties the page, also behind the Back button", async ({ page }) => {
    await open(page, "/settings/profile", "owner");
    await expect(page.locator("main").getByRole("textbox").first()).toHaveValue(/Odile/);
    await go(page, "/keys");
    await expect(page.locator("main")).toContainText("Kiln room");
    await button(page, /Odile/).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await isAt(page, "/sign-in");
    await page.goBack();
    await isAt(page, "/sign-in", `?next=${encodeURIComponent(`${root}/settings/profile/`)}`);
    await expect(page.locator("body")).not.toContainText("Odile Varnham");
  });

  test("asks who it is before the second step goes, and stops when nobody says it", async ({
    page,
  }) => {
    await open(page, "/settings/security/second-step", "owner");
    await button(page, "Turn it off").click();
    const asked = page.getByRole("dialog").or(page.getByRole("alertdialog"));
    await expect(asked).toContainText(/password|code/i);
    await page.keyboard.press("Escape");
    await expect(title(page)).toHaveText("You have a second step");
    await button(page, "Turn it off").click();
    await asked.getByLabel("Password", { exact: true }).fill(password);
    await asked.getByRole("button", { name: /go on|confirm|check/i }).click();
    await expect(title(page)).toHaveText("Your second step is off");
  });

  test("whoever was asked who they are goes on with the keyboard where they were", async ({
    page,
  }) => {
    const field = page.getByLabel("Password", { exact: true });
    await open(page, "/settings/plan", "owner+card-refused");
    await button(page, "One more person").click();
    const pay = button(page, /^Pay £/);
    await pay.press("Enter");
    await expect(field).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(field).toHaveCount(0);
    await expect(pay).toBeFocused();
    await pay.press("Enter");
    await expect(field).toBeFocused();
    await page.keyboard.type(password);
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toContainText("Your bank has refused it");
    await expect(pay).toBeFocused();
    // The same after the end of a session.
    await open(page, "/settings/profile", "holder");
    await nickname(page).fill("Nour, or No");
    await endAllVisits(page);
    await nickname(page).press("Enter");
    await expect(field).toBeFocused();
    await page.keyboard.type(password);
    await page.keyboard.press("Enter");
    await expect(field).toHaveCount(0);
    await expect(nickname(page)).toBeFocused();
  });

  test("what comes in the place of a pressed button has the focus", async ({ page }) => {
    await open(page, "/settings/security/second-step", "owner+proven");
    await button(page, "Turn it off").press("Enter");
    await expect(title(page)).toHaveText("Your second step is off");
    await expect(title(page)).toBeFocused();
    await open(page, "/settings/plan/end", "owner+proven");
    await button(page, /^End it on/).press("Enter");
    await expect(title(page)).toContainText("ends on");
    await expect(title(page)).toBeFocused();
  });

  test("the code after the password has the focus when a session has ended", async ({ page }) => {
    await open(page, "/settings/profile", "owner+short:4");
    await expect(page.getByLabel("Password", { exact: true })).toBeFocused();
    await page.keyboard.type(password);
    await page.keyboard.press("Enter");
    await expect(page.getByLabel("Code from your app")).toBeFocused();
  });

  test("closes an account when it was ticked and proven, and then nobody is in any more", async ({
    page,
    context,
  }) => {
    await open(page, "/settings/profile/close", "holder");
    const other = await context.newPage();
    await open(other, "/keys", "+");
    await expect(button(other, /Nour/)).toBeVisible();
    await button(page, "Close it for good").click();
    await expect(page.getByRole("alert").filter({ hasText: "Tick the box first" })).toBeVisible();
    await page.getByRole("checkbox", { name: /I want to close the account of/ }).check();
    await button(page, "Close it for good").click();
    const asked = page.getByRole("dialog").or(page.getByRole("alertdialog"));
    await asked.getByLabel("Password", { exact: true }).fill(password);
    await asked.getByRole("button", { name: "Go on" }).click();
    await expect(title(page)).toHaveText("Your account is closed");
    // The other window hears of it at once, and this one asks nobody to sign in to an account that is gone.
    await expect(other.getByRole("alertdialog")).toBeVisible();
    await page.evaluate(() => {
      window.dispatchEvent(new Event("blur"));
      const { now } = Date;
      Date.now = () => now() + 60_000;
      window.dispatchEvent(new Event("focus"));
    });
    // So long an answer of the sample takes at most.
    await page.waitForTimeout(1500);
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(button(page, /Nour/)).toHaveCount(0);
    await page.getByRole("link", { name: "Keys" }).click();
    await isAt(page, "");
    await go(other, "/settings");
    await isAt(other, "/sign-in", `?next=${encodeURIComponent(`${root}/settings/`)}`);
  });

  test("the only owner can neither leave nor close their account", async ({ page }) => {
    await open(page, "/settings/profile/close", "owner+proven");
    await expect(title(page)).toHaveText("You can’t leave yet");
    await expect(button(page, "Close it for good")).toHaveCount(0);
    await go(page, "/settings/members");
    await expect(page.locator("main")).toContainText("Odile Varnham");
  });

  test("closes to each role what is closed on the server, and says whom to ask", async ({
    page,
  }) => {
    await open(page, "/settings/billing", "holder");
    await expect(page.locator("main")).toContainText(/closed for you/);
    await expect(page.getByRole("link", { name: "Write to Odile Varnham" })).toHaveAttribute(
      "href",
      `mailto:odile@${at}`,
    );
    await go(page, "/settings/members");
    await expect(page.locator("main")).toContainText("Bram Kettlestone");
    // What the server keeps to itself isn't guessed: no second step that somebody hasn't, no "0" for two invited.
    await expect(page.getByRole("columnheader", { name: "Second step" })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: /^Invited/ })).toHaveCount(0);
    await open(page, "/settings/members", "guest");
    await expect(page.locator("main")).toContainText(
      "you see the owners of the place and yourself",
    );
    await expect(page.locator("main")).not.toContainText("seats are taken");
    await expect(page.locator("main")).not.toContainText("Bram Kettlestone");
    await expect(page.locator("#invite")).toHaveCount(0);
  });
});

test.describe("each role", () => {
  for (const who of ["admin", "bookkeeping", "holder", "guest"]) {
    test(`finds no way to a page that is closed: ${who}`, async ({ page }) => {
      await open(page, "/keys", who);
      const found = new Map<string, string>();
      for (const path of [
        "/keys",
        ...["", "/profile", "/security", "/members", "/billing"].map((each) => `/settings${each}`),
      ]) {
        await go(page, path);
        await expect(page.locator(".animate-pulse")).toHaveCount(0);
        // What the list of the settings shows with a lock says so, and whom to ask.
        const links = page.locator(`a[href^="${root}"]`).filter({ hasNotText: "closed for you" });
        for (const href of await links.evaluateAll((all) =>
          all.map((each) => (each as HTMLAnchorElement).pathname),
        )) {
          found.set(href.replace(/\/$/, "").slice(root.length), path);
        }
      }
      for (const [path, from] of found) {
        if (!path.startsWith("/settings/")) continue;
        await go(page, path);
        await expect(title(page), `${from} leads to ${path}`).toHaveCount(1);
        await expect(page.locator(".animate-pulse")).toHaveCount(0);
        await expect(page.locator("main"), `${from} leads to ${path}`).not.toContainText(
          / is closed for you|Only owners can/,
        );
      }
    });
  }

  test("reads only what is true for them", async ({ page }) => {
    await open(page, "/keys", "guest");
    await expect(page.locator("main")).toContainText("that somebody has given you");
    await open(page, "/settings/profile/close", "holder");
    await expect(page.locator("main")).toContainText(
      "stays with Quillet Yard, but without your name",
    );
    await open(page, "/settings/profile/close", "new");
    await expect(page.locator("main")).toContainText("so it goes with you");
    // There is no panel to invite anybody, so the search knows nothing of one.
    await open(page, "/settings", "holder");
    await page.getByRole("searchbox").fill("invite");
    await expect(page.locator("[data-settings-hits]").getByText("Invite people")).toHaveCount(0);
  });
});

test.describe("money", () => {
  const more = async (page: Page) => {
    await button(page, "One more person").click();
    await expect(button(page, "One more person")).toBeEnabled();
  };
  const pay = (page: Page) => button(page, /^Pay £[\d.]+ and change$/);
  const bills = async (page: Page) => {
    await go(page, "/settings/billing/bills");
    const rows = page.locator("main li").filter({ hasText: /SNK-/ });
    await expect(rows.first()).toBeVisible();
    return rows.count();
  };

  test("shows today's sum before anybody pays, and writes one bill over the same", async ({
    page,
  }) => {
    await open(page, "/settings/plan", "owner+proven");
    await more(page);
    const words = await pay(page).innerText();
    const [sum = ""] = /£[\d.]+/.exec(words) ?? [];
    await pay(page).click();
    await expect(page.locator("main")).toContainText("Done. You have Terrace now.");
    expect(await bills(page)).toBe(10);
    await expect(page.locator("main li").filter({ hasText: "SNK-0032" })).toContainText(sum);
  });

  test("a card that is refused is no payment, and says what to do", async ({ page }) => {
    await open(page, "/settings/plan", "owner+proven+card-refused");
    await more(page);
    await pay(page).click();
    await expect(page.locator("main")).toContainText("Your bank has refused it");
    await expect(pay(page)).toBeEnabled();
    expect(await bills(page)).toBe(9);
  });

  test("a bank that answers late is waited for, and is paid once", async ({ page }) => {
    await open(page, "/settings/plan", "owner+proven+card-late");
    await more(page);
    await pay(page).click();
    await expect(page.locator("main")).toContainText("Done. You have Terrace now.", {
      timeout: 30_000,
    });
    expect(await bills(page)).toBe(10);
  });

  test("a bank that says no after a while says it here, and to whoever comes back later", async ({
    page,
  }) => {
    await open(page, "/settings/plan", "owner+proven+card-late-refused");
    await more(page);
    await pay(page).click();
    await expect(page.locator("main")).toContainText("Your bank has refused it", {
      timeout: 30_000,
    });
    await expect(pay(page)).toBeEnabled();
    // Once is enough: the button has said it.
    const no = "Your bank has refused the payment for the change of your plan";
    await expect(page.locator("main")).not.toContainText("Your bank hasn’t answered yet");
    await expect(page.locator("main")).not.toContainText(no);
    await pay(page).click();
    await expect(page.locator("main")).toContainText("Your bank hasn’t answered yet");
    // Whoever loads the page anew in the middle of it has lost the button that waited.
    await page.reload();
    await expect(page.locator("main")).toContainText("Your bank hasn’t answered yet");
    await expect(page.locator("main")).toContainText(no, { timeout: 30_000 });
    await expect(page.locator("main")).not.toContainText("Your bank hasn’t answered yet");
    await go(page, "/settings/billing");
    await expect(page.locator("main")).toContainText(no);
    expect(await bills(page)).toBe(9);
  });

  test("silence says that it may have been paid, and another try pays nothing more", async ({
    page,
  }) => {
    await open(page, "/settings/plan", "owner+proven+card-lost");
    await more(page);
    await pay(page).click();
    await expect(page.locator("main")).toContainText("it may have been paid or not");
    await pay(page).click();
    await expect(page.locator("main")).toContainText("Done. You have Terrace now.");
    expect(await bills(page)).toBe(10);
  });

  test("a missing payment is made good with another card", async ({ page }) => {
    await open(page, "/settings/billing", "owner+proven+failed");
    await expect(page.locator("main")).toContainText("£30.00");
    await button(page, /card/i).first().click();
    await isAt(page, "/sample/card", `?back=${encodeURIComponent(`${root}/settings/billing`)}`);
    // It takes no number, so that nobody types a true one.
    await expect(page.locator("input")).toHaveCount(0);
    await button(page, /1881/).click();
    await isAt(page, "/settings/billing");
    await expect(page.locator("main")).toContainText("1881");
    await expect(page.locator("main")).not.toContainText("refused the card");
  });

  const payIt = (page: Page) => button(page, "Pay £30.00");
  /** How many bills there are, and how many of them nobody has paid. */
  const counted = async (page: Page) => {
    const all = await bills(page);
    return [
      all,
      await page
        .locator("main li")
        .filter({ hasText: /SNK-.*Not paid/s })
        .count(),
    ];
  };

  test("the mail about a missing payment leads over the door to one button that pays it", async ({
    page,
  }) => {
    await open(page, "/sign-in", "out+failed");
    const letter = await post(page);
    await letter.getByRole("link", { name: "Pay the bill" }).first().click();
    // The link opens nothing by itself.
    const next = `?next=${encodeURIComponent(`${root}/settings/billing/pay`)}`;
    await isAt(page, "/sign-in", next);
    await signIn(page, "imke");
    await isAt(page, "/sign-in/code", next);
    await typeCode(page, await codeByMail(page));
    await isAt(page, "/settings/billing/pay");
    await expect(title(page)).toHaveText("We couldn’t charge £30.00");
    await payIt(page).click();
    await expect(title(page)).toHaveText("Paid");
    await expect(title(page)).toBeFocused();
    expect(await counted(page)).toEqual([9, 0]);
  });

  test("a line on the first page says that a payment is missing, until it is there", async ({
    page,
  }) => {
    await open(page, "/keys", "owner+failed");
    const bar = page.getByRole("region", { name: "Payment" });
    await expect(bar).toContainText("£30.00 didn’t go through");
    await bar.getByRole("link", { name: "Pay now" }).click();
    await isAt(page, "/settings/billing/pay");
    await payIt(page).click();
    await expect(title(page)).toHaveText("Paid");
    await page.getByRole("link", { name: "Keys" }).click();
    await expect(page.locator("main")).toContainText("Kiln room");
    await expect(bar).toHaveCount(0);
    // Whoever can't pay it isn't told.
    await open(page, "/keys", "holder+failed");
    await expect(page.locator("main")).toContainText("Kiln room");
    await expect(bar).toHaveCount(0);
    await go(page, "/settings/billing/pay");
    await expect(title(page)).toHaveText("Only owners and bookkeeping see the bills");
    await expect(page.locator("main")).not.toContainText("£");
  });

  test("a card that is refused again charges nothing, and can be tried once more", async ({
    page,
  }) => {
    await open(page, "/settings/billing/pay", "owner+failed+card-refused");
    await payIt(page).click();
    await expect(page.locator("main")).toContainText("Your bank has refused it");
    await expect(page.locator("main")).toContainText("Nothing was charged");
    await expect(payIt(page)).toBeEnabled();
    expect(await counted(page)).toEqual([9, 1]);
  });

  test("a bill whose payment is under way is offered to nobody a second time", async ({
    page,
    context,
  }) => {
    await open(page, "/settings/billing/pay", "owner+failed+card-late");
    const other = await context.newPage();
    await open(other, "/settings/billing/pay", "+");
    await expect(payIt(other)).toBeEnabled();
    await payIt(page).click();
    await expect(page.locator("main")).toContainText("Please don’t pay again");
    // The other window doesn't know of it yet. It pays nothing either.
    await payIt(other).click();
    await expect(other.locator("main")).toContainText("Please don’t pay again");
    await page.reload();
    await expect(title(page)).toHaveText("A payment of £30.00 is under way");
    await expect(payIt(page)).toHaveCount(0);
    for (const each of [page, other]) {
      await expect(title(each)).toHaveText("Paid", { timeout: 30_000 });
    }
    expect(await counted(page)).toEqual([9, 0]);
  });

  test("silence is looked into, and isn't paid a second time", async ({ page }) => {
    await open(page, "/settings/billing/pay", "owner+failed+card-lost");
    await payIt(page).click();
    await expect(title(page)).toHaveText("Paid");
    expect(await counted(page)).toEqual([9, 0]);
  });

  test("another card asks who it is, pays the bill and leads back to it", async ({ page }) => {
    await open(page, "/settings/billing/pay", "owner+failed");
    await page.getByText("Another card", { exact: true }).click();
    await payIt(page).click();
    const asked = page.getByRole("dialog").or(page.getByRole("alertdialog"));
    await expect(asked).toContainText(/password|code/i);
    await page.keyboard.press("Escape");
    await expect(page.locator("main")).toContainText("Another card needs your password or a code");
    await payIt(page).click();
    await asked.getByLabel("Password", { exact: true }).fill(password);
    await asked.getByRole("button", { name: /go on|confirm|check/i }).click();
    const rest = `?back=${encodeURIComponent(`${root}/settings/billing/pay`)}`;
    await isAt(page, "/sample/card", rest);
    // Somebody goes back without one, and the button isn't stuck.
    await page.goBack();
    await isAt(page, "/settings/billing/pay");
    await expect(payIt(page)).toBeEnabled();
    await page.getByText("Another card", { exact: true }).click();
    await payIt(page).click();
    await isAt(page, "/sample/card", rest);
    await button(page, /1881/).click();
    await isAt(page, "/settings/billing/pay");
    await expect(title(page)).toHaveText("Paid");
    expect(await counted(page)).toEqual([9, 0]);
  });

  test("the page with all bills says so, whether its address ends in a slash or not", async ({
    page,
  }) => {
    await open(page, "/settings/billing/bills", "owner");
    await expect(page.locator("main")).toContainText("Paid");
    await expect(title(page)).toHaveText(pages.bills.title);
  });

  test("says why the next payment isn't what the plan costs now", async ({ page }) => {
    await open(page, "/settings/billing", "owner+coming");
    await expect(page.locator("main")).toContainText("£300.00");
    await expect(page.locator("main")).toContainText(
      /From \d+ \w+ \d{4} you have Terrace for 10 people, paid by the year\./,
    );
    await open(page, "/settings/billing", "owner");
    await isAt(page, "/settings/billing");
    await page.evaluate(() =>
      navigator.locks.request("sample-database", () => {
        const data = JSON.parse(localStorage.getItem("sample-database") ?? "");
        for (const { plan } of data.places) if (plan.status === "active") plan.credit = 800;
        localStorage.setItem("sample-database", JSON.stringify(data));
      }),
    );
    await page.reload();
    await expect(page.locator("main")).toContainText("£22.00");
    await expect(page.locator("main")).toContainText("£8.00 is left over from before");
  });

  test("whoever opens a bill with the keyboard goes on at the bill, and back at the list", async ({
    page,
  }) => {
    await open(page, "/settings/billing/bills", "owner");
    await page.getByRole("link", { name: "SNK-0030" }).press("Enter");
    await expect(page.getByRole("region", { name: "Bill SNK-0030" })).toBeFocused();
    await page.getByRole("link", { name: "Back to all bills" }).press("Enter");
    await expect(page.getByRole("region", { name: "All bills" })).toBeFocused();
  });

  test("a bill is one sheet of paper", async ({ page, browserName }) => {
    await open(page, "/settings/billing/bills", "owner");
    await page.getByRole("link", { name: "SNK-0031" }).click();
    await expect(page.locator("main")).toContainText("Quillet Yard Ltd");
    await expect(page.locator("main")).toContainText(site.address.split(", ")[1] ?? "");
    await page.emulateMedia({ media: "print" });
    // Nothing else is on the sheet, on narrow paper or on wide paper.
    await expect(page.getByRole("navigation")).toHaveCount(0);
    await expect(page.getByRole("link")).toHaveCount(0);
    await expect(title(page)).toBeHidden();
    const { pathname, search } = new URL(page.url());
    expect(pathname + search).toBe(`${root}/settings/billing/bills/?number=SNK-0031`);
    // Only Chromium makes a file of the sheets for a test.
    if (browserName !== "chromium") return;
    const sheets = (await page.pdf({ format: "A4" })).toString("latin1");
    expect(sheets.match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  });
});

test.describe("states", () => {
  needsBuild(id);
  const parts = 4;
  for (let part = 0; part < parts; part += 1) {
    test(`each has a page that says what it is, part ${part + 1}`, async ({ page }) => {
      const said: string[] = [];
      page.on("pageerror", (error) => said.push(error.message));
      page.on("console", (message) => {
        // The browser itself notes each answer of a file that isn't there.
        if (["error", "warning"].includes(message.type())) said.push(message.text());
      });
      await open(page, "/sample");
      const all = await page
        .locator("main a[rel=external]")
        .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
      expect(all.length).toBeGreaterThan(79);
      for (const href of all.filter((_, at) => at % parts === part)) {
        const [path = "", words = ""] = href.split("?pretend=");
        await page.goto(new URL(`${path}/?pretend=${words}+slow:1`, page.url()).href);
        await expect(page, href).toHaveURL((url) => !url.searchParams.has("pretend"));
        // It has seen in another tab that the account is ready, and goes on to the keys. Nobody is signed in there.
        if (words.endsWith("inbox:confirmed"))
          await expect(page, href).toHaveURL(/\/sign-in\/?\?next=/);
        await expect(title(page), href).toHaveCount(1);
        await expect(title(page), href).toHaveText(/\w/);
        await expect(page.locator("main .animate-pulse"), href).toHaveCount(0);
        expect(said, href).toEqual([]);
      }
    });
  }

  test("has the seventeen mails, each with a subject, a text and no address that is broken", async ({
    page,
  }) => {
    await open(page, "/sample");
    const mails = page.locator("button[aria-pressed]");
    await expect(mails).toHaveCount(17);
    for (const mail of await mails.all()) {
      await mail.click();
      const letter = page.locator("iframe");
      await expect(letter).toHaveAttribute("title", await mail.innerText());
      const body = page.frameLocator("iframe").locator("body");
      await expect(body).toContainText(site.address);
      await expect(body).not.toContainText(/undefined|\[object|NaN/);
      const links = await body
        .locator("a[href]")
        .evaluateAll((all) => all.map((each) => each.getAttribute("href") ?? ""));
      for (const href of links) expect(href).toMatch(/^(?:https?:\/\/|mailto:)[^\s]+$/);
    }
  });
});
