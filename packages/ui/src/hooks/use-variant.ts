"use client";

import { useEffect, useRef, useState } from "react";
import { useRemembered } from "./use-remembered.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseVariantOptions {
  /** How often each version is chosen, in the order of `variants`: `[9, 1]` gives the second to one in ten. Default `1` each. */
  weights?: readonly number[] | undefined;
  /** A version to show without choosing or storing one, such as what your server has chosen. */
  forced?: string | undefined;
  /**
   * Called when the version is known, and again when it is another, once in each component that calls
   * the hook. For your statistics.
   */
  onVariantChange?: ((variant: string) => void) | undefined;
}

/** One of them by chance. One with a weight of 0 is never chosen, unless all have it. */
function pick<V>(variants: readonly V[], weights: readonly number[] = []): V | undefined {
  const given = variants.map((_, at) => Math.max(0, weights[at] ?? 1) || 0);
  const shares = given.some((share) => share > 0) ? given : given.map(() => 1);
  let left = Math.random() * shares.reduce((sum, share) => sum + share, 0);
  let chosen: V | undefined;
  // Goes on to the last with a share, for sums of fractions may come out a hair too small.
  variants.forEach((variant, at) => {
    const share = shares[at] as number;
    if (share > 0 && left >= 0) chosen = variant;
    left -= share;
  });
  return chosen;
}

/**
 * Gives each visitor one of several versions by chance, and the same one at the next visit. All
 * pieces that ask for the same name have the same version.
 *
 * It is `undefined` on a server and until the browser's answer is there, so that nobody sees one
 * version turn into another. `forced` is there at once.
 */
export function useVariant<V extends string>(
  name: string,
  variants: readonly V[],
  { weights, forced, onVariantChange }: UseVariantOptions = {},
): V | undefined {
  const { value, setValue, known } = useRemembered<string | undefined>(`glowyx-variant:${name}`, {
    defaultValue: undefined,
  });
  const find = (wanted: string | undefined) => variants.find((variant) => variant === wanted);
  const stored = find(value);
  // Another list with the same name, as in a tab with an older version of the site, may store what isn't
  // in this one. The two would take the place from each other for ever.
  const [last, setLast] = useState<{ name: string; variant: V } | undefined>(undefined);
  if (stored !== undefined && (last?.variant !== stored || last.name !== name)) {
    setLast({ name, variant: stored });
  }
  const variant = find(forced) ?? stored ?? (last?.name === name ? find(last.variant) : undefined);

  // Another piece may have chosen a moment ago: `last` is what is stored now.
  const choose = useStableCallback(() => setValue((last) => find(last) ?? pick(variants, weights)));
  const isMissing = known && variant === undefined && variants.length > 0;
  // biome-ignore lint/correctness/useExhaustiveDependencies: with another name there may be none again.
  useEffect(() => {
    if (isMissing) choose();
  }, [isMissing, name, choose]);

  const tell = useStableCallback(onVariantChange);
  const told = useRef("");
  useEffect(() => {
    if (variant === undefined || told.current === `${name}:${variant}`) return;
    told.current = `${name}:${variant}`;
    try {
      tell(variant);
    } catch (error) {
      // A blocker may have taken the statistics away. In an effect that would take the whole page along.
      reportError(error);
    }
  }, [name, variant, tell]);

  return variant;
}
