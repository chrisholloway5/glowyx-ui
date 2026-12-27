"use client";

import { cn } from "cn";
import {
  Button,
  Container,
  type ContainerOwnProps,
  DrawerClose,
  MenuCloseIcon,
  MobileNav,
  MobileNavContent,
  MobileNavLink,
  MobileNavList,
  MobileNavTrigger,
  useMediaQuery,
  useResizeObserver,
} from "glowyx-ui";
import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import type {
  foot as ourFoot,
  labels as ourLabels,
  StageLink,
} from "./site-header-fullscreen-data";

export interface FullscreenMenuProps {
  brand: ReactNode;
  home: string;
  links: readonly StageLink[];
  foot: typeof ourFoot;
  stage: "default" | "inverse";
  path?: string | null | undefined;
  width?: ContainerOwnProps["size"] | undefined;
  labels: typeof ourLabels;
}

/** Where something is in the window. */
interface Place {
  top: number;
  left: number;
  width: number;
  height: number;
}
const nowhere: Place = { top: 0, left: 0, width: 0, height: 0 };
const placeOf = (element: Element | null | undefined): Place => {
  const { top, left, width, height } = element?.getBoundingClientRect() ?? nowhere;
  return { top, left, width, height };
};

/**
 * The word and its two lines, for the button that opens and the one that closes. Each keeps the room of the
 * other's word as well, so both are equally wide in every language. Where large text leaves no room, the name
 * of the company keeps it, and the two lines stand alone.
 */
const button =
  "flex-row-reverse px-3 @max-[17rem]:*:last:sr-only *:last:text-end *:last:after:invisible *:last:after:block *:last:after:h-0 *:last:after:content-(--other-word)";
const other = (word: string) => ({ "--other-word": JSON.stringify(word) }) as CSSProperties;

