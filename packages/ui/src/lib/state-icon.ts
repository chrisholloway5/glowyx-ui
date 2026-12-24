import { cn } from "cn";

/** The width and height of each named size, in px at the normal text size. */
export const iconSizes = { sm: 16, md: 20, lg: 24 } as const;

/** The width of the lines in each weight, in units of the 24 by 24 grid. */
export const iconWeights = { light: 1.5, regular: 2, bold: 2.5 } as const;

export interface StateIconOwnProps {
  /**
   * Which of its two states the icon shows. Left out, it follows the button or link it stands in: on
   * while that one's `aria-expanded`, `aria-pressed` or `aria-checked` is true.
   */
  on?: boolean | undefined;
  /**
   * `sm` 16px, `md` 20px, `lg` 24px, or a number of px, all of which grow with the text. Left out, a
   * Button or a Toggle around it sets the size, and elsewhere it is `md`.
   */
  size?: keyof typeof iconSizes | number | undefined;
  /** The width of the lines: `light` 1.5, `regular` 2, `bold` 2.5 units of 24. Default `"regular"`. */
  weight?: keyof typeof iconWeights | undefined;
  /** The icon's name, for one that stands alone. Without it, screen readers pass over the icon. */
  label?: string | undefined;
}

/**
 * Sets --glowyx-icon-on, from 0 to 1, from the nearest button around the icon. The `:not()` is for an
 * open button around a closed one, such as a card that is a button and holds another. A row or a tree
 * item around the button is no button, so that its own aria-expanded changes nothing.
 */
const follow =
  "[--glowyx-icon-on:0] [:is(button,a,[role=button]):is([aria-expanded=true],[aria-pressed=true],[aria-checked=true])_&:not(:is(button,a,[role=button]):is([aria-expanded=true],[aria-pressed=true],[aria-checked=true])_:is(button,a,[role=button]):not([aria-expanded=true],[aria-pressed=true],[aria-checked=true])_*)]:[--glowyx-icon-on:1]";

/**
 * The attributes of the svg of an icon that turns from one state into another. Its parts take their
 * place from the variable --glowyx-icon-on, which is 0 or 1, as in
 * `[rotate:calc(var(--glowyx-icon-on)*45deg)]`, and have a CSS transition. So a server draws the right
 * state, nothing plays when the page opens, and a change in mid-flight turns back from where it is.
 * With reduced motion the parts have no transition at all.
 *
 * Kept free of "use client" and of hooks: the icons work in server components.
 */
export function stateIconProps(
  slot: string,
  { on, size, weight = "regular", label }: StateIconOwnProps,
  className?: string,
  /** The rest of the icon's props, which may name it in place of `label`. */
  props?: { "aria-label"?: string | undefined; "aria-labelledby"?: string | undefined },
) {
  const named = label || props?.["aria-label"] || props?.["aria-labelledby"];
  // In rem, so that the icon grows with the reader's text, as an icon in a Button does.
  const side = `${(typeof size === "number" ? size : iconSizes[size ?? "md"]) / 16}rem`;
  return {
    "data-slot": slot,
    // Neither is there while the icon follows its button: only CSS knows the state then.
    "data-on": on === true ? "" : undefined,
    "data-off": on === false ? "" : undefined,
    viewBox: "0 0 24 24",
    width: side,
    height: side,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: iconWeights[weight],
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...(named ? { role: "img", "aria-label": label || undefined } : { "aria-hidden": true }),
    className: cn(
      "shrink-0 motion-reduce:**:transition-none",
      on === undefined ? follow : on ? "[--glowyx-icon-on:1]" : "[--glowyx-icon-on:0]",
      // Not a utility. A Button gives its own size to each svg without "size-" in its classes, and a
      // size that was asked for has to win over that.
      size === undefined ? "" : "glowyx-size-given",
      className,
    ),
  } as const;
}
