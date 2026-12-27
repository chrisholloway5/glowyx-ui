import { forwardRef, type JSX } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { scriptRoom, textClasses } from "../../lib/type-classes.js";

/**
 * The parts read the Hero's align, size and tone from its data attributes through `group/hero`, not
 * from a context, so that all of them render on a server.
 */

export interface HeroOwnProps {
  /** Where the words stand. With `start`, HeroMedia stands beside them once there is room. Default `center`. */
  align?: "start" | "center" | undefined;
  /** The space above and below, and the headline with it. Default `md`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** `screen` is at least as high as the window, less the bars that are fixed to its top. Default `auto`. */
  height?: "auto" | "screen" | undefined;
  /**
   * The ground. `inverse` is a dark band. `over-media` is for a picture or a film as the first child
   * (`absolute inset-0 -z-10`): it turns everything inside dark and lays a veil over the picture that
   * keeps the words readable on any. Default `default`.
   */
  tone?: "default" | "muted" | "inverse" | "over-media" | undefined;
}

export type HeroProps = PartProps<"section"> & HeroOwnProps;

const tones: Readonly<Record<NonNullable<HeroOwnProps["tone"]>, string>> = {
  default: "",
  muted: "bg-muted/50",
  inverse: "dark bg-card text-foreground [print-color-adjust:exact]",
  // Its ground shows until the picture is there, and when it never comes.
  "over-media": "dark bg-background text-foreground [print-color-adjust:exact]",
};

/**
 * Less below than above: the section that follows brings space of its own. The space below is a variable,
 * so that a picture can run over it.
 */
const spaces: Readonly<Record<NonNullable<HeroOwnProps["size"]>, string>> = {
  sm: "pt-10 [--glowyx-hero-below:2rem] @2xl:pt-16 @2xl:[--glowyx-hero-below:3rem]",
  md: "pt-14 [--glowyx-hero-below:2.5rem] @2xl:pt-24 @2xl:[--glowyx-hero-below:4rem]",
  lg: "pt-16 [--glowyx-hero-below:3rem] @2xl:pt-28 @2xl:[--glowyx-hero-below:5rem] @5xl:pt-36 @5xl:[--glowyx-hero-below:6rem]",
};

/**
 * The opening of a page: its width, its space and its ground. What lies behind the words, such as an
 * effect, is its first child. Give it the title's id as `aria-labelledby`, and it is a region with a name.
 * `--glowyx-hero-columns` sets the two columns of `align="start"` with a HeroMedia: `3fr 2fr`.
 */
export const Hero = forwardRef<HTMLElement, HeroProps>(function Hero(
  {
    align = "center",
    size = "md",
    height = "auto",
    tone = "default",
    className,
    children,
    ...props
  },
  ref,
) {
  const inner = [
    "mx-auto grid w-full grow grid-cols-[minmax(0,1fr)] content-center items-center gap-x-12 gap-y-10",
    // Container's width and margins, by the window as there, so that the words begin below the site's logo.
    "max-w-[calc(var(--glowyx-width-page,72rem)+2*var(--glowyx-hero-gutter))] px-(--glowyx-hero-gutter) pb-(--glowyx-hero-below)",
    "[--glowyx-hero-gutter:var(--glowyx-pad-page,1rem)] sm:[--glowyx-hero-gutter:var(--glowyx-pad-page,1.5rem)] lg:[--glowyx-hero-gutter:var(--glowyx-pad-page,2rem)]",
    spaces[size],
    // A Section on the same ground brings the space between the two.
    tone === "default" &&
      "group-has-[+[data-slot=section][data-tone=default]:not([data-separate])]/hero:[--glowyx-hero-below:0px] @2xl:group-has-[+[data-slot=section][data-tone=default]:not([data-separate])]/hero:[--glowyx-hero-below:0px] @5xl:group-has-[+[data-slot=section][data-tone=default]:not([data-separate])]/hero:[--glowyx-hero-below:0px]",
    // In a hero as high as the window the rows share the height, so that the picture reaches the edge.
    "has-[>[data-slot=hero-media][data-bleed=bottom]]:content-stretch",
    // Sizes for the whole width would break words of ten letters in half of it. Up to this one 13 fit.
    align === "start" &&
      "@5xl:has-[>[data-slot=hero-media]]:[--glowyx-hero-title-max:min(3.75rem,5.4cqi)] @5xl:has-[>[data-slot=hero-media]]:grid-cols-[var(--glowyx-hero-columns,minmax(0,1fr)_minmax(0,1fr))]",
  ];
  return usePart(
    "section",
    "hero",
    // Clip, not hidden: a hidden overflow would hold what is sticky inside.
    // And all text in it takes this over: a word that is longer than its line breaks.
    `group/hero wrap-break-word @container relative isolate flex w-full scroll-mt-[max(0px,var(--glowyx-inset-top,0px)-var(--glowyx-kept-top,0px))] flex-col overflow-clip ${
      height === "screen" ? "min-h-[calc(100svh-var(--glowyx-inset-top,0px))]" : ""
    } ${tones[tone]}`,
    {
      ...props,
      className,
      children: (
        <>
          <div data-slot="hero-inner" className={inner.filter(Boolean).join(" ")}>
            {children}
          </div>
          {tone === "over-media" && <div data-slot="hero-veil" className={veil} aria-hidden />}
        </>
      ),
    },
    ref,
    { "data-align": align, "data-size": size, "data-height": height, "data-tone": tone },
  );
});

