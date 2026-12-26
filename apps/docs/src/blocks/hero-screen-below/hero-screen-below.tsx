import { cn } from "cn";
import {
  BrowserFrame,
  BrowserFrameScreen,
  buttonVariants,
  Hero,
  HeroActions,
  HeroCopy,
  HeroEyebrow,
  HeroMedia,
  HeroNote,
  type HeroProps,
  HeroText,
  HeroTitle,
  ScrollStage,
} from "glowyx-ui";
import { type ReactNode, useId } from "react";
import {
  captions as ourCaptions,
  screen as ourScreen,
  type ScreenCaption,
  text,
} from "./hero-screen-below-data";

interface HeroLink {
  label: string;
  href: string;
}

export interface HeroScreenBelowProps extends Omit<HeroProps, "title" | "children" | "align"> {
  /** `fading` runs out into the page below. `rising` lies back at first and stands up while people scroll. */
  look?: "fading" | "rising";
  /** `2` on a page that has its h1 already. */
  headingLevel?: 1 | 2;
  eyebrow?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  action?: HeroLink;
  /** The quieter way, or `null` for none. */
  secondAction?: HeroLink | null;
  note?: ReactNode;
  screen?: ReactNode;
  /** What is seen on it, in one sentence. */
  screenLabel?: string;
  /** What the window's bar shows. `null` for a photograph, which has no window. */
  address?: string | null;
  /** `null` leaves them out. */
  captions?: readonly ScreenCaption[] | null;
}

/** By how many there are, so that no row ends with a hole. */
const captionColumns: Readonly<Record<number, string>> = {
  1: "@2xl/hero-screen:mx-auto @2xl/hero-screen:max-w-sm",
  2: "@2xl/hero-screen:grid-cols-2",
  3: "@2xl/hero-screen:grid-cols-3",
  4: "@2xl/hero-screen:grid-cols-2 @5xl/hero-screen:grid-cols-4",
};

/** The words of a product, and a wide look at it that begins above the fold. */
export function HeroScreenBelow({
  look = "fading",
  headingLevel = 1,
  eyebrow = text.eyebrow,
  title = text.title,
  description = text.description,
  action = text.action,
  secondAction = text.secondAction,
  note = text.note,
  screen = ourScreen,
  screenLabel = text.screenLabel,
  address = text.address,
  captions = ourCaptions,
  ...props
}: HeroScreenBelowProps) {
  const titleId = useId();
  const frame = (
    <BrowserFrame
      bar={address === null ? "none" : "address"}
      address={address ?? undefined}
      label={screenLabel}
      className={cn(
        "shadow-2xl shadow-primary/10",
        // On a phone the bar takes room and says nothing, and the picture runs to both edges.
        "@max-2xl/hero-screen:rounded-none @max-2xl/hero-screen:border-x-0 @max-2xl/hero-screen:[&_[data-slot=browser-frame-bar]]:hidden",
      )}
    >
      <BrowserFrameScreen>{screen}</BrowserFrameScreen>
    </BrowserFrame>
  );

  return (
    <Hero aria-labelledby={titleId} {...props}>
      <HeroCopy>
        {eyebrow && <HeroEyebrow>{eyebrow}</HeroEyebrow>}
        <HeroTitle id={titleId} headingLevel={headingLevel}>
          {title}
        </HeroTitle>
        {description && <HeroText className="text-balance">{description}</HeroText>}
        <HeroActions>
          <a href={action.href} className={buttonVariants({ size: "lg" })}>
            {action.label}
          </a>
          {secondAction && (
            <a
              href={secondAction.href}
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              {secondAction.label}
            </a>
          )}
        </HeroActions>
        {note && <HeroNote>{note}</HeroNote>}
      </HeroCopy>
      <HeroMedia className="@container/hero-screen mt-4">
        <div
          className={cn(
            "relative isolate @max-2xl/hero-screen:mx-[calc(-1*var(--glowyx-hero-gutter,0px))]",
            // Light behind the window. A gradient and no blur: phones stutter with one of this size.
            "before:absolute before:inset-x-0 before:-top-16 before:-z-10 before:h-96 before:bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_26%,transparent),transparent)] forced-colors:before:hidden",
          )}
        >
          {look === "rising" ? (
            <ScrollStage from="tilted" start="load">
              {frame}
            </ScrollStage>
          ) : (
            // The picture itself fades, so it does on any ground. It ends at half its width, as long as there
            // is something on it: empty columns that fade look like a page that didn't load.
            <div className="overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent_98%)] @2xl/hero-screen:aspect-2/1 forced-colors:[mask-image:none]">
              {frame}
            </div>
          )}
        </div>
        {captions && (
          <ul
            className={cn(
              "relative grid grid-cols-1 gap-x-10 gap-y-6",
              captionColumns[captions.length] ?? captionColumns[3],
              // They reach into the part that has faded. Where nothing fades they stand below it.
              look === "rising"
                ? "mt-12"
                : "mt-2 forced-colors:mt-8 @2xl/hero-screen:not-forced-colors:-mt-6",
            )}
          >
            {captions.map((caption) => (
              <li key={caption.title} className="flex gap-3.5 @2xl/hero-screen:block">
                <span
                  aria-hidden="true"
                  className="mt-0.5 block shrink-0 text-primary [&_svg]:size-5"
                >
                  {caption.icon}
                </span>
                <div className="min-w-0 @2xl/hero-screen:mt-3">
                  <p className="font-semibold">{caption.title}</p>
                  <p className="mt-1 text-pretty text-muted-foreground text-sm">{caption.text}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </HeroMedia>
    </Hero>
  );
}
