"use client";

import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import { cn } from "cn";
import { UserRoundIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type ReactNode,
  useContext,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  AvatarGroupContext,
  type AvatarGroupPerson,
  type AvatarGroupRest,
  avatarGroupClasses,
  defaultMoreLabel,
  keysOf,
  moreClasses,
  moreText,
  shareOut,
} from "../../lib/avatar-group-layout.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { linkTo } from "../../lib/script-address.js";

export type { AvatarGroupPerson, AvatarGroupRest };

export interface AvatarProps extends BaseAvatar.Root.Props {
  /** The avatar's size: 24, 32, 40, 48, 64 or 96px. Default that of the AvatarGroup around it, or else "md". */
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | undefined;
  /**
   * A circle for people, a square with round corners for companies, teams and apps. Default that of the
   * AvatarGroup around it, or else "circle".
   */
  shape?: "circle" | "square" | undefined;
}

const sizeClasses: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "size-6 text-[0.625rem]",
  sm: "size-(--glowyx-avatar-size-sm,--spacing(8)) text-xs",
  md: "size-(--glowyx-avatar-size-md,--spacing(10)) text-sm",
  lg: "size-(--glowyx-avatar-size-lg,--spacing(12)) text-base",
  xl: "size-16 text-xl",
  "2xl": "size-24 text-3xl",
};

/** The corners of a square are a quarter of its size, so that it looks the same at every one. */
const shapeClasses: Record<NonNullable<AvatarProps["shape"]>, string> = {
  circle: "rounded-(--glowyx-avatar-radius,calc(infinity*1px))",
  square: "rounded-[25%]",
};

/**
 * A person's picture, or their initials when there is no picture. Put an `AvatarImage` and an
 * `AvatarFallback` inside it. The fallback shows until the picture loads, and if it fails.
 */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { size: ownSize, shape: ownShape, className, ...props },
  ref,
) {
  const group = useContext(AvatarGroupContext);
  const size = ownSize ?? group?.size ?? "md";
  const shape = ownShape ?? group?.shape ?? "circle";
  return (
    <BaseAvatar.Root
      ref={ref}
      data-slot="avatar"
      data-size={size}
      data-shape={shape}
      className={mergeClassName(
        [
          "relative flex shrink-0 select-none overflow-hidden forced-colors:border",
          shapeClasses[shape],
          sizeClasses[size],
        ],
        className,
      )}
      {...props}
    />
  );
});

export interface AvatarImageProps extends BaseAvatar.Image.Props {
  /** The person's name, or "" when the name is written next to the avatar. */
  alt: string;
}

/** The picture. It is drawn only once it has loaded. */
export const AvatarImage = forwardRef<HTMLImageElement, AvatarImageProps>(function AvatarImage(
  { className, ...props },
  ref,
) {
  return (
    <BaseAvatar.Image
      ref={ref}
      data-slot="avatar-image"
      className={mergeClassName(["aspect-square size-full object-cover"], className)}
      {...props}
    />
  );
});

export type AvatarFallbackProps = BaseAvatar.Fallback.Props;

const person = <UserRoundIcon data-slot="avatar-person" aria-hidden="true" className="size-3/5" />;

/**
 * Shown until the picture loads, when it fails, and when there is none. Put the initials in it. An
 * empty text, which `initialsOf` gives for an empty name, draws a person.
 */
export const AvatarFallback = forwardRef<HTMLSpanElement, AvatarFallbackProps>(
  function AvatarFallback({ className, ...props }, ref) {
    return (
      <BaseAvatar.Fallback
        ref={ref}
        data-slot="avatar-fallback"
        className={mergeClassName(
          [
            "flex size-full items-center justify-center rounded-(--glowyx-avatar-radius,calc(infinity*1px)) bg-muted font-medium text-muted-foreground [[data-shape=square]>&]:rounded-none",
          ],
          className,
        )}
        {...props}
        {...(props.children === "" && { children: person })}
      />
    );
  },
);

