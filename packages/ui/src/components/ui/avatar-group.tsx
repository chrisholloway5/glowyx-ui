"use client";

import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type UIEvent,
  useContext,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  AvatarGroupContext,
  type AvatarGroupPerson,
  defaultMoreLabel,
  keysOf,
  moreClasses,
  moreText,
} from "../../lib/avatar-group-layout.js";
import { Avatar, AvatarFallback, type AvatarProps } from "./avatar.js";
import { AvatarName } from "./avatar-extras.js";
import {
  Popover,
  PopoverContent,
  type PopoverProps,
  PopoverTitle,
  PopoverTrigger,
} from "./popover.js";
import { PopoverBody, PopoverHeader } from "./popover-layout.js";

export interface AvatarGroupMoreOwnProps {
  /** How many it stands for. Default: those that the AvatarGroup around it doesn't show. */
  count?: number | undefined;
  /** Whom the list names. Default: the people of the AvatarGroup around it. Without any, there is no list to open. */
  people?: readonly AvatarGroupPerson[] | undefined;
  /** How many there are in all. The list ends with how many of them it doesn't name. Default: that of the AvatarGroup. */
  total?: number | undefined;
  /** What stands over the list. Default: the label of the AvatarGroup, or else "People". */
  listLabel?: string | undefined;
  /** What the number says to people who listen. Default: as on the AvatarGroup, "3 more people". */
  moreLabel?: ((count: number) => string) | undefined;
  /** Its size. Default: that of the AvatarGroup, or else "md". */
  size?: AvatarProps["size"] | undefined;
  /** Its shape, and that of the avatars in the list. Default: that of the AvatarGroup, or else "circle". */
  shape?: AvatarProps["shape"] | undefined;
  /** Whether the list is open, when you keep that yourself. */
  open?: boolean | undefined;
  /** Whether the list is open at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when the list opens or closes. The place to load those who are missing. */
  onOpenChange?: PopoverProps["onOpenChange"] | undefined;
  /** What stands on it. Default: the number, such as "+3". */
  children?: ReactNode | undefined;
}

export type AvatarGroupMoreProps = AvatarGroupMoreOwnProps &
  Omit<PartProps<"button">, keyof AvatarGroupMoreOwnProps>;

/** Each row begins to load its picture as soon as it is there, so they come as one scrolls. */
const STEP = 50;
/** This far from the end, in px, the next ones are drawn. */
const AHEAD = 600;

/**
 * The number at the end of an AvatarGroup. A press on it opens a list with the names of everybody:
 * `<AvatarGroup people={crew} max={5} more={<AvatarGroupMore />} />`.
 */
export const AvatarGroupMore = forwardRef<HTMLElement, AvatarGroupMoreProps>(
  function AvatarGroupMore(
    {
      count: ownCount,
      people: ownPeople,
      total: ownTotal,
      listLabel,
      moreLabel,
      size,
      shape: ownShape,
      open,
      defaultOpen,
      onOpenChange,
      children,
      ...props
    },
    ref: ForwardedRef<HTMLElement>,
  ) {
    const group = useContext(AvatarGroupContext);
    const people = ownPeople ?? group?.people ?? [];
    const total = Math.max(people.length, ownTotal ?? group?.total ?? 0);
    const count = ownCount ?? group?.count ?? total;
    const shape = ownShape ?? group?.shape;
    const wordsFor = moreLabel ?? group?.moreLabel ?? defaultMoreLabel;
    const [drawn, setDrawn] = useState(STEP);

    const classes = moreClasses(count > 99 || children !== undefined);
    const text = children ?? moreText(count);
    const number = (
      <Avatar size={size} shape={shape} aria-hidden="true" className={classes.avatar}>
        <AvatarFallback className={classes.fallback}>
          {text && <span dir="ltr">{text}</span>}
        </AvatarFallback>
      </Avatar>
    );
    const opens = people.length > 0;
    const part = usePart(
      opens ? "button" : "span",
      "avatar-group-more",
      opens
        ? "relative flex shrink-0 cursor-(--glowyx-cursor-action,pointer) rounded-(--glowyx-avatar-radius,calc(infinity*1px)) focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background [&_[data-slot=avatar-fallback]]:transition-colors [&_[data-slot=avatar-fallback]]:duration-150 motion-reduce:[&_[data-slot=avatar-fallback]]:transition-none [&:is(:hover,[data-popup-open])_[data-slot=avatar-fallback]]:bg-accent [&:is(:hover,[data-popup-open])_[data-slot=avatar-fallback]]:text-accent-foreground"
        : "relative flex shrink-0",
      {
        ...props,
        children: opens ? (
          number
        ) : (
          <>
            {number}
            <span data-slot="avatar-group-name" className="sr-only">
              {wordsFor(count)}
            </span>
          </>
        ),
      } as PartProps<"button">,
      ref,
      opens ? { type: "button", "aria-label": wordsFor(count) } : undefined,
    );
    if (!opens) return part;

    const shown = people.slice(0, drawn);
    const keys = keysOf(shown);
    const drawNext = (event: UIEvent<HTMLElement>) => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
      if (drawn < people.length && scrollHeight - scrollTop - clientHeight < AHEAD) {
        setDrawn(drawn + STEP);
      }
    };
    return (
      <Popover open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        <PopoverTrigger data-slot="avatar-group-more" render={part} />
        <PopoverContent size="sm" data-slot="avatar-group-popover-content">
          <PopoverHeader className="flex-row items-baseline justify-between gap-3">
            <PopoverTitle className="min-w-0 wrap-break-word">
              {listLabel ?? group?.label ?? "People"}
            </PopoverTitle>
            <span
              data-slot="avatar-group-total"
              className="shrink-0 text-muted-foreground text-xs tabular-nums"
            >
              {total}
            </span>
          </PopoverHeader>
          {/* Eight and a half rows: the half one says that there are more. */}
          <PopoverBody
            className="max-h-(--glowyx-avatar-group-list-height,--spacing(85))"
            onScroll={drawNext}
          >
            <ul data-slot="avatar-group-list" className="m-0 flex list-none flex-col gap-2 p-0">
              {shown.map(({ name, src, href, detail }, at) => (
                <li key={keys[at]} data-slot="avatar-group-list-item" className="flex min-w-0">
                  <AvatarName
                    size="sm"
                    shape={shape}
                    name={name}
                    src={src}
                    href={href}
                    detail={detail}
                    className="w-full"
                  />
                </li>
              ))}
              {drawn >= people.length && total > people.length && (
                <li data-slot="avatar-group-rest" className="text-muted-foreground text-xs">
                  {wordsFor(total - people.length)}
                </li>
              )}
            </ul>
          </PopoverBody>
        </PopoverContent>
      </Popover>
    );
  },
);
