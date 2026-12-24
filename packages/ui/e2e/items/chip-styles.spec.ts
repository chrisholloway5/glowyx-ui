import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chip-styles.fixture");

for (const size of ["sm", "md", "lg"]) {
  test(`one row of chips is as high as Input, and a long word stays inside: ${size}`, async ({
    page,
  }) => {
    await open(page);
    const input = await page.getByRole("textbox", { name: size, exact: true }).boundingBox();
    expect((await page.getByTestId(`${size}-1`).boundingBox())?.height).toBe(input?.height);

    const field = page.getByTestId(`${size}-3`);
    const inside = await field.boundingBox();
    const long = await field.getByRole("button", { name: "Remove Llan" }).boundingBox();
    expect((long?.x ?? 0) + (long?.width ?? 0)).toBeLessThan(
      (inside?.x ?? 0) + (inside?.width ?? 0),
    );
    expect(await field.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test(`the button takes a press on 24px, also with a row below: ${size}`, async ({ page }) => {
    await open(page);
    const buttons = page.getByTestId(`${size}-3`).getByRole("button");
    for (const button of await buttons.all()) {
      const hit = await button.evaluate((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        const [cx, cy] = [x + width / 2, y + height / 2];
        const corners = [-11.5, 11.5].flatMap((dx) => [-11.5, 11.5].map((dy) => [dx, dy] as const));
        return corners.every(([dx, dy]) => document.elementFromPoint(cx + dx, cy + dy) === el);
      });
      expect(hit).toBe(true);
    }
  });
}
