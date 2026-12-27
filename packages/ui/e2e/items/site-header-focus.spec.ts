import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "site-header-focus", show: "block" };
const longer = ["Who you are", "Where you lived", "What you earn", "Your papers", "Send"].map(
  (label) => ({ label, href: "#s" }),
);

for (const [width, props] of [
  [320, { current: 2 }],
  [390, { current: 2 }],
  [700, { current: 2 }],
  [768, { current: 2 }],
  [1024, { current: 2 }],
  [1024, { current: 4, steps: longer }],
  [1280, { current: 4, steps: longer }],
] as const) {
  const count = "steps" in props ? props.steps.length : 4;
  test(`${count} steps take one row at ${width} px, and say where people are`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await openPiece(page, show, { props });
    const header = page.locator("header");
    expect((await header.boundingBox())?.height ?? 999).toBeLessThanOrEqual(66);
    const inList = header.locator("[aria-current=step]");
    const inLine = header.getByText(`Step ${props.current} of ${count}`);
    expect([await inList.isVisible(), await inLine.isVisible()].filter(Boolean)).toHaveLength(1);
    // Nothing lies over its neighbour.
    const boxes = await header.locator("a:visible, ol:visible, p:visible").evaluateAll((all) =>
      all
        .filter((one) => !one.closest("ol") || one.tagName === "OL")
        .map((one) => one.getBoundingClientRect())
        .map(({ left, right }) => ({ left, right })),
    );
    for (const [at, box] of boxes.entries()) {
      const next = boxes[at + 1];
      if (next) expect(box.right).toBeLessThanOrEqual(next.left + 1);
    }
  });
}

test("the middle is in the middle of a wide bar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openPiece(page, show, { props: { current: 2 } });
  const list = await page.getByRole("list", { name: "Progress" }).boundingBox();
  expect(Math.abs((list?.x ?? 0) + (list?.width ?? 0) / 2 - 640)).toBeLessThan(3);
});

const steps = (all: string) => all.split(" ").map((label, n) => ({ label, href: `#${n}` }));
const bars = {
  "wide letters": { steps: steps("Membership Community Programme Commitment") },
  capitals: { steps: steps("DATES GUESTS EXTRAS DOCUMENTS PAYMENT"), current: 3 },
  German: {
    steps: steps("Reisedaten Mitreisende Zusatzleistungen Zahlungsweise"),
    leave: { label: "Speichern und später weitermachen", href: "/" },
  },
  Russian: {
    steps: steps("Даты Гости Дополнительно Оплата"),
    help: { label: "Помощь", detail: "Служба поддержки", href: "/help" },
    leave: { label: "Сохранить и выйти", href: "/" },
  },
  Japanese: { steps: steps("日程の選択 宿泊者情報 追加サービス お支払い") },
  "more than fit": { steps: steps("Applications ".repeat(9).trim()) },
  "a narrow row": { width: "md", steps: steps("Dates Guests Extras Documents Payment") },
  "a wide logo": { logoWidth: 18, steps: steps("Dates Guests Extras Payment") },
};
test("keeps one row whatever the words are", async ({ page }) => {
  for (const [name, props] of Object.entries(bars)) {
    await openPiece(page, show, { props });
    const header = page.locator("header");
    if ("logoWidth" in props) {
      await header
        .locator("a")
        .first()
        .evaluate((logo) => {
          (logo as HTMLElement).style.width = "18rem";
        });
    }
    for (const width of [390, 576, 703, 704, 768, 864, 992, 1152, 1280, 1920]) {
      if (width < 700 && "logoWidth" in props) continue;
      await page.setViewportSize({ width, height: 600 });
      expect((await header.boundingBox())?.height, `${name}, ${width}`).toBeLessThan(70);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wide, `${name}, ${width}`).toBe(0);
      const boxes = await header
        .locator("a:visible:not(ol a), ol:visible, p:visible")
        .evaluateAll((all) => all.map((one) => one.getBoundingClientRect()));
      for (const [at, box] of boxes.entries()) {
        const next = boxes[at + 1];
        if (next) expect(box.right, `${name}, ${width}`).toBeLessThanOrEqual(next.left + 1);
      }
    }
  }
});

test("shows the whole of a wide logo while the bar has room for it", async ({ page }) => {
  await openPiece(page, show, { props: { logoWidth: 22, current: 2 } });
  const logo = page.locator("header a").first();
  await logo.evaluate((one) => {
    const picture = document.createElement("img");
    picture.alt = "Harthollow";
    picture.style.width = "22rem";
    picture.style.height = "2rem";
    one.replaceChildren(picture);
  });
  for (const width of [704, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 600 });
    expect((await logo.locator("img").boundingBox())?.width, `${width}`).toBe(352);
    expect((await page.locator("header").boundingBox())?.height, `${width}`).toBeLessThan(70);
  }
});