/** About how wide a word is, in parts of the font's size: a little too wide, never too narrow. */
const widthOf = (word: string) =>
  Array.from(word).reduce(
    (sum, letter) =>
      sum +
      (/[\s.,:;'’!|()ijlfrtI]/.test(letter)
        ? 0.33
        : /[mwMW@]|[\u3000-\u9fff\uac00-\ud7af]/.test(letter)
          ? 1
          : 0.62),
    0,
  );

/** The words of a link begin at its very edge here, so the ring of the focus lies around it and not in it. */
const ringAround =
  "focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:ring-0";

/** The button with the word Menu, and what it opens: a dialog as large as the window. */
export function FullscreenMenu({
  brand,
  home,
  links,
  foot,
  stage,
  path,
  width,
  labels,
}: FullscreenMenuProps) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(0);
  const trigger = useRef<HTMLElement>(null);
  const bar = useRef<Element | null>(null);
  const first = useRef<HTMLElement>(null);
  /** Where the bar and its button are, so that the ones in the stage lie exactly over them. */
  const [places, setPlaces] = useState({ bar: nowhere, button: nowhere });
  const measure = () => {
    bar.current = trigger.current?.closest("[data-slot=navbar]") ?? null;
    const [place, button] = [placeOf(bar.current), placeOf(trigger.current)];
    // A bar far down in the window would leave no room for the links: then the stage has its own at the top.
    const lift = place.top > innerHeight / 5 ? place.top : 0;
    setPlaces({
      bar: { ...place, top: place.top - lift },
      button: { ...button, top: button.top - lift },
    });
  };
  // Also when the page loses its scrollbar as the stage opens.
  useResizeObserver(bar, measure, { enabled: open });

  const hasPictures = links.some(({ picture }) => picture);
  // Asked in the browser alone, as nothing of the stage is in the server's HTML: a phone loads no picture.
  const isWide = useMediaQuery("(min-width: 64rem) and (min-height: 30rem)");
  const withPictures = hasPictures && isWide;
  return (
    <MobileNav
      open={open}
      onOpenChange={(next) => {
        if (next) {
          measure();
          setShown(0);
        }
        setOpen(next);
      }}
      path={path}
      backCloses
    >
      <MobileNavTrigger
        ref={trigger}
        showLabel
        label={labels.menu}
        aria-label={labels.menu}
        style={other(labels.close)}
        className={cn(button, "-me-3")}
      />
      <MobileNavContent
        from="full"
        title={labels.menu}
        header={null}
        initialFocus={first}
        className={cn(
          "group/stage bg-(--ground) bg-none ps-0 pe-0 pt-0 rtl:bg-none",
          stage === "inverse" ? "dark [--ground:var(--card)]" : "[--ground:var(--background)]",
          // A curtain from above, so that nothing in it moves away from its place.
          "transition-[clip-path] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] [clip-path:inset(0)] data-ending-style:duration-250 data-ending-style:[clip-path:inset(0_0_100%)] data-starting-style:[clip-path:inset(0_0_100%)]",
          "data-[swipe-direction=left]:data-ending-style:[transform:none] data-[swipe-direction=left]:data-starting-style:[transform:none] data-[swipe-direction=right]:data-ending-style:[transform:none] data-[swipe-direction=right]:data-starting-style:[transform:none]",
        )}
      >
        <div
          // It has no edge that a finger could pull it by.
          data-base-ui-swipe-ignore=""
          className="wrap-anywhere flex min-h-full shrink-0 flex-col [container:stage/inline-size]"
        >
          <div
            style={{ marginTop: places.bar.top, height: places.bar.height }}
            className="sticky top-0 z-10 shrink-0 bg-(--ground)"
          >
            <DrawerClose
              render={<Button variant="ghost" size="lg" />}
              aria-label={labels.close}
              style={{
                ...other(labels.menu),
                ...places.button,
                top: places.button.top - places.bar.top,
              }}
              className={cn(button, "absolute")}
            >
              <MenuCloseIcon lines={2} on className="size-6" />
              <span>{labels.close}</span>
            </DrawerClose>
            <Container size={width} className="flex h-full items-center gap-x-3 md:gap-x-5">
              <MobileNavLink
                href={home}
                className="min-w-0 rounded-sm text-foreground focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:outline-offset-2"
              >
                {brand}
                <span className="sr-only">, {labels.home}</span>
              </MobileNavLink>
              {/* The room of the button, or a long name would run below it. */}
              <span style={{ width: places.button.width }} className="ms-auto shrink-0" />
            </Container>
          </div>
          <Container
            size={width}
            className={cn(
              "grid grow grid-cols-1 content-between gap-x-8 gap-y-10 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
              withPictures && "grid-cols-[minmax(0,1fr)_minmax(0,calc(41.667%-1.167rem))]",
            )}
            style={
              {
                "--rows": links.length,
                "--above": `${Math.max(0, places.bar.top)}px`,
                "--widest": Math.max(1, ...links.map(({ label }) => widthOf(label))).toFixed(2),
              } as CSSProperties
            }
          >
            <MobileNavList
              label={labels.main}
              className="group/list min-h-0 flex-none self-center overflow-visible [&_[data-slot=mobile-nav-item]:last-child]:border-b"
            >
              {links.map(({ label, href, note }, index) => (
                <MobileNavLink
                  key={label}
                  ref={index === 0 ? first : undefined}
                  href={href}
                  onPointerEnter={() => setShown(index)}
                  onFocus={() => setShown(index)}
                  style={{ "--index": index } as CSSProperties}
                  className={cn(
                    "rounded-none px-0 py-[0.16em] font-[family-name:var(--font-heading,inherit)] font-[number:var(--glowyx-heading-weight,650)] tracking-[-0.03em]",
                    ringAround,
                    // The others step back, as no ground marks the one under the pointer.
                    "transition-colors duration-200 hover:bg-transparent! group-has-[a:hover]/list:not-hover:not-focus-visible:text-muted-foreground motion-reduce:transition-none",
                    "text-[length:clamp(2rem,min((100dvh-17rem-var(--above))/var(--rows)/1.45,90cqi/var(--widest)),var(--most))] [--most:3.25rem] @2xl/stage:[--most:4.5rem] @5xl/stage:[--most:6rem]",
                    // After the size, which would take a line height before it away.
                    "leading-[1.1]",
                  )}
                >
                  <span className="flex flex-col gap-y-1.5 pb-1 @2xl/stage:flex-row @2xl/stage:pb-0 @2xl/stage:flex-wrap @2xl/stage:items-baseline @2xl/stage:justify-between @2xl/stage:gap-x-6">
                    <span className="min-w-0">{label}</span>
                    {note && (
                      <span className="min-w-0 font-normal text-muted-foreground text-sm/5 tracking-normal">
                        {note}
                      </span>
                    )}
                  </span>
                </MobileNavLink>
              ))}
            </MobileNavList>
            {withPictures && (
              <div aria-hidden="true" className="relative min-h-0 overflow-hidden bg-muted">
                {links.map(({ label, picture }, index) => (
                  <div
                    key={label}
                    className={cn(
                      "absolute inset-0 transition-opacity duration-300 *:size-full *:object-cover motion-reduce:transition-none",
                      index !== shown && "opacity-0",
                    )}
                  >
                    {picture}
                  </div>
                ))}
              </div>
            )}
            {foot && <Foot {...foot} label={labels.elsewhere} />}
          </Container>
        </div>
      </MobileNavContent>
    </MobileNav>
  );
}

function Foot({
  address = [],
  links = [],
  label,
}: NonNullable<typeof ourFoot> & { label: string }) {
  return (
    <div className="col-span-full flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 text-sm">
      {address.length > 0 && (
        <address className="flex min-w-0 max-w-full flex-wrap gap-x-3 text-muted-foreground not-italic">
          {address.map((line) => (
            <span key={line} className="min-w-0">
              {line}
            </span>
          ))}
        </address>
      )}
      {links.length > 0 && (
        <MobileNavList
          label={label}
          className="min-h-0 min-w-0 flex-initial overflow-visible [&_[data-slot=mobile-nav-item]]:border-t-0 [&_[data-slot=mobile-nav-items]]:flex [&_[data-slot=mobile-nav-items]]:flex-wrap [&_[data-slot=mobile-nav-items]]:gap-x-6"
        >
          {links.map((link) => (
            <MobileNavLink
              key={link.label}
              href={link.href}
              className={cn(
                "min-h-0 rounded-sm px-0 py-1 text-sm/5 underline underline-offset-4 pointer-coarse:min-h-0 pointer-coarse:py-2.5",
                ringAround,
              )}
              {...(link.external && { target: "_blank", rel: "noreferrer" })}
            >
              {link.label}
            </MobileNavLink>
          ))}
        </MobileNavList>
      )}
    </div>
  );
}