export interface AvatarGroupOwnProps {
  /** Names the group, such as "Crew". For people who listen it is then a list with that name. */
  label?: string | undefined;
  /**
   * The people, in place of children. Each is read by name, and is a link when it has an `href`. For more than
   * a name, a picture and a link, pass avatars of your own as children.
   */
  people?: readonly AvatarGroupPerson[] | undefined;
  /** The most avatars it shows before a number stands for the rest. Default: all of them. */
  max?: number | undefined;
  /** How many there are, when not all of them are loaded. Default: as many as it was given. */
  total?: number | undefined;
  /** The size of every avatar in it that has none of its own. Default "md". */
  size?: AvatarProps["size"] | undefined;
  /** The shape of every avatar in it that has none of its own: "square" for companies and teams. Default "circle". */
  shape?: AvatarProps["shape"] | undefined;
  /** How far each lies over the other: about a fifth, twice that, or not at all. Default "small". */
  overlap?: "none" | "small" | "large" | undefined;
  /** Which of two lies over the other. Default "last-on-top". */
  order?: "last-on-top" | "first-on-top" | undefined;
  /**
   * What stands for those that aren't shown, or a function that draws it. `<AvatarGroupMore />` is their number,
   * and a press on it lists everybody. Default: the number alone.
   */
  more?: ReactNode | ((rest: AvatarGroupRest) => ReactNode) | undefined;
  /** What the number says to people who listen. Default "3 more people". */
  moreLabel?: ((count: number) => string) | undefined;
  /** Shown in its place while there is nobody. Default: nothing. */
  emptyLabel?: ReactNode | undefined;
}

export type AvatarGroupProps = AvatarGroupOwnProps & PartProps<"div">;

const ringClasses = cn(
  // The children by place, not by data-slot: a trigger that renders an Avatar gives it its own.
  // `:not(br)` matches them all and weighs as much as one element: more than styles.css's reset
  // of a button, less than any class of the child's own.
  "[:where(&)>:not(br)]:rounded-(--glowyx-avatar-radius,calc(infinity*1px)) [:where(&)>:not(br)]:no-underline",
  // An avatar is `relative`, so what is around one must be too, or the one before hides its ring.
  "[:where(&)>:not(br)]:relative [:where(&)>:not(br)]:ring-(length:--glowyx-avatar-ring,2px) [:where(&)>:not(br)]:ring-background",
  "[:where(&)>:not(br):focus-visible]:z-1",
  // An open popover or menu puts hidden, fixed elements beside its trigger. They don't count.
  "[:where(&)>:where(:nth-child(n+2_of_:not([style*=fixed]))):not(br)]:-ms-(--glowyx-avatar-cover)",
  // The next avatar and its ring cover the end of this one: the initials keep to the rest.
  "[:where(&>*):where(:has(~[data-size],~*_[data-size]))_:where([data-slot=avatar-fallback]):not(br)]:pe-[calc(var(--glowyx-avatar-cover)+var(--glowyx-avatar-ring,2px))]",
);

const hiddenName = (words: string) => (
  <span data-slot="avatar-group-name" className="sr-only">
    {words}
  </span>
);

const drawNumber = (count: number, words: string) => {
  const classes = moreClasses(count > 99);
  const text = moreText(count);
  return (
    <>
      <Avatar aria-hidden="true" className={classes.avatar}>
        <AvatarFallback className={classes.fallback}>
          {text && <span dir="ltr">{text}</span>}
        </AvatarFallback>
      </Avatar>
      {hiddenName(words)}
    </>
  );
};

const drawPerson = ({ name, src, href }: AvatarGroupPerson) => {
  const inside = (
    <>
      <Avatar aria-hidden="true">
        <AvatarImage src={src} alt="" />
        <AvatarFallback>{initialsOf(name)}</AvatarFallback>
      </Avatar>
      {hiddenName(name)}
    </>
  );
  if (href === undefined) return inside;
  return (
    <a
      {...linkTo(href)}
      data-slot="avatar-group-link"
      className="relative focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background"
    >
      {inside}
    </a>
  );
};

