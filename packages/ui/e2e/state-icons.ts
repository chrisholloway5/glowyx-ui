import { expect, type Page } from "@playwright/test";
import sharp from "sharp";

/*
 * What the browser tests of the icons that show a state have in common. Their page is made by
 * `showStates` in fixture/state-icons.tsx.
 */

export interface IconPicture {
  /** Whether the icon draws something at a place of its grid of 24. */
  inked: (x: number, y: number) => boolean;
  /** The part of the pixels that differ from another picture of the same size, from 0 to 1. */
  differs: (other: IconPicture) => number;
  /** For each pixel, how much of the ground the icon hides, from 0 to 255. */
  ink: Uint8Array;
  /** The same picture, turned round from left to right. */
  mirrored: () => IconPicture;
}

function pictureOf(ink: Uint8Array, width: number): IconPicture {
  return {
    ink,
    inked: (x, y) => {
      const place = Math.floor((x / 24) * width) + Math.floor((y / 24) * width) * width;
      return Number(ink[place]) > 127;
    },
    // Edges are smoothed a little differently after a movement, so only a clear difference counts.
    differs: (other) =>
      ink.reduce(
        (sum, value, place) => sum + (Math.abs(value - Number(other.ink[place])) > 100 ? 1 : 0),
        0,
      ) / ink.length,
    mirrored: () =>
      pictureOf(
        ink.map((_, place) => Number(ink[place + width - 1 - 2 * (place % width)])),
        width,
      ),
  };
}

/** The picture of the icon with this test id. It is white, on a ground without green. */
export async function picture(page: Page, id: string): Promise<IconPicture> {
  const box = await page.getByTestId(id).boundingBox();
  if (!box) throw new Error(`${id} isn't on the page`);
  const image = await page.screenshot({ clip: box });
  const { data, info } = await sharp(image).raw().toBuffer({ resolveWithObject: true });
  const ink = new Uint8Array(info.width * info.height);
  for (let place = 0; place < ink.length; place++)
    ink[place] = data[place * info.channels + 1] ?? 0;
  return pictureOf(ink, info.width);
}

/** Presses the buttons of these states within one task, and ends every transition that starts. */
export const go = (page: Page, ...states: string[]) =>
  page.evaluate(async (states) => {
    const buttons = Array.from(document.querySelectorAll("button"));
    for (const state of states) {
      buttons.find(({ textContent }) => textContent === state)?.click();
      // React draws what a press changes before the press is over.
      await Promise.resolve();
    }
    await new Promise(requestAnimationFrame);
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition) animation.finish();
    }
  }, states);

/**
 * The first icon goes from every state to every other one, and looks each time like the icon that has
 * been in that state from the start. And no two states look the same. `wait` lets the time pass that
 * an icon takes before it goes on.
 */
export async function expectEveryChangeToEndWell(
  page: Page,
  states: readonly string[],
  wait?: () => Promise<void>,
) {
  const pictures = new Map<string, IconPicture>();
  for (const state of states) pictures.set(state, await picture(page, state));
  for (const [state, own] of pictures) {
    for (const [other, its] of pictures) {
      if (other !== state) expect(own.differs(its), `${state} and ${other}`).toBeGreaterThan(0.01);
    }
  }
  for (const from of states) {
    for (const to of states) {
      if (from === to) continue;
      for (const state of [from, to]) {
        await go(page, state);
        await wait?.();
        if (wait) await go(page);
      }
      const own = pictures.get(to) as IconPicture;
      expect((await picture(page, "one")).differs(own), `${from} to ${to}`).toBeLessThan(0.002);
    }
  }
}

/** How many animations and transitions run. */
export const running = (page: Page) =>
  page.evaluate(
    () => document.getAnimations().filter(({ playState }) => playState === "running").length,
  );
