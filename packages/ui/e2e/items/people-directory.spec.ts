import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "people-directory", show: "block" };

test("a letter leads to its names, and the search finds without accents", async ({ page }) => {
  await openPiece(page, show);
  await page
    .getByRole("navigation", { name: "Letters" })
    .getByRole("link", { name: "E", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 3, name: "E", exact: true })).toBeFocused();
  await page.getByRole("searchbox").fill("asa");
  await expect(page.getByRole("heading", { level: 4 })).toHaveText(["Åsa Lind"]);
});

test("each letter stands once, in every browser's own order", async ({ page }) => {
  const people = ["Dahl", "Đặng", "Duke", "Æbel", "Adams", "3M desk"].map((name, at) => ({
    ...{ id: String(at), name, role: "Tools", team: "shop", place: "malmo" },
  }));
  await openPiece(page, show, { props: { people } });
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["#", "A", "D"]);
});

test("by team, the buttons that unfold cover no words", async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("radio", { name: "By team" }).click();
  const chart = page.locator("[data-slot=org-chart]");
  await expect(chart).toBeVisible();
  const covered = await chart.evaluate((element) => {
    const words = [...element.querySelectorAll("bdi")].flatMap((one) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      return [...range.getClientRects()].map((box) => ({ box, text: one.textContent }));
    });
    return [...element.querySelectorAll("button[aria-expanded]")].flatMap((button) => {
      const own = button.getBoundingClientRect();
      return words
        .filter(
          ({ box }) =>
            box.top < own.bottom &&
            own.top < box.bottom &&
            box.left < own.right &&
            own.left < box.right,
        )
        .map(({ text }) => text);
    });
  });
  expect(covered).toEqual([]);
});

test("on a narrow screen with long words nothing goes sideways", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const long = "Aktiengesellschaftsversammlungsprotokoll".repeat(2);
  await openPiece(page, show, {
    props: {
      people: [
        {
          id: "1",
          name: long,
          role: long,
          team: "shop",
          place: "malmo",
          email: "a@example.com",
          phone: "1",
          seat: long,
          today: "office",
        },
      ],
    },
  });
  const wider = () =>
    page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
  expect(await wider()).toBeLessThan(1);
  for (const view of ["List", "By team"]) {
    await page.getByRole("radio", { name: view }).click();
    expect(await wider()).toBeLessThan(1);
  }
});
