import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("message-form");
const everywhere = { tag: "@engines" };

const field = (page: Page, name: string) => page.getByRole("textbox", { name });
const button = (page: Page) => page.getByRole("button", { name: "Send message" });
const box = async (locator: ReturnType<Page["locator"]>) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};
const setWidth = (page: Page, width: number) =>
  page.getByTestId("box").evaluate((node, width) => {
    node.style.width = `${width}px`;
  }, width);
const fill = async (page: Page, email = "ines@example.com") => {
  await field(page, "Name").fill("Ines Duarte");
  await field(page, "Email address").fill(email);
  await field(page, "Message").fill("Is the workshop open on Saturday?");
};
const sent = async (page: Page) => JSON.parse((await page.locator("output").textContent()) ?? "");

test(
  "two fields share a row by the width of the form, not of the window",
  everywhere,
  async ({ page }) => {
    await open(page, "Basic");
    const name = field(page, "Name");
    const email = field(page, "Email address");
    await setWidth(page, 448);
    let [first, second] = [await box(name), await box(email)];
    expect(second.y).toBeCloseTo(first.y, 0);
    expect(second.x - first.right).toBeCloseTo(16, 0);
    expect(second.width).toBeCloseTo(first.width, 0);
    expect((await box(field(page, "Message"))).width).toBeCloseTo(448, 0);
    await setWidth(page, 440);
    [first, second] = [await box(name), await box(email)];
    expect(second.y).toBeGreaterThan(first.bottom);
    expect(second.width).toBeCloseTo(440, 0);
    // The button is as wide as its words where there is room beside it.
    expect((await box(button(page))).width).toBeLessThan(200);
  },
);

test("the space between two rows is 24px, however the fields are laid out", async ({ page }) => {
  for (const [scene, before] of [
    ["Basic", "Name"],
    ["Stacked", "Email address"],
  ] as const) {
    await open(page, scene);
    const label = page.locator("[data-slot=field-label]", { hasText: "Message" });
    const gap = (await box(label)).y - (await box(field(page, before))).bottom;
    expect(gap, scene).toBeCloseTo(24, 0);
  }
});

test("nothing below it moves when the answer comes", everywhere, async ({ page }) => {
  await open(page, "Basic");
  const below = async () => (await box(page.getByTestId("below"))).y;
  const calm = await below();
  await fill(page);
  await button(page).click();
  const title = page.getByRole("heading", { name: "We have your message" });
  await expect(title).toBeFocused();
  expect(await below()).toBe(calm);
  await expect(button(page)).toBeHidden();
  await expect(page.locator("[data-slot=message-form-sent]")).toContainText(
    "The answer goes to ines@example.com. We answer within two working days.",
  );
  expect(await sent(page)).toMatchObject({
    name: "Ines Duarte",
    email: "ines@example.com",
    message: "Is the workshop open on Saturday?",
  });
  // The fields under the answer are no stops for the Tab key.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Send another" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(field(page, "Name")).toBeFocused();
  await expect(field(page, "Message")).toHaveValue("");
  expect(await below()).toBe(calm);
});

test(
  "the answer to a form that is higher than the window is in sight",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 420 });
    await open(page, "Tall");
    await fill(page);
    await button(page).click();
    const title = page.getByRole("heading", { name: "We have your message" });
    await expect(title).toBeFocused();
    await expect(title).toBeInViewport({ ratio: 1 });
  },
);

test("an answer that is higher than the form has the room it needs", async ({ page }) => {
  await open(page, "Draft");
  await field(page, "Email address").fill("ines@example.com");
  await field(page, "Message").fill("Hello");
  await setWidth(page, 160);
  await button(page).click();
  const answer = page.locator("[data-slot=message-form-sent]");
  await expect(answer).toBeVisible();
  expect((await box(answer)).bottom).toBeLessThanOrEqual((await box(page.getByTestId("below"))).y);
});

test(
  "keeps every word when sending fails, and the button stays under the finger",
  everywhere,
  async ({ page }) => {
    await open(page, "Basic");
    await fill(page, "off@example.com");
    await button(page).click();
    const problem = page.locator("[data-slot=message-form-problem]");
    await expect(problem).toContainText("Your message wasn't sent.");
    await expect(button(page)).toBeFocused();
    await expect(field(page, "Message")).toHaveValue("Is the workshop open on Saturday?");
    const place = (await box(button(page))).y;
    expect((await box(problem)).bottom).toBeLessThan(place);

    const href = (await page
      .getByRole("link", { name: "hello@example.com" })
      .getAttribute("href")) as string;
    const mail = new URL(href);
    expect(mail.protocol).toBe("mailto:");
    expect(mail.pathname).toBe("hello@example.com");
    expect(mail.searchParams.get("body")).toContain("Is the workshop open on Saturday?");

    // Every step of the next try, for as long as it takes.
    await page.evaluate(() => {
      const button = document.querySelector("[type=submit]");
      const seen = new Set<number>();
      Object.assign(window, { seen });
      new MutationObserver(() => {
        if (button) seen.add(Math.round(button.getBoundingClientRect().y));
      }).observe(document, { subtree: true, childList: true, attributes: true });
    });
    await page.keyboard.press("Enter");
    await expect(page.locator("output")).toContainText("off@example.com");
    await expect(problem).toBeVisible();
    const seen = await page.evaluate(() => [...(window as unknown as { seen: Set<number> }).seen]);
    expect(seen).toEqual([Math.round(place)]);
  },
);