/**
 * Overlaps its children, each ringed in the page's background. A child can be an avatar, a trigger
 * that renders one, or a link or button around one. On a card, pass `[&>*]:ring-card` so the gaps
 * match it.
 *
 * With any prop of its own, the gaps are cut out and match every ground. It then takes `people` too, shows
 * as many as `max` says, and a number for the rest: never "+1", as the one left over fits in that place.
 */
export const AvatarGroup = forwardRef<HTMLElement, AvatarGroupProps>(function AvatarGroup(
  {
    label,
    people,
    max,
    total,
    size,
    shape,
    overlap,
    order,
    more,
    moreLabel = defaultMoreLabel,
    emptyLabel,
    children,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  // As it was before it had any props.
  const isSimple = [label, people, max, total, size, shape, overlap, order, more, emptyLabel].every(
    (prop) => prop === undefined,
  );
  const isList = label !== undefined || people !== undefined;
  const lastOnTop = order !== "first-on-top";
  const kids = isSimple || people ? [] : Children.toArray(children);
  const { shown, rest, all } = shareOut(people?.length ?? kids.length, max, total);
  const left = { count: rest, total: all, people: people ?? [] };

  const seen = kids.slice(0, shown);
  const faces = people?.slice(0, shown);
  const keys = faces
    ? keysOf(faces)
    : seen.map((child, at) => (isValidElement(child) && child.key) || at);
  const entries: ReactNode[] = faces?.map(drawPerson) ?? seen;
  if (rest > 0) {
    const number =
      more === undefined
        ? drawNumber(rest, moreLabel(rest))
        : typeof more === "function"
          ? more(left)
          : more;
    if (number != null && typeof number !== "boolean") {
      keys.push("more");
      entries.push(number);
    }
  }
  const last = entries.length - 1;
  const { root, cut, lap, item, belowNext, belowPrevious, yieldToNext, yieldToPrevious } =
    avatarGroupClasses;

  const group = usePart(
    "div",
    "avatar-group",
    cn(
      "flex items-center [--glowyx-avatar-cover:var(--glowyx-avatar-overlap,--spacing(2))] has-data-[size=2xl]:[--glowyx-avatar-cover:var(--glowyx-avatar-overlap,--spacing(5))] has-data-[size=sm]:[--glowyx-avatar-cover:var(--glowyx-avatar-overlap,--spacing(1.5))] has-data-[size=xl]:[--glowyx-avatar-cover:var(--glowyx-avatar-overlap,--spacing(3))] has-data-[size=xs]:[--glowyx-avatar-cover:var(--glowyx-avatar-overlap,--spacing(1))]",
      isSimple ? ringClasses : [root, avatarGroupClasses.overlap[overlap ?? "small"]],
      last < 0 && !isSimple && "text-muted-foreground text-sm",
    ),
    {
      ...props,
      children: isSimple ? (
        children
      ) : last < 0 ? (
        emptyLabel
      ) : (
        <AvatarGroupContext.Provider value={{ ...left, size, shape, label, moreLabel }}>
          {entries.map((entry, at) => (
            <div
              key={keys[at]}
              data-slot="avatar-group-item"
              role={isList ? "listitem" : undefined}
              // For the pointer: which of two lies on top can't be seen, as each is cut where the other is.
              style={
                lastOnTop ? undefined : ({ "--glowyx-avatar-level": last - at } as CSSProperties)
              }
              className={cn(
                item,
                !lastOnTop && "z-(--glowyx-avatar-level)",
                overlap !== "none" && [
                  cut,
                  at > 0 && [lap, lastOnTop ? yieldToPrevious : belowPrevious],
                  at < last && (lastOnTop ? belowNext : yieldToNext),
                ],
              )}
            >
              {entry}
            </div>
          ))}
        </AvatarGroupContext.Provider>
      ),
    },
    ref,
    isList && last >= 0 ? { role: "list", "aria-label": label } : undefined,
  );
  if (!isSimple && last < 0 && (emptyLabel === undefined || emptyLabel === null)) return null;
  return group;
});
