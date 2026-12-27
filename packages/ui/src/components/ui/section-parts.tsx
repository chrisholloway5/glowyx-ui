"use client";

import { cn } from "cn";
import {
  createContext,
  forwardRef,
  type JSX,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";
import { Container, type ContainerOwnProps } from "./container.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

interface Scope {
  level: Level;
  /** The id that the title takes when it has none of its own. */
  titleId: string;
  /** Names the section by a title that is there now. What it returns takes the name back. */
  claim: (id: string) => () => void;
}
const ScopeContext = createContext<Scope | null>(null);

const heading = (level: number) => `h${Math.min(level, 6)}` as keyof JSX.IntrinsicElements & "h2";

/**
 * The tokens on the brand's own colour. The element keeps its two colours under other names, and its
 * children take every token from those: on one element `--primary` can't be made from `--primary`.
 * So a button is filled with the light colour and has dark words, and a link, a field and a focus ring show.
 * 10% of the text colour in a fill leaves the text on it 4.9:1 in the theme where it is faintest.
 */
const onPrimary = [
  "bg-primary text-primary-foreground [--glowyx-section-ground:var(--primary)] [print-color-adjust:exact]",
  "[--glowyx-section-brand:var(--primary)] [--glowyx-section-ink:var(--primary-foreground)]",
  "*:[--background:var(--glowyx-section-brand)] *:[--foreground:var(--glowyx-section-ink)]",
  "*:[--card:var(--glowyx-section-brand)] *:[--card-foreground:var(--glowyx-section-ink)]",
  "*:[--primary:var(--glowyx-section-ink)] *:[--primary-foreground:var(--glowyx-section-brand)] *:[--primary-hover:initial] *:[--primary-active:initial]",
  "*:[--secondary:color-mix(in_oklab,var(--glowyx-section-ink)_10%,var(--glowyx-section-brand))] *:[--secondary-foreground:var(--glowyx-section-ink)]",
  "*:[--muted:color-mix(in_oklab,var(--glowyx-section-ink)_10%,var(--glowyx-section-brand))] *:[--muted-foreground:var(--glowyx-section-ink)]",
  "*:[--accent:color-mix(in_oklab,var(--glowyx-section-ink)_10%,var(--glowyx-section-brand))] *:[--accent-foreground:var(--glowyx-section-ink)]",
  "*:[--border:color-mix(in_oklab,var(--glowyx-section-ink)_30%,var(--glowyx-section-brand))] *:[--input:color-mix(in_oklab,var(--glowyx-section-ink)_60%,var(--glowyx-section-brand))] *:[--ring:var(--glowyx-section-ink)]",
  // Red on blue can't be read. The icon and the words say what is wrong.
  "*:[--destructive:var(--glowyx-section-ink)] *:[--destructive-foreground:var(--glowyx-section-brand)]",
  "*:[--success:var(--glowyx-section-ink)] *:[--success-foreground:var(--glowyx-section-brand)]",
].join(" ");

/**
 * The space between two sections belongs to the second: where both have the same ground, the first gives
 * its own up. With two spaces the page would have a hole between them that is twice as high as the space
 * at the edge of a band. Through a variable, so that a `pb-` class of the caller's still wins.
 *
 * Each says its ground as one plain colour too, for what sticks in it and covers the lines that go by.
 */
const tones: Readonly<Record<NonNullable<SectionOwnProps["tone"]>, string>> = {
  default:
    "[--glowyx-section-ground:var(--background)] not-data-separate:has-[+[data-slot=section][data-tone=default]:not([data-separate])]:[--glowyx-section-below:0px]",
  muted:
    "bg-muted/50 [--glowyx-section-ground:color-mix(in_srgb,var(--muted)_50%,var(--background))] not-data-separate:has-[+[data-slot=section][data-tone=muted]:not([data-separate])]:[--glowyx-section-below:0px]",
  outlined:
    "border-y border-border [--glowyx-section-ground:var(--background)] has-[+[data-slot=section][data-tone=outlined]]:border-b-0",
  inverse:
    "dark bg-card text-foreground [print-color-adjust:exact] [--glowyx-section-ground:var(--card)] not-data-separate:has-[+[data-slot=section][data-tone=inverse]:not([data-separate])]:[--glowyx-section-below:0px]",
  primary: `${onPrimary} not-data-separate:has-[+[data-slot=section][data-tone=primary]:not([data-separate])]:[--glowyx-section-below:0px]`,
};

/** From a phone of 390 px to a window of 1440 px: 40 to 56, 64 to 96 and 80 to 144 px. */
const spaces: Readonly<Record<NonNullable<SectionOwnProps["spacing"]>, string>> = {
  sm: "[--glowyx-section-space:calc(clamp(2.5rem,2.13rem_+_1.52vw,3.5rem)*var(--glowyx-section-parts-rhythm,1))] [--glowyx-section-head:clamp(1.75rem,1.56rem_+_0.76vw,2.25rem)]",
  md: "[--glowyx-section-space:calc(clamp(4rem,3.26rem_+_3.05vw,6rem)*var(--glowyx-section-parts-rhythm,1))] [--glowyx-section-head:clamp(2.25rem,1.79rem_+_1.9vw,3.5rem)]",
  lg: "[--glowyx-section-space:calc(clamp(5rem,3.51rem_+_6.1vw,9rem)*var(--glowyx-section-parts-rhythm,1))] [--glowyx-section-head:clamp(2.75rem,2.1rem_+_2.67vw,4.5rem)]",
};

export interface SectionOwnProps {
  /**
   * The level of its title; names inside, in a `SectionItemTitle`, are one below. Default `2`, or one
   * below the section it stands in.
   */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | undefined;
  /** The space above and below. `sm` belongs to what stands above it. Default `md`. */
  spacing?: "sm" | "md" | "lg" | undefined;
  /**
   * The ground. `muted` is a quiet band, `outlined` has a hairline above and below, `inverse` is a dark
   * band in both modes, and `primary` is filled with the brand's colour. What stands in the last two
   * takes the colours that go with them. Default `default`.
   */
  tone?: "default" | "muted" | "outlined" | "inverse" | "primary" | undefined;
  /** The most room its content takes, as Container has it. Default `lg`. */
  width?: ContainerOwnProps["size"] | undefined;
  /**
   * Keeps all of its space beside a section of the same tone, for one that has a ground of its own, such
   * as an effect. Default `false`.
   */
  separate?: boolean | undefined;
}
export type SectionProps = SectionOwnProps & PartProps<"section">;

/**
 * A part of a page: its width, its space, its ground, and a region with the name of its `SectionTitle`.
 * It is a container: `@2xl:` and `@5xl:` in it ask for its own width, not for the window's. Inside another
 * container, such as a card, write `@2xl/section:`.
 */
export const Section = forwardRef<HTMLElement, SectionProps>(function Section(
  {
    headingLevel,
    spacing = "md",
    tone = "default",
    width = "lg",
    separate = false,
    children,
    ...props
  },
  ref,
) {
  const outer = useContext(ScopeContext);
  const level = headingLevel ?? ((outer ? Math.min(outer.level + 1, 6) : 2) as Level);
  const titleId = useId();
  // While a server renders nobody knows whether a title will come. Nearly every section has one, so the
  // name is in its HTML. Without one it goes, and the section is no region.
  const [name, setName] = useState<string | undefined>(titleId);
  const titled = useRef(false);
  const scope = useMemo<Scope>(
    () => ({
      level,
      titleId,
      claim(id) {
        titled.current = true;
        setName(id);
        return () => {
          titled.current = false;
          setName(undefined);
        };
      },
    }),
    [level, titleId],
  );
  // A title in it has run its own effect by now.
  useIsomorphicLayoutEffect(() => {
    if (!titled.current) setName(undefined);
  }, []);

  return usePart(
    "section",
    "section",
    cn(
      // Clip along the width only: what is sticky inside goes on sticking, and no shadow is cut below.
      "group/section @container/section relative isolate w-full min-w-0 scroll-mt-[max(0px,var(--glowyx-inset-top,0px)-var(--glowyx-kept-top,0px))] overflow-x-clip",
      // All text in it takes this over: a word that is longer than its line breaks, and is not clipped.
      "wrap-break-word",
      "pt-(--glowyx-section-space) pb-(--glowyx-section-below) [--glowyx-section-below:var(--glowyx-section-space)]",
      spaces[spacing],
      tones[tone],
    ),
    {
      ...props,
      children: (
        <ScopeContext.Provider value={scope}>
          <Container size={width}>{children}</Container>
        </ScopeContext.Provider>
      ),
    },
    ref,
    {
      "aria-labelledby": props["aria-label"] ? undefined : name,
      "data-tone": tone,
      "data-spacing": spacing,
      "data-separate": separate ? "" : undefined,
    },
  );
});

export interface SectionHeaderOwnProps {
  /** Where the words stand. Default `start`. */
  align?: "start" | "center" | undefined;
  /**
   * `split` puts the text and the buttons on the other side once there is room, level with the end of
   * the title. It goes with `align="start"`. Default `stack`.
   */
  layout?: "stack" | "split" | undefined;
}
export type SectionHeaderProps = SectionHeaderOwnProps & PartProps<"div">;

/*
 * A split header is a grid. The first row is the eyebrow's; the title spans the two below, where the text
 * and the buttons stand beside it. Without buttons the text takes both.
 */

/** The title with what belongs to it. There is space below it, unless it is all the section holds. */
export const SectionHeader = forwardRef<HTMLElement, SectionHeaderProps>(function SectionHeader(
  { align = "start", layout = "stack", ...props },
  ref,
) {
  const split = layout === "split" && align === "start";
  return usePart(
    "div",
    "section-header",
    cn(
      // The space loses to any class of the caller's, and `:not(br)` lets it win against the reset in styles.css.
      "group/section-header flex min-w-0 flex-col [:where(&:not(:last-child)):not(br)]:mb-(--glowyx-section-head,3rem)",
      // A column that isn't stretched is as wide as its longest word, unless it is told not to.
      "[:where(&)>*]:max-w-full",
      align === "center" ? "items-center text-center" : "items-start text-start",
      split &&
        "@3xl/section:grid @3xl/section:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @3xl/section:items-end @3xl/section:gap-x-16",
    ),
    props,
    ref,
    { "data-align": align, "data-layout": split ? "split" : "stack" },
  );
});

export type SectionEyebrowProps = PartProps<"p">;

/** A few words above the title that say what kind of thing comes: a paragraph, never a heading. */
export const SectionEyebrow = forwardRef<HTMLElement, SectionEyebrowProps>(
  function SectionEyebrow(props, ref) {
    return usePart(
      "p",
      "section-eyebrow",
      cn(
        "wrap-anywhere mb-3 max-w-full",
        textClasses({ size: "label", weight: "semibold", tone: "primary" }),
        "@3xl/section:group-data-[layout=split]/section-header:row-start-1",
      ),
      props,
      ref,
    );
  },
);

export interface SectionTitleOwnProps {
  /** `sm` for a quiet one, `lg` for a statement with little below it. Default `md`. */
  size?: "sm" | "md" | "lg" | undefined;
}
export type SectionTitleProps = SectionTitleOwnProps & PartProps<"h2">;

const titleSizes = { sm: "title-xl", md: "display-sm", lg: "display-md" } as const;

/** The section's heading, which names it. Its level is the section's. */
export const SectionTitle = forwardRef<HTMLElement, SectionTitleProps>(function SectionTitle(
  { size = "md", ...props },
  ref,
) {
  const scope = useContext(ScopeContext);
  const id = props.id ?? scope?.titleId;
  const claim = scope?.claim;
  useIsomorphicLayoutEffect(() => (id && claim ? claim(id) : undefined), [id, claim]);
  return usePart(
    heading(scope?.level ?? 2),
    "section-title",
    cn(
      "wrap-break-word max-w-[min(48rem,100%)] text-balance",
      // Only long words are cut, and only by browsers that can be told so: the others would cut any.
      "[hyphenate-limit-chars:14_6_6] supports-[hyphenate-limit-chars:14]:hyphens-auto",
      textClasses({ size: titleSizes[size] }),
      "@3xl/section:group-data-[layout=split]/section-header:row-span-2 @3xl/section:group-data-[layout=split]/section-header:row-start-2",
    ),
    props,
    ref,
    { id, "data-size": size },
  );
});

export type SectionDescriptionProps = PartProps<"p">;

/** One or two sentences under the title. */
export const SectionDescription = forwardRef<HTMLElement, SectionDescriptionProps>(
  function SectionDescription(props, ref) {
    return usePart(
      "p",
      "section-description",
      cn(
        "wrap-break-word max-w-[min(58ch,100%)] not-first:mt-4",
        textClasses({ size: "body-lg", tone: "muted", wrap: "pretty" }),
        // In the middle two short words on a last line look lost, and the lines are few.
        "group-data-[align=center]/section-header:text-balance",
        "@3xl/section:group-data-[layout=split]/section-header:col-start-2 @3xl/section:group-data-[layout=split]/section-header:row-start-2",
        "@3xl/section:group-data-[layout=split]/section-header:mt-0 @3xl/section:group-data-[layout=split]/section-header:last:row-end-4",
      ),
      props,
      ref,
    );
  },
);

export interface SectionActionsOwnProps {
  /** On a phone each button has a line of its own, as wide as the section. Default `false`. */
  stretch?: boolean | undefined;
}
export type SectionActionsProps = SectionActionsOwnProps & PartProps<"div">;

/** Buttons and links side by side: in the header, or at the end of a section. */
export const SectionActions = forwardRef<HTMLElement, SectionActionsProps>(function SectionActions(
  { stretch = false, ...props },
  ref,
) {
  return usePart(
    "div",
    "section-actions",
    cn(
      "flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-3 not-first:mt-7",
      "group-data-[align=center]/section-header:justify-center",
      stretch && "@max-md/section:*:w-full",
      // On a phone a long label, or large text, takes two lines: a button that can't break would lose the end of it.
      "@max-md/section:[&>.glowyx:not([data-slot=icon-button])]:h-auto @max-md/section:[&>.glowyx:not([data-slot=icon-button])]:min-h-(--glowyx-control-lg,--spacing(11)) @max-md/section:[&>.glowyx:not([data-slot=icon-button])]:max-w-full",
      "@max-md/section:[&>.glowyx:not([data-slot=icon-button])]:whitespace-normal @max-md/section:[&>.glowyx:not([data-slot=icon-button])]:wrap-anywhere @max-md/section:[&>.glowyx:not([data-slot=icon-button])]:py-2 @max-md/section:[&>.glowyx:not([data-slot=icon-button])]:text-center",
      "@3xl/section:group-data-[layout=split]/section-header:col-start-2 @3xl/section:group-data-[layout=split]/section-header:row-start-3",
      // Without a text they stand at the end of the title's last line.
      "@3xl/section:group-data-[layout=split]/section-header:mt-0 @3xl/section:group-data-[layout=split]/section-header:[&:not([data-slot=section-description]+:where(&))]:justify-end",
      "@3xl/section:group-data-[layout=split]/section-header:[[data-slot=section-description]+&]:mt-5",
    ),
    props,
    ref,
    { "data-stretch": stretch ? "" : undefined },
  );
});

export interface SectionItemTitleOwnProps {
  /** Default `sm`. */
  size?: "sm" | "md" | "lg" | undefined;
}
export type SectionItemTitleProps = SectionItemTitleOwnProps & PartProps<"h3">;

const itemSizes = { sm: "title-sm", md: "title-md", lg: "title-lg" } as const;

/** The name of a feature, a step or a plan: a heading one level below the section's title. */
export const SectionItemTitle = forwardRef<HTMLElement, SectionItemTitleProps>(
  function SectionItemTitle({ size = "sm", ...props }, ref) {
    const scope = useContext(ScopeContext);
    return usePart(
      heading((scope?.level ?? 2) + 1),
      "section-item-title",
      cn("wrap-break-word min-w-0 text-balance", textClasses({ size: itemSizes[size] })),
      props,
      ref,
      { "data-size": size },
    );
  },
);

export interface SectionPanelOwnProps {
  /** The surface, in the words of Section's `tone`. Default `muted`. */
  tone?: "muted" | "outlined" | "inverse" | "primary" | undefined;
  /** The space inside. Default `md`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** On a phone it runs to both edges of the screen, without corners. Default `false`. */
  bleed?: boolean | undefined;
}
export type SectionPanelProps = SectionPanelOwnProps & PartProps<"div">;

const panelTones: Readonly<Record<NonNullable<SectionPanelOwnProps["tone"]>, string>> = {
  // Stronger than the band of the same name: a pale surface this small would have no edge.
  muted: "bg-muted [--glowyx-section-ground:var(--muted)]",
  outlined:
    "border border-border bg-card text-card-foreground [--glowyx-section-ground:var(--card)]",
  inverse:
    "dark bg-card text-foreground [print-color-adjust:exact] [--glowyx-section-ground:var(--card)]",
  primary: onPrimary,
};

const panelSizes = {
  sm: "p-5 @2xl/section:p-8",
  md: "px-5 py-8 @2xl/section:p-12",
  lg: "px-5 py-12 @2xl/section:px-12 @2xl/section:py-16 @5xl/section:py-20",
} as const;

/**
 * A large surface in a section, for what should stand apart as one thing: a call to action, a form. Its
 * tone changes the colours of what is in it, as Section's does.
 */
export const SectionPanel = forwardRef<HTMLElement, SectionPanelProps>(function SectionPanel(
  { tone = "muted", size = "md", bleed = false, ...props },
  ref,
) {
  return usePart(
    "div",
    "section-panel",
    cn(
      "relative isolate min-w-0 overflow-clip rounded-(--glowyx-section-parts-panel-radius,calc(var(--radius)*1.75)) forced-colors:border",
      panelTones[tone],
      panelSizes[size],
      // What is in it begins on the same line as what stands above and below it.
      bleed &&
        "@max-2xl/section:px-[max(1rem,var(--glowyx-container-reach,0px))] @max-2xl/section:mx-[calc(-1*var(--glowyx-container-reach,0px))] @max-2xl/section:rounded-none @max-2xl/section:border-x-0",
    ),
    props,
    ref,
    { "data-tone": tone, "data-size": size, "data-bleed": bleed ? "" : undefined },
  );
});