test("an error of the server stands at its field, and goes once that has changed", async ({
  page,
}) => {
  await open(page, "Basic");
  await fill(page, "no@example.com");
  await button(page).click();
  const error = page.locator("[data-slot=field-error]");
  await expect(error).toHaveText("Not this one.");
  await expect(field(page, "Email address")).toBeFocused();
  // Beside a name without an error, the controls stay on one line.
  const [name, email] = [await box(field(page, "Name")), await box(field(page, "Email address"))];
  expect(email.y).toBeCloseTo(name.y, 0);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("ines@example.com");
  await expect(error).toBeHidden();
});

test(
  "the message grows with its text, up to 60% of the window's height",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await open(page, "Basic");
    const message = field(page, "Message");
    const six = (await box(message)).height;
    // Six lines of 20px, and what is around them.
    expect(six).toBeGreaterThan(120);
    expect(six).toBeLessThan(150);
    await message.fill("Line\n".repeat(4));
    expect((await box(message)).height).toBeCloseTo(six, 0);
    await message.fill("Line\n".repeat(10));
    const eleven = (await box(message)).height;
    expect(eleven).toBeGreaterThan(six + 80);
    await message.fill("Line\n".repeat(200));
    await expect.poll(async () => (await box(message)).height).toBeCloseTo(360, 0);
    // The button can still be reached.
    await button(page).scrollIntoViewIfNeeded();
    await expect(button(page)).toBeInViewport();
  },
);

test("counts the characters near the limit alone, below the text", async ({ page }) => {
  await open(page, "Basic");
  const count = page.locator("[data-slot=character-count]");
  const label = page.locator("[data-slot=field-label]", { hasText: "Message" });
  const place = async () => (await box(label)).y;
  const calm = await place();
  await fill(page);
  await field(page, "Message").fill("a".repeat(3000));
  expect((await box(count)).width).toBeLessThanOrEqual(1);
  await field(page, "Message").fill("a".repeat(3990));
  await expect(count.getByText("10 characters left")).toBeVisible();
  expect((await box(count)).y).toBeGreaterThan((await box(field(page, "Message"))).bottom - 1);
  await field(page, "Message").fill("a".repeat(4001));
  await button(page).click();
  await expect(page.getByText("This is too long. Shorten it to send it.")).toBeVisible();
  expect(await place()).toBeCloseTo(calm, 0);
});

test(
  "a field that the answer brings leaves the focus where it is",
  everywhere,
  async ({ page }) => {
    await open(page, "Topics");
    const topic = page.getByRole("combobox");
    await topic.focus();
    await topic.selectOption("Order");
    const number = field(page, "number");
    await expect(number).toBeVisible();
    await expect(topic).toBeFocused();
    const frame = page.locator("[data-slot=native-select]");
    expect((await box(number)).y).toBeCloseTo((await box(frame)).y, 0);
    await page.keyboard.press("Tab");
    await expect(number).toBeFocused();
    await page.keyboard.type("77");
    await field(page, "Message").fill("Hello");
    await topic.selectOption("Other");
    await expect(number).toHaveCount(0);
    await expect(field(page, "Message")).toHaveValue("Hello");
    await topic.selectOption("Order");
    await expect(number).toHaveValue("77");
  },
);

test("a text is back after a reload, and gone after it was sent", everywhere, async ({ page }) => {
  await open(page, "Draft");
  await field(page, "Message").fill("Is the workshop open?");
  await expect
    .poll(() => page.evaluate(() => JSON.stringify(sessionStorage)))
    .toContain("Is the workshop open?");
  await open(page, "Draft");
  await expect(field(page, "Message")).toHaveValue("Is the workshop open?");
  await field(page, "Email address").fill("ines@example.com");
  await button(page).click();
  await expect(page.getByRole("heading")).toBeFocused();
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain("workshop");
});

for (const scene of ["Files", "Upload"]) {
  test(`${scene}: a file arrives with the message`, everywhere, async ({ page }) => {
    await open(page, scene);
    await field(page, "Message").fill("Here it is.");
    await page.locator("input[type=file]").setInputFiles([
      { name: "wheel.png", mimeType: "image/png", buffer: Buffer.from("a") },
      { name: "frame.png", mimeType: "image/png", buffer: Buffer.from("b") },
    ]);
    await button(page).click();
    await expect(page.getByRole("heading")).toBeFocused();
    expect((await sent(page)).files).toEqual(["files: wheel.png", "files: frame.png"]);
  });
}

