"use client";

import { useEffect, useRef } from "react";
import { useRemembered } from "./use-remembered.js";
import { useStableCallback } from "./use-stable-callback.js";

export interface UseVariantOptions {
  /** How often each version is chosen, in the order of `variants`: `[9, 1]` gives the second to one in ten. Default `1` each. */
  weights?: readonly number[] | undefined;
  /** A version to show without choosing or storing one, such as what your server has chosen. */
  forced?: string | undefined;
  /** Called once when the version is known, and again when it is another. For your statistics. */
  onSeen?: ((variant: string) => void) | undefined;
}

/** One of them by chance. One with a weight of 0 is never chosen, unless all have it. */
function pick<V>(variants: readonly V[], weights: readonly number[] = []): V | undefined {
  const shares = variants.map((_, at) => Math.max(0, weights[at] ?? 1));
  const total = shares.reduce((sum, share) => sum + share, 0);
  if (total === 0) return variants[Math.floor(Math.random() * variants.length)];
  let left = Math.random() * total;
  return variants.find((_, at) => {
    left -= shares[at] as number;
    return left < 0;
  });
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
  { weights, forced, onSeen }: UseVariantOptions = {},
): V | undefined {
  const { value, setValue, known } = useRemembered<string | undefined>(`glowyx-variant:${name}`, {
    defaultValue: undefined,
  });
  const find = (wanted: string | undefined) => variants.find((variant) => variant === wanted);
  const variant = find(forced) ?? find(value);

  // Another piece may have chosen a moment ago: `last` is what is stored now.
  const choose = useStableCallback(() => setValue((last) => find(last) ?? pick(variants, weights)));
  const isMissing = known && variant === undefined && variants.length > 0;
  // biome-ignore lint/correctness/useExhaustiveDependencies: with another name there may be none again.
  useEffect(() => {
    if (isMissing) choose();
  }, [isMissing, name, choose]);

  const tell = useStableCallback(onSeen);
  const told = useRef("");
  useEffect(() => {
    if (variant === undefined || told.current === `${name}:${variant}`) return;
    told.current = `${name}:${variant}`;
    tell(variant);
  }, [name, variant, tell]);

  return variant;
}
