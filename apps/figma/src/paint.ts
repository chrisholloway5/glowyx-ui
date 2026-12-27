/** Turns the kit's colours, gradients and shadows into Figma's, tied to their variables. */
import type { Effect, Figma, Paint, Rgb1, Variable } from "./api.ts";
import type { KitFrame, KitPaint, KitShadow, KitVariable, Rgba } from "./kit.ts";

export const rgb1 = ([r, g, b, a]: Rgba): Rgb1 => ({ r, g, b, a });

/** In which light something is drawn. "both" when the variables have a mode for each. */
export type Light = "both" | "light" | "dark";

/** Where a painter finds the variables and pictures. */
export interface Supply {
  readonly figma: Figma;
  variable(name: string, light: Light): Variable | undefined;
  /** What the kit knows of a variable. */
  about(name: string): KitVariable | undefined;
  /** The hash of a picture. */
  picture(name: string): string;
}

/** The value of a colour in this light. */
function colourIn(supply: Supply, color: Rgba, variable: string | undefined, light: Light): Rgba {
  if (light !== "dark" || variable === undefined) return color;
  return (supply.about(variable)?.dark as Rgba | undefined) ?? color;
}

const gradients = {
  linear: "GRADIENT_LINEAR",
  radial: "GRADIENT_RADIAL",
  angular: "GRADIENT_ANGULAR",
} as const;

export function paintOf(supply: Supply, paint: KitPaint, light: Light): Paint {
  const { figma } = supply;
  if (paint.kind === "image")
    return { type: "IMAGE", scaleMode: paint.fit, imageHash: supply.picture(paint.picture) };
  const bound = (name: string | undefined) => (name ? supply.variable(name, light) : undefined);
  if (paint.kind === "solid") {
    const [r, g, b, opacity] = colourIn(supply, paint.color, paint.variable, light);
    const solid = { type: "SOLID", color: { r, g, b }, opacity } as const;
    const variable = bound(paint.variable);
    return variable ? figma.variables.setBoundVariableForPaint(solid, "color", variable) : solid;
  }
  return {
    type: gradients[paint.kind],
    gradientTransform: [[...paint.transform[0]], [...paint.transform[1]]],
    gradientStops: paint.stops.map(({ at, color, variable: name }) => {
      const variable = bound(name);
      return {
        position: at,
        color: rgb1(colourIn(supply, color, name, light)),
        ...(variable && {
          boundVariables: { color: figma.variables.createVariableAlias(variable) },
        }),
      };
    }),
  };
}

function effectOf(supply: Supply, shadow: KitShadow, light: Light, isBehind: boolean): Effect {
  const { inner, x, y, blur, spread, color, variable: name } = shadow;
  const more = spread !== 0 && { spread };
  const effect: Effect = {
    type: inner ? "INNER_SHADOW" : "DROP_SHADOW",
    color: rgb1(colourIn(supply, color, name, light)),
    offset: { x, y },
    radius: blur,
    ...more,
    visible: true,
    blendMode: "NORMAL",
    ...(isBehind && { showShadowBehindNode: true }),
  };
  const variable = name ? supply.variable(name, light) : undefined;
  if (!variable) return effect;
  // Figma gives it back without its spread.
  const tied = supply.figma.variables.setBoundVariableForEffect(effect, "color", variable);
  return { ...(tied as Effect), ...more };
}

const blurOf = (type: "BACKGROUND_BLUR" | "LAYER_BLUR", radius: number | undefined): Effect[] =>
  radius === undefined ? [] : [{ type, blurType: "NORMAL", radius, visible: true }];

/** What a layer may have beside its paints. */
type Effected = Pick<KitFrame, "shadows" | "backdrop" | "drops" | "blur">;

/** Shadows and blurs as effects. In CSS the first of some shadows is on top, and in Figma the last. */
export function effectsOf(supply: Supply, kit: Effected, light: Light): Effect[] {
  const { shadows = [], drops = [], backdrop, blur } = kit;
  const all = (list: readonly KitShadow[], isBehind: boolean) =>
    list.map((shadow) => effectOf(supply, shadow, light, isBehind)).reverse();
  return [
    ...all(drops, true),
    ...all(shadows, false),
    ...blurOf("BACKGROUND_BLUR", backdrop),
    ...blurOf("LAYER_BLUR", blur),
  ];
}
