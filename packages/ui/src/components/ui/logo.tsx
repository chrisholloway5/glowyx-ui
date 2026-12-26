"use client";

import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactElement,
} from "react";
import { useImageStatus } from "../../hooks/use-image-status.js";

/** A file's address, or an `svg` written in the page. */
export type LogoDrawing = string | ReactElement;

export interface LogoOwnProps {
  /** The product's name: what a screen reader says, and what shows when a file can't be loaded. */
  label: string;
  /** The sign with the word. */
  full?: LogoDrawing | undefined;
  /** The sign alone. With only one of the two, that one is shown everywhere. */
  sign?: LogoDrawing | undefined;
  /** `full` for a dark ground. Default `full`. */
  fullDark?: LogoDrawing | undefined;
  /** `sign` for a dark ground. Default `sign`. */
  signDark?: LogoDrawing | undefined;
  /** Which of them to show. Default `"full"`. */
  show?: "full" | "sign" | undefined;
  /** What it stands on. `"auto"` follows the mode of the page, or of the part around it. Default `"auto"`. */
  ground?: "auto" | "light" | "dark" | undefined;
  /** `"current"` paints an `svg` in the page in the colour of the text around it. Default `"original"`. */
  ink?: "original" | "current" | undefined;
  /** The height: `sm` 20px, `md` 28px, `lg` 40px, or a number of px, all of which grow with the text. Default `"md"`. */
  size?: "sm" | "md" | "lg" | number | undefined;
  /** Hides it from screen readers, for one beside the same name in words. Default `false`. */
  decorative?: boolean | undefined;
}

export type LogoProps = LogoOwnProps & Omit<ComponentPropsWithoutRef<"span">, "children">;

const heights = { sm: 20, md: 28, lg: 40 };

/*
 * Which of two drawings shows is said in CSS alone, so that a page from a server never flashes the wrong
 * one. The tokens turn two switches: in dark mode --glowyx-if-light is empty and --glowyx-if-dark is
 * missing, and in light mode the other way round. A variable that reads a missing one is missing too. So
 * --glowyx-logo-dark is there in dark mode only, and holds what `display` is then. An app that copied
 * this without the tokens has neither switch, and there the class `dark` decides.
 */
const onLight =
  "[--glowyx-logo-dark:var(--glowyx-if-light)_none] [--glowyx-logo-light:var(--glowyx-if-dark)_block] [--glowyx-logo-class:block] [.dark_&]:[--glowyx-logo-class:none]";
const onDark =
  "[--glowyx-logo-dark:var(--glowyx-if-light)_block] [--glowyx-logo-light:var(--glowyx-if-dark)_none] [--glowyx-logo-class:none] [.dark_&]:[--glowyx-logo-class:block]";
const swap = "[display:var(--glowyx-logo-dark,var(--glowyx-logo-light,var(--glowyx-logo-class)))]";

/** In forced colours the page's ground is the reader's, and a drawing keeps the one it was made for. */
const plates = {
  auto: "forced-colors:[&>:is(svg,img)]:bg-background",
  light: "forced-colors:[&>:is(svg,img)]:bg-[white]",
  dark: "forced-colors:[&>:is(svg,img)]:bg-[black]",
};

/** Whatever has a colour takes the text's: a gradient too, but not what only cuts something out. */
const inText =
  "[&_svg:not([fill=none])]:fill-current [&_svg[stroke]:not([stroke=none])]:stroke-current [&_svg_[fill]:not([fill=none],mask_*)]:fill-current [&_svg_[stroke]:not([stroke=none],mask_*)]:stroke-current";

/** What stands in for a drawing that isn't there. */
function LogoWords({ children }: { children: string }) {
  return (
    <span
      data-slot="logo-words"
      className="flex h-(--glowyx-logo-height) items-center whitespace-nowrap font-semibold text-[length:calc(var(--glowyx-logo-height)*0.6)] leading-none"
    >
      {children}
    </span>
  );
}

function LogoFile({ src, words }: { src: string; words: string }) {
  const { status, ...image } = useImageStatus(src);
  if (status === "error") return <LogoWords>{words}</LogoWords>;
  // eslint-disable-next-line -- a logo has one size, and its file is one the app serves itself
  return <img {...image} src={src} alt="" />;
}

/**
 * Your own logo, in the version that suits what it stands on. All of them have the same height, and the
 * width follows from the drawing. It adds nothing but a clear edge, which `m-0` takes away.
 */
export const Logo = forwardRef<HTMLSpanElement, LogoProps>(function Logo(
  {
    label,
    full,
    sign,
    fullDark,
    signDark,
    show = "full",
    ground = "auto",
    ink = "original",
    size = "md",
    decorative = false,
    className,
    style,
    ...props
  },
  ref,
) {
  const pairs = [
    [full, fullDark],
    [sign, signDark],
  ];
  if (show === "sign") pairs.reverse();
  const [light, dark] = pairs.find((pair) => pair.some(Boolean)) ?? [];
  const main = light || dark;
  // What takes the text's colour is right on any ground. A file can't.
  const inked = ink === "current" && typeof main !== "string";
  const other = inked ? undefined : dark;
  const both = ground === "auto" && main && other && main !== other;

  // Beside the same name in words, nothing says it twice. Where only the sign has room, its first letter
  // has.
  const words = decorative ? "" : show === "sign" ? initial(label) : label;
  const draw = (drawing: LogoDrawing | undefined, visible?: string) => (
    <span
      data-slot="logo-drawing"
      className={cn(
        "min-w-0 max-w-full [&>:is(svg,img)]:block [&>:is(svg,img)]:h-(--glowyx-logo-height) [&>:is(svg,img)]:w-auto [&>:is(svg,img)]:max-w-full [&>img]:object-contain",
        inked
          ? inText
          : cn("forced-colors:[&>:is(svg,img)]:[forced-color-adjust:none]", plates[ground]),
        visible && cn(swap, visible),
      )}
    >
      {typeof drawing === "string" && drawing ? (
        <LogoFile src={drawing} words={words} />
      ) : (
        drawing || <LogoWords>{words}</LogoWords>
      )}
    </span>
  );

  return (
    <span
      ref={ref}
      data-slot="logo"
      data-show={show}
      data-ground={ground}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
      className={cn(
        "m-[calc(var(--glowyx-logo-height)/4)] inline-flex max-w-full shrink-0 align-middle",
        className,
      )}
      style={
        {
          "--glowyx-logo-height": `${(typeof size === "number" ? size : heights[size]) / 16}rem`,
          ...style,
        } as CSSProperties
      }
      {...props}
    >
      {both ? (
        <>
          {draw(main, onLight)}
          {draw(other, onDark)}
        </>
      ) : (
        draw((ground === "dark" && other) || main)
      )}
    </span>
  );
});

/** The first letter, whole also where one is made of two code units. */
const initial = (label: string) => [...label.trim()][0] ?? "";
