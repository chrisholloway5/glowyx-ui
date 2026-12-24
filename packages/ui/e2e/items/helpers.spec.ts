import { expect, test } from "@playwright/test";
import {
  contrastNextToText,
  expectNothingMoves,
  expectPausedStill,
  itemPage,
  pieces,
  printProblems,
  states,
  worstContrast,
} from "./page.js";

// The helpers judge every effect, so what they let through goes unseen. These are effects that they must refuse.
const { open } = itemPage("helpers");

test("the browser has a mouse, whatever the machine has", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Texts");
  const mouse = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
  expect(await page.evaluate(mouse)).toBe(true);
});

test("contrast is that of the colour an element has itself", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Texts");
  const text = page.getByTestId("own");
  const [found = 0] = await contrastNextToText(page, text, [0]);
  expect(found).toBeCloseTo(3.54, 1);
  expect(await worstContrast(page, text, "currentColor", [0])).toBeCloseTo(found, 5);
  expect(await worstContrast(page, text, "var(--ink)", [0])).toBeCloseTo(found, 5);
});

test("contrast is that of the paint, in the faintest word", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Texts");
  const read = (id: string) => contrastNextToText(page, page.getByTestId(id), [0]);
  expect(await read("plain")).toEqual([21]);
  for (const id of ["fill", "inner"]) expect((await read(id))[0], id).toBeLessThan(1.2);
});

test("contrast is not given for words that are faint or not there", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Texts");
  const read = (id: string) => contrastNextToText(page, page.getByTestId(id), [0]);
  for (const id of ["faint", "faint-parent"]) await expect(read(id), id).rejects.toThrow("opacity");
  await expect(contrastNextToText(page, page.locator("p"), [0])).rejects.toThrow("No words");
});

test("words painted by their background are not taken for the paper", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Texts");
  const heading = page.getByTestId("light");
  expect(await contrastNextToText(page, heading, [0])).toEqual([21]);
  expect(await worstContrast(page, heading, "black", [0])).toBe(21);
});

test("a contrast reading leaves the page as it was", { tag: "@engines" }, async ({ page }) => {
  const pause = () => page.getByRole("button", { name: "Pause motion" }).click();
  for (const scene of ["Pauses", "NeverPauses"]) {
    const root = await open(page, scene);
    // One that script has made, as Border Beam's are.
    const text = page.locator("p");
    await text.evaluate((el) => {
      el.animate([{ color: "red" }, { color: "blue" }], { duration: 9000, iterations: 9 });
    });
    await contrastNextToText(page, text, [0, 5]);
    expect([...(await states(root)), ...(await states(text))]).toEqual(["running", "running"]);
    const at = await root.evaluate((el) => Number(el.getAnimations()[0]?.currentTime));
    expect(at).toBeLessThan(4500);
    const check = expectPausedStill(page, root, pause);
    if (scene === "Pauses") await check;
    else await expect(check).rejects.toThrow("running after paused");
  }
});

test("words that nobody can see on paper are a problem", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  for (const scene of ["PrintsWords", "PrintsOneOfTwo"]) {
    expect(await printProblems(await open(page, scene)), scene).toEqual([]);
  }
  for (const scene of [
    "PrintsHidden",
    "PrintsFaint",
    "PrintsNothing",
    "PrintsOneCopy",
    "PrintsLater",
  ]) {
    expect(await printProblems(await open(page, scene)), scene).not.toEqual([]);
  }
});

test("a short animation counts as motion, and so does what script moves", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expectNothingMoves(page, () => open(page, "Still"));
  for (const scene of ["Short", "Script"]) {
    const check = expectNothingMoves(page, () => open(page, scene), 2000);
    await expect(check, scene).rejects.toThrow();
  }
});

test("a reset that changes ::before is noticed", { tag: "@engines" }, async ({ page }) => {
  const plain = await pieces(await open(page, "Padded"), "helpers");
  const reset = await pieces(await open(page, "Padded", { host: "reset" }), "helpers");
  expect(reset).not.toEqual(plain);
});
