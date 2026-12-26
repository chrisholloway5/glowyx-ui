/** Turns the kit's colours, gradients and shadows into Figma's, tied to their variables. */
import type { Effect, Figma, Paint, Rgb1, Variable } from "./api.ts";
import type { KitPaint, KitShadow, KitVariable, Rgba } from "./kit.ts";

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
    type: paint.kind === "linear" ? "GRADIENT_LINEAR" : "GRADIENT_RADIAL",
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

function effectOf(supply: Supply, shadow: KitShadow, light: Light): Effect {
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
  };
  const variable = name ? supply.variable(name, light) : undefined;
  if (!variable) return effect;
  // Figma gives it back without its spread.
  const tied = supply.figma.variables.setBoundVariableForEffect(effect, "color", variable);
  return { ...(tied as Effect), ...more };
}

/** Shadows as effects. In CSS the first of them is on top, and in Figma the last. */
export const effectsOf = (supply: Supply, shadows: readonly KitShadow[], light: Light): Effect[] =>
  shadows.map((shadow) => effectOf(supply, shadow, light)).reverse();
