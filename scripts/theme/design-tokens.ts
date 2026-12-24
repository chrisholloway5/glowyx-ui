/**
 * The variables for design tools, in the Design Tokens format (2025.10, designtokens.org): tokens.json has
 * each with its light value, and tokens.resolver.json what the dark mode changes. The build writes both
 * into the package.
 */
import { resolveColor } from "./resolve.ts";
import { defaultValues, type Mode, type Token, type TokenGroup, type TokenType } from "./tokens.ts";

type Values = Readonly<Record<string, string>>;
type Json = Readonly<Record<string, unknown>>;

const rounded = (x: number) => Number(x.toFixed(4));

/**
 * A colour as numbers. One that is mixed from others is worked out for the mode, and one that only a page can
 * work out, such as `currentColor`, has none.
 */
function colour(value: string, values: Values): Json | undefined {
  let text: string;
  try {
    text = resolveColor(value, values);
  } catch {
    return undefined;
  }
  const [l = 0, c = 0, h = 0, alpha = 1] = (text.match(/none|-?[\d.]+(?:e[+-]?\d+)?/g) ?? []).map(
    (part) => (part === "none" ? 0 : Number(part)),
  );
  return {
    colorSpace: "oklch",
    components: [l, c, h].map(rounded),
    ...(alpha < 1 && { alpha: rounded(alpha) }),
  };
}

function length(value: string): Json | undefined {
  const [, number, unit = "px"] = /^(-?[\d.]+)(px|rem)?$/.exec(value) ?? [];
  return number === undefined || (unit === "px" && value !== "0" && !value.endsWith("px"))
    ? undefined
    : { value: Number(number), unit };
}

/** A size that is a step of a ladder, `var(--glowyx-size-lg, 1rem)`, is as long as that step. */
function size(value: string, values: Values): Json | undefined {
  const [, name = "", step] = /^var\(--([\w-]+),\s*([^(),]+)\)$/.exec(value) ?? [];
  return length(step === undefined ? value : (values[name] ?? step.trim()));
}

/** "0 12px 32px oklch(0 0 0 / 0.2)", one shadow or several. */
function shadow(value: string, values: Values): Json | Json[] | undefined {
  const all = value.split(/,(?![^(]*\))/).map((one) => {
    const [, sizes = "", paint = ""] =
      /^((?:-?[\d.]+(?:px|rem)?\s+){2,4})(\S.*)$/s.exec(one.trim()) ?? [];
    const [offsetX, offsetY, blur = { value: 0, unit: "px" }, spread = { value: 0, unit: "px" }] =
      sizes.trim().split(/\s+/).map(length);
    const color = paint ? colour(paint, values) : undefined;
    return offsetX && offsetY && color ? { color, offsetX, offsetY, blur, spread } : undefined;
  });
  const [first, ...rest] = all;
  if (!first || rest.includes(undefined)) return undefined;
  return rest.length > 0 ? (all as Json[]) : first;
}

/** "1.5", or a line height as Tailwind writes it: "calc(1.25 / 0.875)". */
function number(value: string): number | undefined {
  const [, over, under = "1"] =
    /^(-?[\d.]+)$/.exec(value) ?? /^calc\((-?[\d.]+) \/ ([\d.]+)\)$/.exec(value) ?? [];
  return over === undefined ? undefined : rounded(Number(over) / Number(under));
}

/** How the format calls each type, and what it makes of a value. What it can't say is left out. */
const forms: Partial<
  Record<TokenType, readonly [type: string, make: (value: string, values: Values) => unknown]>
> = {
  color: ["color", colour],
  size: ["dimension", size],
  radius: ["dimension", size],
  shadow: ["shadow", shadow],
  time: [
    "duration",
    (value) => {
      const [, number, unit] = /^([\d.]+)(ms|s)$/.exec(value) ?? [];
      return number && { value: Number(number), unit };
    },
  ],
  ease: [
    "cubicBezier",
    (value) =>
      value === "linear"
        ? [0, 0, 1, 1]
        : /^cubic-bezier\(([-\d.\s,]+)\)$/.exec(value)?.[1]?.split(",").map(Number),
  ],
  number: ["number", number],
  font: [
    "fontFamily",
    (value) =>
      value.includes("(") || value === "inherit"
        ? undefined
        : value.split(",").map((name) => name.trim().replace(/^["']|["']$/g, "")),
  ],
};

function tokenJson(token: Token, values: Values): Json | undefined {
  const [type, make] = forms[token.type] ?? [];
  const value = values[token.name] ?? token.derives;
  const made = value === undefined ? undefined : make?.(value, values);
  if (made === undefined || made === "") return undefined;
  return { $type: type, $value: made, $description: token.description };
}

function groupsJson(
  groups: readonly TokenGroup[],
  values: Values,
  has: (token: Token) => boolean = () => true,
): Json {
  return Object.fromEntries(
    groups.flatMap(({ id, description, tokens }) => {
      const rows = tokens
        .filter((token) => !token.switch && has(token))
        .flatMap((token) => {
          const json = tokenJson(token, values);
          return json ? [[token.name, json]] : [];
        });
      return rows.length > 0
        ? [[id, { $description: description, ...Object.fromEntries(rows) }]]
        : [];
    }),
  );
}

/** dist/tokens.json. */
export function designTokens(groups: readonly TokenGroup[]): Json {
  return groupsJson(groups, defaultValues(groups).light);
}

/** dist/tokens.resolver.json: the same tokens, and the ones that another value replaces in the dark. */
export function designResolver(groups: readonly TokenGroup[]): Json {
  const { light, dark } = defaultValues(groups);
  const values: Record<Mode, Values> = { light, dark: { ...light, ...dark } };
  const read = (token: Token, mode: Mode) => JSON.stringify(tokenJson(token, values[mode]));
  return {
    name: "Glowyx UI",
    version: "2025.10",
    sets: { theme: { sources: [{ $ref: "./tokens.json" }] } },
    modifiers: {
      mode: {
        contexts: {
          light: [],
          dark: [
            groupsJson(
              groups,
              values.dark,
              (token) => read(token, "light") !== read(token, "dark"),
            ),
          ],
        },
        default: "light",
      },
    },
    resolutionOrder: [{ $ref: "#/sets/theme" }, { $ref: "#/modifiers/mode" }],
  };
}
