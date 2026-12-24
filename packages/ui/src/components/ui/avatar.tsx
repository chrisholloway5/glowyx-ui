"use client";

import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { mergeClassName } from "../../lib/merge-class-name.js";

export interface AvatarProps extends BaseAvatar.Root.Props {
  /** The avatar's size: 32, 40 or 48px. Default "md". */
  size?: "sm" | "md" | "lg" | undefined;
}

const sizeClasses: Record<NonNullable<AvatarProps["size"]>, string> = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
};

/**
 * A person's picture, or their initials when there is no picture. Put an `AvatarImage` and an
 * `AvatarFallback` inside it. The fallback shows until the picture loads, and if it fails.
 */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { size = "md", className, ...props },
  ref,
) {
  return (
    <BaseAvatar.Root
      ref={ref}
      data-slot="avatar"
      data-size={size}
      className={mergeClassName(
        [
          "relative flex shrink-0 select-none overflow-hidden rounded-full forced-colors:border",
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

/** Shown until the picture loads, when it fails, and when there is none. Put the initials in it. */
export const AvatarFallback = forwardRef<HTMLSpanElement, AvatarFallbackProps>(
  function AvatarFallback({ className, ...props }, ref) {
    return (
      <BaseAvatar.Fallback
        ref={ref}
        data-slot="avatar-fallback"
        className={mergeClassName(
          [
            "flex size-full items-center justify-center rounded-full bg-muted font-medium text-muted-foreground",
          ],
          className,
        )}
        {...props}
      />
    );
  },
);

export type AvatarGroupProps = PartProps<"div">;

/**
 * Overlaps its children, each ringed in the page's background. A child can be an avatar, a trigger
 * that renders one, or a link or button around one. On a card, pass `[&>*]:ring-card` so the gaps
 * match it. Words such as "+5 others" go after the group.
 */
export const AvatarGroup = forwardRef<HTMLElement, AvatarGroupProps>(function AvatarGroup(
  props,
  ref: ForwardedRef<HTMLElement>,
) {
  return usePart(
    "div",
    "avatar-group",
    cn(
      "flex items-center [--glowyx-avatar-overlap:--spacing(2)] has-data-[size=sm]:[--glowyx-avatar-overlap:--spacing(1.5)]",
      // The children by place, not by data-slot: a trigger that renders an Avatar gives it its own.
      // `:not(br)` matches them all and weighs as much as one element: more than styles.css's reset
      // of a button, less than any class of the child's own.
      "[:where(&>*):not(br)]:rounded-full [:where(&>*):not(br)]:no-underline",
      // An avatar is `relative`, so what is around one must be too, or the one before hides its ring.
      "[:where(&>*):not(br)]:relative [:where(&>*):not(br)]:ring-2 [:where(&>*):not(br)]:ring-background",
      "[:where(&>*):not(br):focus-visible]:z-1",
      // An open popover or menu puts hidden, fixed elements beside its trigger. They don't count.
      "[:where(&>:not([style*=fixed])~:not([style*=fixed])):not(br)]:-ms-(--glowyx-avatar-overlap)",
      // The next avatar and its ring cover the end of this one: the initials keep to the rest.
      "[:where(&>:has(~[data-size],~*_[data-size])_[data-slot=avatar-fallback]):not(br)]:pe-[calc(var(--glowyx-avatar-overlap)+2px)]",
    ),
    props,
    ref,
  );
});
