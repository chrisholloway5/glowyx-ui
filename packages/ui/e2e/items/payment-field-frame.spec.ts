import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/payment-field-frame.fixture");

const framed = (page: Page) => page.getByRole("group", { name: "Framed" });
const input = (page: Page) => page.frameLocator("iframe").getByLabel("Card number");
const boxes = (page: Page) =>
  page
    .getByTestId("row")
    .locator("[data-slot=payment-field-box]")
    .evaluateAll((all) =>
      all.map((box) => {
        const { left, right, top, bottom } = box.getBoundingClientRect();
        const { borderTopLeftRadius, borderBottomRightRadius } = getComputedStyle(box);
        return { left, right, top, bottom, borderTopLeftRadius, borderBottomRightRadius };
      }),
    );

test("the label and the room around the field lead into the provider's frame", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const box = framed(page).locator("[data-slot=payment-field-box]");
  await page.getByText("Framed").click();
  await expect(input(page)).toBeFocused();
  await expect(box).toHaveAttribute("data-focused");
  // Pressing beside the field while somebody types leaves the focus where it is.
  await page.keyboard.type("42");
  await box.click({ position: { x: 4, y: 4 } });
  await page.keyboard.type("42");
  await expect(input(page)).toHaveValue("4242");
  await page.keyboard.press("Tab");
  await expect(box).not.toHaveAttribute("data-focused");
});

test("it is as high as an Input, while it loads and afterwards", async ({ page }) => {
  await open(page);
  const heights = () =>
    Promise.all(
      ["sm", "md", "lg"].map((size) =>
        page
          .getByTestId(`frame-${size}`)
          .locator("[data-slot=payment-field-box]")
          .evaluate((box) => box.getBoundingClientRect().height),
      ),
    );
  const inputs = await Promise.all(
    ["sm", "md", "lg"].map((size) =>
      page.getByLabel(`Input ${size}`).evaluate((one) => one.getBoundingClientRect().height),
    ),
  );
  expect(await heights()).toEqual(inputs);
  await page.getByRole("button", { name: "Ready" }).click();
  await expect(page.locator("[data-slot=payment-field-skeleton]")).toHaveCount(0);
  expect(await heights()).toEqual(inputs);
});

test("frames in a row share their borders, and only the outer corners are round", async ({
  page,
}) => {
  await open(page);
  const [number, date, code] = await boxes(page);
  if (!number || !date || !code) throw new Error("not drawn");
  expect(date.left).toBeCloseTo(number.right - 1, 0);
  expect(code.left).toBeCloseTo(date.right - 1, 0);
  expect(code.top).toBe(number.top);
  expect(number.borderTopLeftRadius).not.toBe("0px");
  expect(date.borderTopLeftRadius).toBe("0px");
  expect(date.borderBottomRightRadius).toBe("0px");
  expect(code.borderBottomRightRadius).not.toBe("0px");

  // Narrow, the number has a line of its own.
  await page.getByTestId("row").evaluate((row) => {
    row.style.width = "280px";
  });
  const [above, below, last] = await boxes(page);
  if (!above || !below || !last) throw new Error("not drawn");
  expect(above.right - above.left).toBeCloseTo(280, 0);
  expect(below.top).toBeCloseTo(above.bottom - 1, 0);
  expect(last.top).toBe(below.top);
  expect(last.right).toBeCloseTo(above.right, 0);
  expect(last.left).toBeCloseTo(below.right - 1, 0);
  expect(above.borderBottomRightRadius).toBe("0px");
});

test("the tokens come as rgb, and as new ones when the page or a part of it turns dark", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const styles = async (of: string) =>
    JSON.parse((await page.getByTestId(`${of}-styles`).textContent()) || "null");
  const light = await styles("page");
  expect(light).toMatchObject({ colorScheme: "light", fontSize: "14px" });
  for (const [name, value] of Object.entries(light)) {
    if (/color$/i.test(name)) expect(value, name).toMatch(/^rgb\(\d+, \d+, \d+\)$/);
  }
  await page.getByTestId("part").evaluate((part) => part.classList.add("dark"));
  await expect.poll(async () => (await styles("part")).colorScheme).toBe("dark");
  expect((await styles("part")).color).not.toBe(light.color);
  expect(await styles("page")).toEqual(light);
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await expect.poll(async () => (await styles("page")).colorScheme).toBe("dark");
  expect(await styles("page")).toEqual(await styles("part"));
});