test(
  "posts without a script, and an empty form is held back then too",
  everywhere,
  async ({ page }) => {
    let body = "";
    let type = "";
    await page.route("**/contact-post", (route) => {
      body = route.request().postDataBuffer()?.toString("utf8") ?? "";
      type = route.request().headers()["content-type"] ?? "";
      return route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><title>Thanks</title>Thanks",
      });
    });
    await open(page, "Posting", { hydrate: "never" });
    await button(page).click();
    await expect(field(page, "Email address")).toBeFocused();
    expect(type).toBe("");
    await field(page, "Email address").fill("ines@example.com");
    await button(page).click();
    await expect(page).toHaveTitle("Thanks");
    expect(new URL(page.url()).search).toBe("");
    expect(type).toContain("multipart/form-data");
    expect(body).toContain("ines@example.com");
  },
);

test(
  "keeps what was typed before React took over, and nothing jumps then",
  everywhere,
  async ({ page }) => {
    for (const width of [320, 820]) {
      await page.setViewportSize({ width, height: 700 });
      await open(page, "Basic", { hydrate: 600 });
      const before = await box(page.getByTestId("below"));
      await field(page, "Message").pressSequentially("Is the workshop");
      await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
      await expect(field(page, "Message")).toHaveValue("Is the workshop");
      await expect(field(page, "Message")).toBeFocused();
      expect((await box(page.getByTestId("below"))).y, `${width}px`).toBe(before.y);
      await page.keyboard.type(" open?");
      await field(page, "Name").fill("Ines Duarte");
      await field(page, "Email address").fill("ines@example.com");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading")).toBeFocused();
      expect((await sent(page)).message).toBe("Is the workshop open?");
    }
  },
);

test("says that there is no connection, and lets people go on", async ({ page, context }) => {
  await open(page, "Basic");
  await context.setOffline(true);
  await expect(page.getByText("You're offline.").first()).toBeVisible();
  await fill(page);
  await context.setOffline(false);
  await expect(page.locator("[data-slot=alert]")).toHaveCount(0);
  await expect(field(page, "Message")).toHaveValue("Is the workshop open on Saturday?");
});

test("long words break, and nothing sticks out of a narrow box", async ({ page }) => {
  await open(page, "LongWords");
  const wrong = async (width: number) => {
    const room = await box(page.getByTestId("box"));
    const out = await page.getByTestId("box").evaluate((node, right) => {
      const parts = [...node.querySelectorAll("[data-slot]:not([data-slot=form-live-error])")];
      return parts
        .filter((part) => part.getBoundingClientRect().right > right + 0.5)
        .map((part) => part.getAttribute("data-slot"));
    }, room.right);
    expect(out, `${width}px`).toEqual([]);
  };
  for (const width of [640, 480, 380, 320, 280, 220]) {
    await setWidth(page, width);
    await wrong(width);
  }
  await page.locator("[type=submit]").click();
  await expect(page.locator("[data-slot=field-error]").first()).toBeVisible();
  await wrong(220);
});

test("isn't squeezed to nothing beside a title", async ({ page }) => {
  await open(page, "InARow");
  await page.getByTestId("row").evaluate((node) => {
    node.style.width = "max-content";
  });
  expect((await box(field(page, "Message"))).width).toBeGreaterThan(200);
});

test("an address reads from the left on a page from the right, and stands at its start", async ({
  page,
}) => {
  await open(page, "Basic", { dir: "rtl" });
  await expect(field(page, "Email address")).toHaveCSS("direction", "ltr");
  await expect(field(page, "Email address")).toHaveCSS("text-align", "right");
  expect((await box(field(page, "Name"))).x).toBeGreaterThan(
    (await box(field(page, "Email address"))).right,
  );
});

test.describe("with forced colours", () => {
  test.use({ forcedColors: "active" });

  test("the count that isn't shown leaves the label alone", async ({ page }) => {
    await open(page, "Basic");
    const label = page.locator("[data-slot=field-label]", { hasText: "Message" });
    // What a browser puts behind a text in these colours must not lie over another one.
    const shown = await label.screenshot();
    await page.locator("[data-slot=character-count]").evaluate((node) => {
      node.style.display = "none";
    });
    expect(shown.equals(await label.screenshot())).toBe(true);
  });

  test("a link in the text shows its focus, also one of the library's", async ({ page }) => {
    await open(page, "Links");
    for (const name of ["What we keep", "what you may ask"]) {
      const link = page.getByRole("link", { name });
      await expect(link).toHaveCSS("outline-style", "none");
      await link.focus();
      await expect(link).toBeFocused();
      await expect(link).not.toHaveCSS("outline-style", "none");
      await expect(link).not.toHaveCSS("outline-width", "0px");
      await expect(link).not.toHaveCSS("outline-color", "rgba(0, 0, 0, 0)");
    }
  });
});
