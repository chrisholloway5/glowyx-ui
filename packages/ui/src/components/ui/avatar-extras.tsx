import { cn } from "cn";
import { type ForwardedRef, forwardRef, isValidElement, type ReactNode } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { Avatar, AvatarFallback, AvatarImage, type AvatarProps } from "./avatar.js";

export { initialsOf };

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

/** In development, asks once for the words of a mark that has none. */
function warnWithoutLabel(): void {
  try {
    if (warned || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned = true;
  console.warn(
    'Glowyx UI: an avatar\'s mark has no label, so a screen reader doesn\'t know of it. Say what it means, such as "Online", or pass label="" (markLabel="" on AvatarName) when the page says it elsewhere.',
  );
}

/** Whether React draws anything for it. */
const isDrawn = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

/** Whether there is something to draw. A count of 0 isn't: nobody needs a mark for nothing new. */
const isMark = (mark: ReactNode) => (typeof mark === "number" ? mark > 0 : isDrawn(mark));

type MarkLabel = string | ((count: number) => string);

/** What a screen reader hears of a mark, after the avatar's name. */
function markWords(mark: ReactNode, label: MarkLabel | undefined): string {
  if (!isMark(mark)) return "";
  if (typeof label === "string") return label;
  const count = Number(mark);
  // A dot has no number to give to the function: "NaN unread" is no label.
  if (label && !Number.isNaN(count)) return label(count);
  warnWithoutLabel();
  // Without words, at least the count itself, and not the "99+" that is drawn.
  return typeof mark === "number" ? String(mark) : "";
}

const hiddenWords = (words: string) =>
  words !== "" && (
    <span data-slot="avatar-mark-label" className="sr-only">
      {`, ${words}`}
    </span>
  );

/**
 * Where the mark stands and what is cut out of the avatar for it. --…-across is the avatar's size,
 * --…-size the mark's height, --…-end how far its middle is from the avatar's end and --…-edge from
 * its top or bottom. Both are --…-inset, which puts the middle on the rim at 45 degrees: (1 - √½) / 2
 * of the size for a circle, and half of that for a square whose corners are a quarter of it.
 */
const geometry = cn(
  // The avatar's size as a length: a gradient takes no radius in percent.
  "[--glowyx-avatar-mark-across:2.5rem] has-[>[data-slot=avatar-mark-content]_[data-size=xs]]:[--glowyx-avatar-mark-across:1.5rem] has-[>[data-slot=avatar-mark-content]_[data-size=sm]]:[--glowyx-avatar-mark-across:2rem] has-[>[data-slot=avatar-mark-content]_[data-size=lg]]:[--glowyx-avatar-mark-across:3rem] has-[>[data-slot=avatar-mark-content]_[data-size=xl]]:[--glowyx-avatar-mark-across:4rem] has-[>[data-slot=avatar-mark-content]_[data-size='2xl']]:[--glowyx-avatar-mark-across:6rem]",
  "[--glowyx-avatar-mark-inset:14.645%] has-[>[data-slot=avatar-mark-content]_[data-shape=square]]:[--glowyx-avatar-mark-inset:7.322%]",
  // The hole is larger than the mark by the gap.
  "[--glowyx-avatar-mark-hole:calc(var(--glowyx-avatar-mark-size)/2+max(2px,var(--glowyx-avatar-mark-size)/8))]",
  // A gradient knows no start and end.
  "[--glowyx-avatar-mark-x:calc(100%-var(--glowyx-avatar-mark-end))] rtl:[--glowyx-avatar-mark-x:var(--glowyx-avatar-mark-end)]",
);

/**
 * A picture or an icon takes a good third of the avatar, a plain dot a quarter: whole pixels at every
 * size, or a browser draws the circle a pixel wider than high.
 */
const pictureSize = "[--glowyx-avatar-mark-size:calc(var(--glowyx-avatar-mark-across)*0.375)]";

/**
 * A dot, unless a picture, an icon or an element with others in it stands there. Asked this way round,
 * because with `:empty` in a `:has()` Chrome looks at the whole page again whenever a text on it changes.
 */
const dotSize =
  "[--glowyx-avatar-mark-size:clamp(0.5rem,var(--glowyx-avatar-mark-across)*0.25,1.25rem)] has-[>[data-slot=avatar-mark-badge]>:is(img,svg,[data-slot=avatar]),>[data-slot=avatar-mark-badge]>*>*]:[--glowyx-avatar-mark-size:calc(var(--glowyx-avatar-mark-across)*0.375)]";

/** Text has to be read at every size, so it shrinks and grows less than the avatar does. */
const textSize =
  "[--glowyx-avatar-mark-size:max(1rem,0.75rem+var(--glowyx-avatar-mark-across)*0.125)]";

/**
 * A mark wider than high begins further in, or it would run into what stands beside the avatar, and
 * its middle is on the edge, or it would cover the initials.
 */
const middles = {
  round:
    "[--glowyx-avatar-mark-edge:var(--glowyx-avatar-mark-inset)] [--glowyx-avatar-mark-end:var(--glowyx-avatar-mark-inset)]",
  long: "[--glowyx-avatar-mark-edge:0%] [--glowyx-avatar-mark-end:calc(var(--glowyx-avatar-mark-inset)+0.625rem)]",
} as const;

/**
 * The hole. What lies behind the avatar shows in it, so the gap is right on a card, in a striped row
 * and on a photo. While something inside has the focus there is none, or it would cut the focus ring.
 */
const holes = {
  // A mask cuts off what stands outside its box, such as a ring the avatar has of its own. So the box
  // is 6px larger all round, which moves nothing and takes no clicks. `mask-clip: no-clip` isn't
  // enough: Safari always clips all the same, Chrome at times.
  room: "-m-1.5 p-1.5 pointer-events-none [:where(&>*)]:pointer-events-auto [mask-origin:border-box,content-box,content-box] [mask-repeat:no-repeat]",
  // The whole, and a circle taken from it.
  round:
    "[mask-image:linear-gradient(#000,#000),radial-gradient(circle_at_var(--glowyx-avatar-mark-x)_var(--glowyx-avatar-mark-y),#000_calc(var(--glowyx-avatar-mark-hole)-0.5px),#0000_var(--glowyx-avatar-mark-hole))] [mask-composite:exclude,add]",
  // For a mark that is wider than high, also a band from the circle's middle to the avatar's end.
  long: cn(
    "[mask-image:linear-gradient(#000,#000),radial-gradient(circle_at_var(--glowyx-avatar-mark-x)_var(--glowyx-avatar-mark-y),#000_calc(var(--glowyx-avatar-mark-hole)-0.5px),#0000_var(--glowyx-avatar-mark-hole)),linear-gradient(#0000_calc(var(--glowyx-avatar-mark-y)-var(--glowyx-avatar-mark-hole)),#000_0,#000_calc(var(--glowyx-avatar-mark-y)+var(--glowyx-avatar-mark-hole)),#0000_0)]",
    "[mask-size:100%_100%,100%_100%,var(--glowyx-avatar-mark-end)_100%] [mask-position:0_0,0_0,100%_0] rtl:[mask-position:0_0] [mask-composite:exclude,add,add]",
  ),
} as const;

const positionClasses = {
  "bottom-end": {
    box: "[--glowyx-avatar-mark-y:calc(100%-var(--glowyx-avatar-mark-edge))]",
    badge: "bottom-[calc(var(--glowyx-avatar-mark-edge)-var(--glowyx-avatar-mark-size)/2)]",
  },
  "top-end": {
    box: "[--glowyx-avatar-mark-y:var(--glowyx-avatar-mark-edge)]",
    badge: "top-[calc(var(--glowyx-avatar-mark-edge)-var(--glowyx-avatar-mark-size)/2)]",
  },
} as const;

export interface AvatarMarkOwnProps {
  /**
   * What stands in the corner. An element without content, such as `<span className="bg-success" />`,
   * is a dot; a picture or an icon is larger. A number is a count: above 99 it shows "99+", and 0
   * shows nothing. Leave it out, or pass null or false, while there is no mark.
   */
  mark?: ReactNode | undefined;
  /**
   * What the mark means, read after the avatar's name: "Online". For a count, a function that gets
   * the true number and returns the words, "120 unread". "" when the page says it elsewhere.
   */
  label?: string | ((count: number) => string) | undefined;
  /** The corner. The end is right, or left where people read from right to left. Default "bottom-end". */
  position?: "bottom-end" | "top-end" | undefined;
}

export type AvatarMarkProps = AvatarMarkOwnProps & PartProps<"span">;

/**
 * A mark in the corner of the `Avatar` inside it: a dot for a status, a small picture or a count. It
 * isn't for pressing. In a link or a button, put the whole of it inside.
 */
export const AvatarMark = forwardRef<HTMLSpanElement, AvatarMarkProps>(function AvatarMark(
  { mark, label, position = "bottom-end", children, ...props },
  ref,
) {
  const shown = isMark(mark);
  const element = typeof mark === "object";
  // No selector but `:empty` tells an element with a text in it from one without.
  const filled = isValidElement<{ children?: ReactNode }>(mark) && isDrawn(mark.props.children);
  const text = typeof mark === "number" && mark > 99 ? "99+" : mark;
  const form = !element && String(text).length > 1 ? "long" : "round";
  const { box, badge } = positionClasses[position];
  return usePart(
    "span",
    "avatar-mark",
    cn(
      // As large as the avatar in every parent, a stretching one too: the corners are its own.
      "relative flex size-fit shrink-0 rounded-full has-[>[data-slot=avatar-mark-content]_[data-shape=square]]:rounded-[25%]",
      "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
      shown && [
        geometry,
        element ? (filled ? pictureSize : dotSize) : textSize,
        middles[form],
        box,
      ],
    ),
    {
      ...props,
      children: (
        <>
          <span
            data-slot="avatar-mark-content"
            className={cn(
              "flex",
              shown && [holes.room, holes[form], "has-focus-visible:[mask-image:none]"],
            )}
          >
            {children}
          </span>
          {hiddenWords(markWords(mark, label))}
          {shown && (
            <span
              data-slot="avatar-mark-badge"
              aria-hidden="true"
              className={cn(
                "absolute start-[calc(100%-var(--glowyx-avatar-mark-end)-var(--glowyx-avatar-mark-size)/2)] flex h-(--glowyx-avatar-mark-size) select-none items-center justify-center rounded-full [print-color-adjust:exact] forced-colors:border",
                badge,
                // In a group the next avatar covers this corner, so the mark comes to the front, with
                // the ring that the group's avatars have.
                "in-data-[slot=avatar-group]:z-1 in-data-[slot=avatar-group]:ring-2 in-data-[slot=avatar-group]:ring-background",
                element
                  ? // A dot's colour is all it has to say, so it stays in forced colours.
                    "w-(--glowyx-avatar-mark-size) *:size-full *:rounded-full *:object-cover forced-colors:[&>:empty]:forced-color-adjust-none"
                  : "w-max min-w-(--glowyx-avatar-mark-size) whitespace-nowrap bg-primary font-semibold text-[length:calc(var(--glowyx-avatar-mark-size)*0.625)] text-primary-foreground tabular-nums leading-none",
                form === "long" && "px-[calc(var(--glowyx-avatar-mark-size)*0.25)]",
              )}
            >
              {text}
            </span>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export interface AvatarNameOwnProps {
  /** The person's or the company's name. Its initials stand in for the picture. */
  name: string;
  /** A second line in small, quiet text: a job, an address, "Active 5 minutes ago". */
  detail?: ReactNode | undefined;
  /** The picture's address. */
  src?: string | undefined;
  /** The avatar's size, which the text follows. Default "md". */
  size?: AvatarProps["size"] | undefined;
  /** A circle for people, a square for companies, teams and apps. Default "circle". */
  shape?: AvatarProps["shape"] | undefined;
  /** A mark in the avatar's corner, as on `AvatarMark`. */
  mark?: ReactNode | undefined;
  /** What the mark means, read after the name, as `label` on `AvatarMark`. */
  markLabel?: string | ((count: number) => string) | undefined;
}

export type AvatarNameProps = AvatarNameOwnProps & Omit<PartProps<"a">, "children">;

const textClasses: Record<
  NonNullable<AvatarProps["size"]>,
  { gap: string; name: string; detail: string }
> = {
  xs: { gap: "gap-2", name: "text-sm leading-5", detail: "text-xs leading-4" },
  sm: { gap: "gap-2", name: "text-sm leading-5", detail: "text-xs leading-4" },
  md: { gap: "gap-3", name: "text-sm leading-5", detail: "text-xs leading-4" },
  lg: { gap: "gap-3", name: "text-base leading-6", detail: "text-sm leading-5" },
  xl: { gap: "gap-4", name: "text-lg leading-7", detail: "text-sm leading-5" },
  "2xl": { gap: "gap-5", name: "text-2xl leading-8", detail: "text-base leading-6" },
};

/**
 * An avatar with the name beside it and room for a second line. With `href` all of it is one link.
 * What is too long for the room is cut off to the eye, and read whole by a screen reader.
 */
export const AvatarName = forwardRef<HTMLElement, AvatarNameProps>(function AvatarName(
  { name, detail, src, size = "md", shape, mark, markLabel: label, ...props },
  ref,
) {
  const link = props.href !== undefined;
  const text = textClasses[size];
  // The direction of each line comes from its own words, so that an Arabic name in an English page is
  // cut off at its end, and "+47 22 00 00 00" isn't turned round in an Arabic one.
  const line = "block max-w-full truncate";
  return usePart(
    link ? "a" : "span",
    "avatar-name",
    cn(
      "relative flex w-fit min-w-0 max-w-full items-center rounded-md text-start focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
      text.gap,
      link &&
        "text-inherit no-underline hover:[&_[data-slot=avatar-name-text]]:underline hover:[&_[data-slot=avatar-name-text]]:underline-offset-2",
    ),
    {
      ...props,
      children: (
        <>
          <AvatarMark mark={mark} label="" aria-hidden="true">
            <Avatar size={size} shape={shape}>
              <AvatarImage src={src} alt="" />
              <AvatarFallback>{initialsOf(name)}</AvatarFallback>
            </Avatar>
          </AvatarMark>
          <span data-slot="avatar-name-lines" className="flex min-w-0 flex-col items-start">
            {name !== "" && (
              <span
                data-slot="avatar-name-text"
                dir="auto"
                className={cn(line, "font-medium", text.name)}
              >
                {name}
              </span>
            )}
            {hiddenWords(markWords(mark, label))}
            {detail != null && detail !== false && detail !== "" && (
              <span
                data-slot="avatar-name-detail"
                dir="auto"
                className={cn(line, "text-muted-foreground", text.detail)}
              >
                {detail}
              </span>
            )}
          </span>
        </>
      ),
    } as PartProps<"a">,
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
});
