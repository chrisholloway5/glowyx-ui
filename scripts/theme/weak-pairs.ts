/** The colours of a theme that don't stand out where our components use them. */
import { formatCss, parse } from "culori";
import { checkPair } from "../../packages/ui/src/lib/contrast-check.ts";
import { type Look, resolveColor } from "./resolve.ts";
import type { Token, TokenGroup } from "./tokens.ts";

/** A see-through surface has the page, a card or a popup below it: each is a surface of its own. */
function surfaces(name: string, values: Look["values"]): string[] {
  const surface = resolveColor(`var(--${name})`, values);
  const { alpha = 1, ...solid } = parse(surface) ?? { mode: "rgb", r: 0, g: 0, b: 0 };
  if (alpha === 1) return [surface];
  return ["background", "card", "popover"].map((below) =>
    resolveColor(
      `color-mix(in srgb, ${formatCss(solid)} ${alpha * 100}%, var(--${below}))`,
      values,
    ),
  );
}

/**
 * A line for each: text needs 4.5:1, and what carries meaning 3:1. The pairs are the lists `text` and
 * `edge` of each variable, those that are mixed from others too. `values` are a look's (resolve.ts).
 */
export function weakPairs(groups: readonly TokenGroup[], values: Look["values"]): string[] {
  const check = (token: Token, use: "text" | "edge") =>
    (token[use] ?? []).flatMap((partner) =>
      surfaces(partner, values).flatMap((surface) => {
        const { ratio, passes } = checkPair(
          resolveColor(`var(--${token.name})`, values),
          surface,
          use,
        );
        return passes ? [] : [`${use} --${token.name} on --${partner}: ${ratio.toFixed(2)}`];
      }),
    );
  return groups
    .flatMap(({ tokens }) => tokens)
    .flatMap((token) => [...check(token, "text"), ...check(token, "edge")]);
}
