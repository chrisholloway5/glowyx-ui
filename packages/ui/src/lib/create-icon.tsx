import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  type ForwardRefExoticComponent,
  forwardRef,
  type RefAttributes,
} from "react";

export interface IconOwnProps {
  /** Width and height: a number of pixels, or any CSS length. Default `1em`, the size of the text. */
  size?: number | string | undefined;
  /** What the icon says, where no text beside it does. Without one, screen readers skip the icon. */
  title?: string | undefined;
}
export type IconProps = IconOwnProps & ComponentPropsWithoutRef<"svg">;
export type Icon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;

/** The paths of one icon in one style, from the back to the front. */
export interface IconPaths {
  /** The pale part of duotone: filled, or a line where it has a width. */
  tone?: { d: string; opacity: number; width?: number | undefined } | undefined;
  stroke?: { d: string; width: number } | undefined;
  fill?: string | undefined;
  /** Points in reading direction, so it turns round where text runs from right to left. */
  mirror?: true | undefined;
}

function pen(width: number) {
  return {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: width,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
}
const paint = { fill: "currentColor", fillRule: "evenodd" } as const;

function draw(
  { tone, stroke, fill, mirror }: IconPaths,
  { size = "1em", title, className, children, ...props }: IconProps,
  ref: ForwardedRef<SVGSVGElement>,
) {
  const speaks = Boolean(title || props["aria-label"] || props["aria-labelledby"]);
  const classes = [mirror && "rtl:-scale-x-100", className].filter(Boolean).join(" ");
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: hidden from screen readers unless it has a name.
    <svg
      ref={ref}
      data-slot="icon"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      {...(speaks ? { role: "img" } : { "aria-hidden": true })}
      className={classes || undefined}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {tone && (
        <path
          {...(tone.width ? pen(tone.width) : paint)}
          style={{ opacity: `var(--glowyx-icon-tone, ${tone.opacity})` }}
          d={tone.d}
        />
      )}
      {stroke && <path {...pen(stroke.width)} d={stroke.d} />}
      {fill && <path {...paint} d={fill} />}
      {children}
    </svg>
  );
}

/** Makes the component of one icon in one style. */
export function createIcon(name: string, paths: IconPaths): Icon {
  const icon = forwardRef<SVGSVGElement, IconProps>((props, ref) => draw(paths, props, ref));
  icon.displayName = name;
  return icon;
}
