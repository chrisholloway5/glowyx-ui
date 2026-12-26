/**
 * The library's variables as Figma's, with the values they come to in a browser: colours by day and by
 * night, lengths in pixels, fonts and weights, and the text styles and shadows made of them. Figma
 * knows no `calc()` and no `color-mix()`: a variable that is worked out from another holds the result,
 * and one that only repeats another is an alias of it.
 */
import type {
  CollectionName,
  KitEffectStyle,
  KitTextStyle,
  KitValue,
  KitVariable,
} from "../../apps/figma/src/kit.ts";
import type { Token, TokenGroup } from "../theme/tokens.ts";
import { rgbaOf, sameColour, shadowsOf } from "./colours.ts";
import type { Dyes } from "./dyes.ts";
import { kitFonts } from "./fonts.ts";
import { Palette } from "./paints.ts";

/** What each expression comes to as the value of a property, by day and by night. */
export type Resolve = (
  asked: readonly (readonly [property: string, value: string])[],
) => Promise<Record<"light" | "dark", string[]>>;

const isWeight = ({ name, type }: Token) => type === "number" && name.endsWith("-weight");
/** Lengths that aren't lengths on the page: they hang on the font, on the room, or only move things. */
const isLoose = ({ name, group }: Token) =>
  group === "motion" || group === "text-styles" || /-(spacing|tracking)/.test(name);

/** Room between things or around them, and not how large something is. */
const isSpace = ({ name }: Pick<Token, "name">) =>
  /(^|-)(gap|pad|inset|space|cell)(-|$)/.test(name);

/** Which collection a token goes to, if Figma can hold it at all. */
export function collectionOf(token: Token): CollectionName | undefined {
  const { type, group } = token;
  if (type === "color") return "Colours";
  if (type === "font") return "Type";
  if (isWeight(token) && group !== "text-styles") return "Type";
  if (isLoose(token)) return undefined;
  if (type === "radius") return "Corners";
  if (type !== "size") return undefined;
  if (group === "type") return "Type";
  return isSpace(token) ? "Spaces" : "Sizes";
}

/** In which of Figma's lists a number is offered. */
export function scopesOf({ name, type }: Token): string[] {
  if (type === "color") return ["ALL_SCOPES"];
  if (type === "font") return ["FONT_FAMILY"];
  if (type === "number") return ["FONT_WEIGHT"];
  if (type === "radius") return ["CORNER_RADIUS"];
  if (/(^|-)(text|size-\d*(xs|sm|md|lg|xl))(-|$)/.test(name)) return ["FONT_SIZE"];
  if (isSpace({ name })) return ["GAP"];
  if (/(^|-)(line|border|ring|edge)(-|$)/.test(name)) return ["STROKE_FLOAT"];
  if (/(^|-)(blur|glow)(-|$)/.test(name)) return ["EFFECT_FLOAT"];
  return ["WIDTH_HEIGHT", "GAP"];
}

/** What a variable is called in Figma: a folder for its group, and its name without what the folder says. */
export function pathOf({ name, group }: Token): string {
  const own = name.startsWith(`glowyx-${group}-`) ? name.slice(group.length + 8) : name;
  return `${group}/${own.replace(/^glowyx-/, "")}`;
}

/** The variable that a default repeats: "card" for `var(--card)`, with or without something to fall back on. */
export function repeats({ derives }: Token): string | undefined {
  const [, name] = /^var\(--([\w-]+)(?:\s*,.*)?\)$/s.exec(derives ?? "") ?? [];
  if (!name || !derives) return undefined;
  // The bracket that ends it has to be the one that began it.
  let depth = 0;
  for (const [at, letter] of [...derives].entries()) {
    if (letter === "(") depth++;
    if (letter === ")" && --depth === 0) return at === derives.length - 1 ? name : undefined;
  }
  return undefined;
}

const properties: Partial<Record<Token["type"], string>> = {
  color: "color",
  size: "width",
  radius: "border-top-left-radius",
  number: "font-weight",
  shadow: "box-shadow",
};

/** How a token is read where it is used: with its default behind the comma when it is declared nowhere. */
const readOf = ({ name, derives }: Token) =>
  derives === undefined ? `var(--${name})` : `var(--${name}, ${derives})`;

export interface Variables {
  variables: KitVariable[];
  palette: Palette;
  textStyles: KitTextStyle[];
  effectStyles: KitEffectStyle[];
}

