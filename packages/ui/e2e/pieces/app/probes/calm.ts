/**
 * Waits for so many frames to be drawn. An animation of a millisecond ends with the next one, also
 * while a check has stopped the page's own clock, `requestAnimationFrame` included.
 */
export async function frames(count: number): Promise<void> {
  for (let i = 0; i < count; i++) await document.documentElement.animate(null, 1).finished;
}

const willEnd = (animation: Animation) => {
  const end = animation.effect?.getComputedTiming().endTime;
  return animation.playState === "running" && Number.isFinite(Number(end));
};

/** The place of a drawing whose code is still on its way, which the page fetches when it needs one. */
const unfinished = "svg[data-slot=shop-picture]:empty";

/** Waits until all that ends by itself has ended: what reveals or fades in, and pictures that load. */
export async function settle(limit = 5000): Promise<void> {
  // Not performance.now(), which stands still with the page's clock.
  const now = () => Number(document.timeline.currentTime);
  const until = now() + limit;
  let quiet = 0;
  while (quiet < 3 && now() < until) {
    await frames(1);
    const loading =
      Array.from(document.images).some((image) => !image.complete) ||
      document.querySelector(unfinished) !== null;
    quiet = loading || document.getAnimations().some(willEnd) ? 0 : quiet + 1;
  }
}

/** Runs `change` with no transition anywhere, so that what it changes is there at once. */
export async function atOnce(change: () => void): Promise<void> {
  const style = document.createElement("style");
  style.textContent = "*,*::before,*::after{transition:none!important}";
  document.head.append(style);
  document.body.getBoundingClientRect();
  change();
  await frames(2);
  style.remove();
  await frames(1);
}

/** Puts the page into a mode: "", "dark", "wireframe" or "dark wireframe". */
export function setMode(mode: string): Promise<void> {
  return atOnce(() => {
    document.documentElement.className = mode;
  });
}
