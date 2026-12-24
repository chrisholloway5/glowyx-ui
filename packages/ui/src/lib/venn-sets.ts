/**
 * Which sets a part belongs to, as bits: 1 is the first set, 2 the second, 4 the third. 3 is what the first two have in
 * common.
 */
export type VennMask = number;

export interface VennNumbers {
  /** How many each set or overlap holds in all, by its mask. */
  sizes: number[];
  /** How many are in exactly these sets, by the mask. */
  parts: number[];
  /** How many there are, each counted once. */
  total: number;
  /** The numbers that can't be, as they were given, by their mask. They are cut to what can. */
  wrong: Map<VennMask, number>;
}

const counted = (value: number | null | undefined) =>
  value && value > 0 && Number.isFinite(value) ? value : 0;

/**
 * The parts of up to three sets, from sizes that count everything in a set and everything that some sets share, also what
 * is in a further one. No overlap can be larger than its sets, and a set can't hold less than its overlaps do.
 */
export function vennNumbers(
  sets: readonly (number | null | undefined)[],
  overlaps: readonly { mask: VennMask; size: number | null | undefined }[],
): VennNumbers {
  const count = sets.length;
  const all = (1 << count) - 1;
  const given = new Map<VennMask, number>();
  sets.forEach((size, i) => {
    given.set(1 << i, size ?? 0);
  });
  for (const { mask, size } of overlaps) {
    // One without a size only has a name. It counts as left out, and not as nothing in common.
    if (mask <= all && size !== null && size !== undefined) given.set(mask, size);
  }

  const sizes = Array<number>(all + 1).fill(0);
  for (let i = 0; i < count; i++) sizes[1 << i] = counted(given.get(1 << i));
  const at = (mask: VennMask) => sizes[mask] as number;
  const pairs = [3, 5, 6].filter((mask) => mask <= all);
  for (const pair of pairs) {
    const [a, b] = [pair & -pair, pair & (pair - 1)];
    // Whatever three sets share, two of them do.
    sizes[pair] = Math.min(at(a), at(b), counted(given.get(pair) ?? given.get(7)));
  }
  if (all === 7) {
    const most = Math.min(...pairs.map(at));
    /** What a set holds twice over, if its two overlaps have nothing in common. */
    const twice = (one: VennMask) =>
      pairs.reduce((sum, pair) => sum + (pair & one ? at(pair) : 0), 0) - at(one);
    sizes[7] = Math.min(most, Math.max(counted(given.get(7)), twice(1), twice(2), twice(4)));
    for (const one of [1, 2, 4]) {
      for (const pair of pairs) {
        if (pair & one) {
          const over = Math.max(0, twice(one) - at(7));
          sizes[pair] = Math.max(at(7), at(pair) - over);
        }
      }
    }
  }

  const wrong = new Map<VennMask, number>();
  for (const [mask, value] of given) {
    // Not a word about float noise.
    if (Math.abs(value - at(mask)) > 1e-9 * Math.max(1, Math.abs(value))) wrong.set(mask, value);
  }
  // From the innermost part out: what is in these sets, without what is in one more.
  const parts = Array<number>(all + 1).fill(0);
  for (let mask = all; mask > 0; mask--) {
    let rest = at(mask);
    for (let more = mask + 1; more <= all; more++) {
      if ((more & mask) === mask) rest -= parts[more] as number;
    }
    parts[mask] = rest > 1e-9 * at(mask) ? rest : 0;
  }
  return { sizes, parts, total: parts.reduce((sum, part) => sum + part, 0), wrong };
}