export async function readVariables(
  groups: readonly TokenGroup[],
  dyes: Dyes,
  resolve: Resolve,
): Promise<Variables> {
  const tokens = groups.flatMap(({ tokens }) => tokens).filter((token) => !token.switch);
  const shadows = tokens.filter(({ type }) => type === "shadow");
  const wanted = tokens.filter((token) => collectionOf(token));
  const asked = [...wanted, ...shadows].filter(({ type }) => type !== "font");
  const { light, dark } = await resolve(
    asked.map((token) => [properties[token.type] ?? "width", readOf(token)] as const),
  );
  const byDay = new Map(asked.map(({ name }, at) => [name, light[at] ?? ""]));
  const byNight = new Map(asked.map(({ name }, at) => [name, dark[at] ?? ""]));

  // Figma's corners and lengths are in pixels: it has no number for a third of a side.
  const isShare = ({ name, type }: Token) => type !== "color" && /%$/.test(byDay.get(name) ?? "");
  const kept = wanted.filter((token) => !isShare(token));

  const kitValue = ({ name, type }: Token, from: ReadonlyMap<string, string>): KitValue => {
    if (type === "font")
      return kitFonts[/mono/.test(name) ? "mono" : /serif/.test(name) ? "serif" : "sans"];
    const css = from.get(name) ?? "";
    if (type === "color") return rgbaOf(css);
    const number = Number.parseFloat(css);
    if (!Number.isFinite(number))
      throw new Error(`--${name} comes to "${css}", which is no length`);
    return Math.round(number * 1000) / 1000;
  };
  const collections = new Map(kept.map((token) => [token.name, collectionOf(token)]));
  const same = (a: KitValue, b: KitValue) =>
    typeof a === "object" && typeof b === "object" ? sameColour(a, b, 0.0002) : a === b;
  const values = new Map(
    kept.map((token) => [token.name, [kitValue(token, byDay), kitValue(token, byNight)] as const]),
  );

  const variables = kept.map((token): KitVariable => {
    const { name, type, description } = token;
    const [day, night] = values.get(name) as readonly [KitValue, KitValue];
    const collection = collectionOf(token) as CollectionName;
    const other = repeats(token);
    const others = other === undefined ? undefined : values.get(other);
    // Only within its collection, and only when the browser agrees that they are alike.
    const alias =
      others &&
      collections.get(other as string) === collection &&
      same(day, others[0]) &&
      same(night, others[1])
        ? other
        : undefined;
    return {
      name,
      path: pathOf(token),
      collection,
      type: type === "color" ? "COLOR" : type === "font" ? "STRING" : "FLOAT",
      light: day,
      ...(type === "color" && { dark: night }),
      ...(alias && { alias }),
      description,
      scopes: scopesOf(token),
    };
  });

  const palette = new Palette(variables, [], dyes);
  return {
    variables,
    palette,
    textStyles: await readTextStyles(tokens, resolve),
    effectStyles: shadows.flatMap((token) => {
      const [day, night] = [byDay, byNight].map((from) => shadowsOf(from.get(token.name) ?? ""));
      const shown = (day ?? []).flatMap(({ colour, ...shape }, at) => {
        const paint = palette.paint(colour, night?.[at]?.colour ?? colour, []);
        if (!paint) return [];
        const { inner, x, y, blur, spread } = shape;
        const { color, variable } = paint;
        return [{ inner, x, y, blur, spread, color, ...(variable && { variable }) }];
      });
      if (shown.length === 0) return [];
      return [
        { name: token.name, path: pathOf(token), description: token.description, shadows: shown },
      ];
    }),
  };
}

/** The steps of the type scale: size, line, letter spacing and weight, which are four variables each. */
async function readTextStyles(tokens: readonly Token[], resolve: Resolve): Promise<KitTextStyle[]> {
  const byName = new Map(tokens.map((token) => [token.name, token]));
  const names = tokens.flatMap(({ name, group }) => {
    const [, style] = /^glowyx-text-(.*)-size$/.exec(name) ?? [];
    return style && group === "text-styles" ? [style] : [];
  });
  const part = (style: string, which: string) => {
    const token = byName.get(`glowyx-text-${style}-${which}`);
    if (!token) throw new Error(`The text style "${style}" has no ${which}`);
    return token;
  };
  const { light: sizes } = await resolve(
    names.map((style) => ["font-size", readOf(part(style, "size"))] as const),
  );
  const { light: weights } = await resolve(
    names.map((style) => ["font-weight", readOf(part(style, "weight"))] as const),
  );
  const { light: lines } = await resolve(
    names.map((style) => ["flex-grow", readOf(part(style, "line"))] as const),
  );
  const { light: scale } = await resolve(
    tokens
      .filter(({ name, group }) => group === "type" && /^glowyx-size-/.test(name))
      .map((token) => ["font-size", readOf(token)] as const),
  );
  const steps = tokens
    .filter(({ name, group }) => group === "type" && /^glowyx-size-/.test(name))
    .map(({ name }, at) => ({ name, size: Number.parseFloat(scale[at] ?? "") }));
  return names.map((style, at) => {
    const size = Number.parseFloat(sizes[at] ?? "");
    const spacing = part(style, "spacing");
    // In em, as the library writes it.
    const em = Number.parseFloat(spacing.derives ?? spacing.value ?? "0") || 0;
    const reads = part(style, "size").derives ?? "";
    const step = steps.find(
      ({ name, size: other }) => other === size && reads.includes(`--${name}`),
    );
    return {
      name: style.replace(/-(?=[^-]+$)/, "/"),
      description: part(style, "size").description,
      run: {
        family: /code|mono/.test(style) ? ("mono" as const) : ("sans" as const),
        weight: Number(weights[at]),
        size,
        ...(em !== 0 && { spacing: Math.round(em * size * 1000) / 1000 }),
        line: Math.round(size * Number(lines[at]) * 100) / 100,
        ...(step && { sizeVariable: step.name }),
      },
    };
  });
}
