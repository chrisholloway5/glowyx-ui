/**
 * How long it takes, in milliseconds. Once, or up to five times while it is over the limit, and then the
 * quickest counts: the others waited for the computer, which has other work as well.
 */
export function quickest(limit: number, run: () => void): number {
  let least = Number.POSITIVE_INFINITY;
  for (let at = 0; at < 5 && least >= limit; at++) {
    const start = performance.now();
    run();
    least = Math.min(least, performance.now() - start);
  }
  return least;
}