/**
 * It comes after the picture in the page, so it is drawn over it, and both stay behind the words.
 * 65% of the dark ground keeps the light text at 5:1 even on white. Beside words at the start the
 * picture may show: they end before 70% of the width. With a HeroMedia there can be words on both sides.
 */
const veil = [
  "pointer-events-none absolute inset-0 -z-10 bg-background/65 forced-colors:hidden",
  "group-not-has-[[data-slot=hero-media]]/hero:group-data-[align=start]/hero:@5xl:bg-transparent",
  "group-not-has-[[data-slot=hero-media]]/hero:group-data-[align=start]/hero:@5xl:bg-linear-to-r",
  "rtl:group-not-has-[[data-slot=hero-media]]/hero:group-data-[align=start]/hero:@5xl:bg-linear-to-l",
  "from-background/70 from-70% to-background/10",
].join(" ");

export type HeroCopyProps = PartProps<"div">;

/** Holds the words and the buttons, and keeps the lines short enough to read. */
export const HeroCopy = forwardRef<HTMLElement, HeroCopyProps>(function HeroCopy(props, ref) {
  return usePart(
    "div",
    "hero-copy",
    [
      "flex w-full min-w-0 max-w-3xl flex-col items-start text-start",
      "group-data-[size=sm]/hero:max-w-2xl group-data-[size=lg]/hero:max-w-4xl",
      "group-data-[align=center]/hero:items-center group-data-[align=center]/hero:justify-self-center group-data-[align=center]/hero:text-center",
      // As far as the full strength of the veil reaches.
      "group-data-[align=start]/hero:group-data-[tone=over-media]/hero:max-w-2xl",
      "forced-colors:group-data-[tone=over-media]/hero:bg-[Canvas] forced-colors:group-data-[tone=over-media]/hero:p-4",
    ].join(" "),
    props,
    ref,
  );
});

/** Grey words and the brand colour are too faint on a picture. */
const onMedia = "group-data-[tone=over-media]/hero:text-foreground";

export type HeroEyebrowProps = PartProps<"p">;

/** The small line above the title: a paragraph, or a link with `render={<a href="…" />}`. */
export const HeroEyebrow = forwardRef<HTMLElement, HeroEyebrowProps>(
  function HeroEyebrow(props, ref) {
    return usePart(
      "p",
      "hero-eyebrow",
      `wrap-anywhere inline-flex min-h-6 max-w-full items-center gap-2 rounded-sm underline-offset-4 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring [&:is(a)]:hover:underline ${textClasses(
        { size: "label", weight: "semibold", tone: "primary" },
      )} ${onMedia}`,
      props,
      ref,
    );
  },
);

export interface HeroTitleOwnProps {
  /** `2` for a hero further down a page that has its h1 already. The size stays. Default `1`. */
  headingLevel?: 1 | 2 | undefined;
}

export type HeroTitleProps = PartProps<"h1"> & HeroTitleOwnProps;

const headings = { 1: "h1", 2: "h2" } as const satisfies Record<
  number,
  keyof JSX.IntrinsicElements
>;

/**
 * The headline. Its size grows with the Hero's width and with the reader's text size: each middle value
 * has a part in rem, since one in cqi alone would ignore the browser's setting. The two factors are those
 * of all text styles.
 */
