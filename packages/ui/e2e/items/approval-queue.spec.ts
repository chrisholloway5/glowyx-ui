import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "approval-queue", show: "block" };
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const title = (page: Page) => page.getByRole("heading", { level: 3 }).first();
const wider = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("approving goes on to the next, whose title has the focus, and Undo brings it back", async ({
  page,
}) => {
  await openPiece(page, show);
  await button(page, "Approve Hotel in Malmö, two nights").click();
  await expect(title(page)).toHaveText("Train to Gothenburg");
  await expect(title(page)).toBeFocused();
  // The second half of a double press finds a button that doesn't react yet.
  await button(page, "Approve Train to Gothenburg").click();
  await expect(title(page)).toHaveText("Train to Gothenburg");
  await button(page, "Undo").click();
  await expect(title(page)).toHaveText("Hotel in Malmö, two nights");
  await expect(title(page)).toBeFocused();
});

test("Enter held down on Approve decides one, and no more", async ({ page }) => {
  await openPiece(page, show);
  await button(page, "Approve Hotel in Malmö, two nights").focus();
  await page.keyboard.down("Enter");
  // Longer than the moment for which the buttons don't react.
  for (let at = 0; at < 20; at++) {
    await page.waitForTimeout(50);
    await page.keyboard.down("Enter");
  }
  await page.keyboard.up("Enter");
  await expect(title(page)).toHaveText("Train to Gothenburg");
  await button(page, "Approve Train to Gothenburg").focus();
  await page.waitForTimeout(500);
  await page.keyboard.down("Enter");
  await expect(title(page)).not.toHaveText("Train to Gothenburg");
  const third = await title(page).textContent();
  await button(page, `Approve ${third}`).focus();
  for (let at = 0; at < 20; at++) {
    await page.waitForTimeout(50);
    await page.keyboard.down("Enter");
  }
  await page.keyboard.up("Enter");
  await expect(title(page)).toHaveText(third ?? "");
});

test("the reason for refusing opens with its field, and A in it is a letter", async ({ page }) => {
  await openPiece(page, show, { props: { keys: true } });
  await title(page).focus();
  await page.keyboard.press("r");
  const reason = page.getByRole("textbox", { name: "Reason" });
  await expect(reason).toBeFocused();
  await page.keyboard.type("as said");
  await expect(reason).toHaveValue("as said");
  await expect(title(page)).toHaveText("Hotel in Malmö, two nights");
});

test("on a narrow screen with long words nothing goes sideways", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const long = "Aktiengesellschaftsversammlungsprotokoll".repeat(2);
  await openPiece(page, show, {
    props: {
      items: [
        {
          id: "1",
          title: long,
          by: long,
          at: "2026-05-01T09:00:00Z",
          amount: 1234567.5,
          facts: [{ term: long, value: long }],
          rules: [{ label: long, detail: long, isMet: false }],
          files: [{ name: `${long}.pdf`, bytes: 2000, href: "/a.pdf" }],
        },
        { id: "2", title: "B", by: "Ada", at: "2026-05-01T09:00:00Z", amount: 1 },
      ],
    },
  });
  await page.getByRole("checkbox").first().click();
  expect(await wider(page)).toBeLessThan(1);
});
