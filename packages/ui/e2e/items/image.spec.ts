import { expect, type Page, type Route, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/image.fixture");

const picture = (color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100"><path fill="${color}" d="M0 0h300v100H0z"/></svg>`;
const colors: Record<string, string> = { first: "rgb(200,0,0)", second: "rgb(0,0,200)" };

/** Answers for the pictures. Those in `held` wait until `release` is called. */
async function serve(page: Page, ...held: string[]) {
  const asked: string[] = [];
  const waiting = new Map<string, Route>();
  const answer = (route: Route, name: string) =>
    name === "gone"
      ? route.fulfill({ status: 404 })
      : route.fulfill({ contentType: "image/svg+xml", body: picture(colors[name] ?? "gray") });
  await page.route("http://pictures.test/*.svg", async (route) => {
    const name = /(\w+)\.svg$/.exec(route.request().url())?.[1] ?? "";
    asked.push(name);
    if (held.includes(name)) waiting.set(name, route);
    else await answer(route, name);
  });
  return {
    asked,
    async release(name: string) {
      await expect.poll(() => waiting.has(name)).toBe(true);
      await answer(waiting.get(name) as Route, name);
    },
  };
}

const boxOf = (page: Page, name: string) =>
  page.locator("[data-slot=image]", { has: page.getByAltText(name, { exact: true }) });

test("nothing moves when a picture arrives", async ({ page }) => {
  const { release } = await serve(page, "late", "sized");
  await open(page);
  const top = () =>
    page.getByTestId("below").evaluate((below) => below.getBoundingClientRect().top);
  const before = await top();
  await expect(boxOf(page, "Late")).toHaveAttribute("data-status", "loading");
  await release("late");
  await release("sized");
  await expect(boxOf(page, "Late")).toHaveAttribute("data-status", "loaded");
  await expect(boxOf(page, "Sized")).toHaveAttribute("data-status", "loaded");
  expect(await top()).toBe(before);
  const size = (name: string) =>
    boxOf(page, name).evaluate((box) => [box.clientWidth, box.clientHeight]);
  expect(await size("Late")).toEqual([300, 100]);
  expect(await size("Sized")).toEqual([120, 60]);
  // No wider than its room, and still of the same shape.
  expect(await size("Narrow")).toEqual([80, 40]);
});

test("asks for the picture of the other mode only when it is wanted", { tag: "@engines" }, async ({
  page,
}) => {
  const { asked } = await serve(page);
  await open(page);
  const [day, night] = await page.getByAltText("Plan").all();
  await expect.poll(() => asked).toContain("day");
  await expect(day as NonNullable<typeof day>).toBeVisible();
  await expect(night as NonNullable<typeof night>).toBeHidden();
  expect(asked).not.toContain("night");
  await page.getByRole("button", { name: "Other mode" }).click();
  await expect.poll(() => asked).toContain("night");
  await expect(night as NonNullable<typeof night>).toBeVisible();
  await expect(day as NonNullable<typeof day>).toBeHidden();
});

test("the old picture stays in sight until the new one is there", { tag: "@engines" }, async ({
  page,
}) => {
  const { release } = await serve(page, "second");
  await open(page);
  const box = boxOf(page, "Changing");
  await expect(box).toHaveAttribute("data-status", "loaded");
  /** The colour in the middle of the box, as people see it. */
  const color = async () => {
    const shot = (await box.screenshot()).toString("base64");
    return page.evaluate(async (shot) => {
      const image = new Image();
      image.src = `data:image/png;base64,${shot}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [image.width, image.height];
      const context = canvas.getContext("2d");
      context?.drawImage(image, 0, 0);
      const data = context?.getImageData(image.width / 2, image.height / 2, 1, 1).data;
      return data ? [...data].map((part) => (part > 120 ? 1 : 0)).slice(0, 3) : [];
    }, shot);
  };
  await expect.poll(color).toEqual([1, 0, 0]);
  await page.getByRole("button", { name: "Next picture" }).click();
  await expect(box).toHaveAttribute("data-status", "loading");
  expect(await color()).toEqual([1, 0, 0]);
  await release("second");
  await expect.poll(color).toEqual([0, 0, 1]);
});

test("a picture without room that fails gets some", async ({ page }) => {
  await serve(page);
  await open(page);
  const gone = page.getByRole("img", { name: "Gone" });
  await expect(gone).toHaveAttribute("data-slot", "image-placeholder");
  const { width, height } = (await gone.boundingBox()) ?? { width: 0, height: 0 };
  expect(width / height).toBeCloseTo(16 / 9, 1);
});
