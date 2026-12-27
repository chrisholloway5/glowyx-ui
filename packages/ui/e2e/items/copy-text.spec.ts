import { expect, type Page } from "@playwright/test";
import { test } from "../clipboard.js";
import { fixture } from "../support.js";

const render = fixture("../items/copy-text.fixture");

/** On https a browser has the clipboard API, on plain http it hasn't. */
async function open(page: Page, address: string): Promise<void> {
  await page.route(address, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(address);
  await render(page);
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** What a person gets who pastes, as text and as HTML. */
async function paste(page: Page): Promise<{ text: string; html: string }> {
  const field = page.getByLabel("Paste here");
  await field.evaluate((el) => el.removeAttribute("data-pasted"));
  await field.press("ControlOrMeta+V");
  await expect(field).toHaveAttribute("data-pasted");
  return JSON.parse((await field.getAttribute("data-pasted")) ?? "");
}

for (const address of ["https://glowyx.test/", "http://glowyx.test/"]) {
  test.describe(address, () => {
    test.beforeEach(async ({ page }) => {
      await open(page, address);
      const api = await page.evaluate(() => typeof navigator.clipboard);
      expect(api).toBe(address.startsWith("https") ? "object" : "undefined");
    });

    test("copies text, HTML and what is fetched", async ({ page }) => {
      const copy = async (name: string) => {
        await button(page, name).click();
        await expect(button(page, name)).toHaveAttribute("data-copied", "true");
        return paste(page);
      };
      expect(await copy("Copy text")).toEqual({ text: "a line\n\tand another", html: "" });
      const table = await copy("Copy a table");
      expect(table.text).toBe("a\tb");
      // Safari writes beside each word how it looked, and puts a space in an element of its own.
      const bare = await page.evaluate((html) => {
        const { body } = new DOMParser().parseFromString(html, "text/html");
        return [body.querySelector("b")?.textContent, body.textContent?.replace(/\s/g, " ").trim()];
      }, table.html);
      expect(bare).toEqual(["a", "a b"]);
      expect((await copy("Copy what is fetched")).text).toBe("fetched text");
    });

    test("copies inside an open dialog and leaves the focus on the button", async ({ page }) => {
      await button(page, "Open").click();
      const copy = button(page, "Copy the link");
      await copy.focus();
      await page.evaluate(() => {
        document.addEventListener("focusin", () => {
          document.documentElement.dataset.moved = "";
        });
      });
      await page.keyboard.press("Enter");
      await expect(copy).toHaveAttribute("data-copied", "true");
      await expect(copy).toBeFocused();
      await expect(page.locator("html[data-moved]")).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect((await paste(page)).text).toBe("from the dialog");
    });
  });
}