export const HeroTitle = forwardRef<HTMLElement, HeroTitleProps>(function HeroTitle(
  { headingLevel = 1, ...props },
  ref,
) {
  return usePart(
    headings[headingLevel] ?? "h1",
    "hero-title",
    [
      "wrap-break-word max-w-full text-balance font-[number:var(--glowyx-heading-weight,800)] tracking-[calc(-0.02em*var(--glowyx-text-tracking,1))] not-first:mt-3",
      scriptRoom,
      // Only long words are cut, and only by browsers that can be told so: the others would cut any.
      "[hyphenate-limit-chars:14_6_6] supports-[hyphenate-limit-chars:14]:hyphens-auto",
      "text-[length:calc(clamp(2.25rem,1.57rem_+_3.4cqi,var(--glowyx-hero-title-max,3.75rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] leading-[calc(1.08+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]",
      "group-data-[size=sm]/hero:text-[length:calc(clamp(1.875rem,1.59rem_+_1.42cqi,2.5rem)*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] group-data-[size=sm]/hero:leading-[calc(1.15+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]",
      "group-data-[size=lg]/hero:text-[length:calc(clamp(2.5rem,1.44rem_+_5.3cqi,var(--glowyx-hero-title-max,5.25rem))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] group-data-[size=lg]/hero:leading-[calc(1.03+var(--glowyx-text-leading-extra,var(--glowyx-script-room,0)))]",
    ].join(" "),
    props,
    ref,
  );
});

export type HeroTextProps = PartProps<"p">;

/** The lead: one or two sentences under the title. */
export const HeroText = forwardRef<HTMLElement, HeroTextProps>(function HeroText(props, ref) {
  return usePart(
    "p",
    "hero-text",
    `wrap-break-word max-w-[min(60ch,100%)] not-first:mt-5 ${textClasses({ size: "lead", tone: "muted", wrap: "pretty" })} ${onMedia}`,
    props,
    ref,
  );
});

export type HeroActionsProps = PartProps<"div">;

/** Buttons side by side. In less than 25rem of its own width each has a line to itself. */
export const HeroActions = forwardRef<HTMLElement, HeroActionsProps>(
  function HeroActions(props, ref) {
    return usePart(
      "div",
      "hero-actions",
      [
        "@container flex w-full min-w-0 flex-wrap items-center gap-3 not-first:mt-8 @max-[25rem]:*:w-full group-data-[align=center]/hero:justify-center",
        // A long label, or large text, takes two lines there: a button that can't break would lose the end of it.
        "@max-[25rem]:[&>.glowyx:not([data-slot=icon-button])]:h-auto @max-[25rem]:[&>.glowyx:not([data-slot=icon-button])]:min-h-(--glowyx-control-lg,--spacing(11)) @max-[25rem]:[&>.glowyx:not([data-slot=icon-button])]:max-w-full",
        "@max-[25rem]:[&>.glowyx:not([data-slot=icon-button])]:whitespace-normal @max-[25rem]:[&>.glowyx:not([data-slot=icon-button])]:wrap-anywhere @max-[25rem]:[&>.glowyx:not([data-slot=icon-button])]:py-2 @max-[25rem]:[&>.glowyx:not([data-slot=icon-button])]:text-center",
      ].join(" "),
      props,
      ref,
    );
  },
);

export type HeroNoteProps = PartProps<"p">;

/** The small print below the buttons. */
export const HeroNote = forwardRef<HTMLElement, HeroNoteProps>(function HeroNote(props, ref) {
  return usePart(
    "p",
    "hero-note",
    `wrap-break-word max-w-[min(60ch,100%)] not-first:mt-4 ${textClasses({ size: "body-sm", tone: "muted", wrap: "pretty" })} ${onMedia}`,
    props,
    ref,
  );
});

export interface HeroMediaOwnProps {
  /** The edge of the Hero that it runs to, over the space there: `end` or `bottom`. Default `none`. */
  bleed?: "none" | "end" | "bottom" | undefined;
}

export type HeroMediaProps = PartProps<"div"> & HeroMediaOwnProps;

const bleeds: Readonly<Record<NonNullable<HeroMediaOwnProps["bleed"]>, string>> = {
  none: "",
  // The space at the side, or what a wide Hero has beyond its content where that is more.
  end: "me-[calc(-1*max(var(--glowyx-hero-gutter,0px),(100cqi-var(--glowyx-width-page,72rem))/2))]",
  bottom: "-mb-(--glowyx-hero-below,0px) self-end",
};

/** The picture, screen or card that goes with the words. Direct child of Hero. */
export const HeroMedia = forwardRef<HTMLElement, HeroMediaProps>(function HeroMedia(
  { bleed = "none", ...props },
  ref,
) {
  return usePart("div", "hero-media", `min-w-0 ${bleeds[bleed]}`, props, ref, {
    "data-bleed": bleed,
  });
});
