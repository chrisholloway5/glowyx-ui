import { cn } from "cn";
import {
  buttonVariants,
  Hero,
  HeroActions,
  HeroCopy,
  HeroEyebrow,
  type HeroProps,
  HeroText,
  HeroTitle,
  Link,
} from "glowyx-ui";
import { ArrowDownIcon, ArrowRightIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import {
  type HeroLink,
  action as ourAction,
  more as ourMore,
  picture as ourPicture,
  text,
} from "./hero-picture-full-data";

export interface HeroPictureFullProps
  extends Omit<HeroProps, "title" | "children" | "align" | "tone" | "height"> {
  /** The side of the picture on which the words stand, always at its foot. */
  align?: "start" | "center" | "end";
  /** The words: `light` ones on a dark shade, or `dark` ones on a light shade, for a bright picture. */
  tone?: "light" | "dark";
  /** `edge` runs from one side of the window to the other, `inset` is a field with corners inside the page. */
  look?: "edge" | "inset";
  /** A header lies on it, such as Site Header over a Picture. It then has the bar's room above its words. */
  underHeader?: boolean;
  /** `2` on a page that has its h1 already. */
  headingLevel?: 1 | 2;
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  action?: HeroLink | null;
  more?: HeroLink | null;
  credit?: ReactNode;
  picture?: ReactNode;
}

const tones = {
  light: "dark bg-background text-foreground [print-color-adjust:exact]",
  dark: "light bg-background text-foreground [print-color-adjust:exact]",
} as const;

/**
 * As high as the window less a bar of 4rem above it. That number stands here and isn't measured: a height that waits
 * for the script would move the words, which stand at the foot. On a phone's side it still ends near the window's.
 */
const heights = {
  above: "min-h-[clamp(24rem,100svh-4rem,60rem)]",
  over: "min-h-[clamp(24rem,100svh,60rem)] *:data-[slot=hero-inner]:pt-24",
} as const;

const places = {
  start: "",
  center: "items-center justify-self-center text-center",
  end: "justify-self-end",
} as const;

/**
 * The ground of the words: from them to the edges of the picture that are near, and 14 to 16rem beyond them on the
 * other sides, where it ends slowly. A straight ramp has an edge that shows. It is drawn from left to right, and turned
 * round for words at the other side.
 */
const shades = {
  start: "-start-[100vw] -end-64 [--side:var(--one)] rtl:-scale-x-100",
  center: "-inset-x-64 [--side:var(--both)]",
  end: "-start-64 -end-[100vw] [--side:var(--one)] ltr:-scale-x-100",
} as const;

const shade = cn(
  "pointer-events-none absolute -top-56 -z-10 bg-background/70 forced-colors:hidden",
  "mask-[linear-gradient(to_top,#000_calc(100%-14rem),rgb(0_0_0/.84),rgb(0_0_0/.5),rgb(0_0_0/.16),transparent),var(--side)] mask-intersect",
  "[--one:linear-gradient(to_right,#000_calc(100%-16rem),rgb(0_0_0/.84),rgb(0_0_0/.5),rgb(0_0_0/.16),transparent)]",
  "[--both:linear-gradient(to_right,transparent,rgb(0_0_0/.16),rgb(0_0_0/.5),rgb(0_0_0/.84),#000_16rem,#000_calc(100%-16rem),rgb(0_0_0/.84),rgb(0_0_0/.5),rgb(0_0_0/.16),transparent)]",
);

/** A picture over the whole width, and words at its foot that can be read on any. */
export function HeroPictureFull({
  align = "start",
  tone = "light",
  look = "edge",
  underHeader = false,
  size = "lg",
  headingLevel = 1,
  eyebrow = text.eyebrow,
  title = text.title,
  description = text.description,
  action = ourAction,
  more = ourMore,
  credit = text.credit,
  picture = ourPicture,
  className,
  ...props
}: HeroPictureFullProps) {
  const titleId = useId();
  const isHere = more?.href.startsWith("#");
  const Arrow = isHere ? ArrowDownIcon : ArrowRightIcon;

  return (
    <Hero
      align="start"
      size={size}
      aria-labelledby={titleId}
      data-look={look}
      {...props}
      className={cn(
        tones[tone],
        heights[underHeader ? "over" : "above"],
        "[--glowyx-hero-title-max:4.5rem] *:data-[slot=hero-inner]:content-end *:data-[slot=hero-inner]:gap-y-6 *:data-[slot=hero-inner]:pb-8 @2xl:*:data-[slot=hero-inner]:pb-12",
        look === "inset" && "m-3 w-auto rounded-[calc(var(--radius)*2)]",
        className,
      )}
    >
      {picture && (
        // Of a picture that never comes the browser would show its sign and its alt across the header. The ground
        // lies over both, which it only does while there is no picture, and a screen reader still reads the alt.
        <div className="absolute inset-0 -z-10 overflow-hidden *:size-full [&_img]:relative [&_img]:size-full [&_img]:max-w-none [&_img]:object-cover [&_img]:text-transparent [&_img]:after:absolute [&_img]:after:inset-0 [&_img]:after:bg-background">
          {picture}
        </div>
      )}
      <HeroCopy
        className={cn(
          "relative max-w-2xl! forced-colors:bg-[Canvas] forced-colors:p-4",
          places[align],
        )}
      >
        {/* 70 % of the ground leaves the words 5:1 on pure white and on pure black. It goes with them, however many they are. */}
        <div
          aria-hidden="true"
          data-part="shade"
          className={cn(
            shade,
            shades[align],
            // To the foot of the picture and not much further: tools that measure contrast don't see that it is cut off
            // there, and would take it for the ground of what comes next.
            credit ? "-bottom-28 @5xl:-bottom-12" : "-bottom-8 @2xl:-bottom-12",
          )}
        />
        {eyebrow && <HeroEyebrow className="text-foreground">{eyebrow}</HeroEyebrow>}
        <HeroTitle id={titleId} headingLevel={headingLevel}>
          {title}
        </HeroTitle>
        {description && <HeroText className="text-foreground">{description}</HeroText>}
        {(action || more) && (
          <HeroActions className={cn("gap-x-6", align === "center" && "justify-center")}>
            {action && (
              <a href={action.href} className={buttonVariants({ size: "lg" })}>
                {action.label}
              </a>
            )}
            {more && (
              <Link
                href={more.href}
                standalone
                tone="default"
                className="inline-flex min-h-11 items-center gap-2"
              >
                <span className="min-w-0">{more.label}</span>
                <Arrow
                  aria-hidden="true"
                  className={cn("size-4 shrink-0", !isHere && "rtl:-scale-x-100")}
                />
              </Link>
            )}
          </HeroActions>
        )}
      </HeroCopy>
      {credit && (
        <p
          data-part="credit"
          className={cn(
            "relative min-w-0 text-xs/5 forced-colors:bg-[Canvas]",
            align === "center"
              ? "text-center"
              : "@5xl:absolute @5xl:bottom-3 @5xl:max-w-64 @5xl:rounded-md @5xl:bg-background/70 @5xl:px-2 @5xl:py-0.5",
            align === "start" && "@5xl:end-3",
            align === "end" && "@5xl:start-3",
          )}
        >
          {credit}
        </p>
      )}
    </Hero>
  );
}
