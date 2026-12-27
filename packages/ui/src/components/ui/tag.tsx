"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsCut } from "../../hooks/use-is-cut.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type Hue, hueClasses } from "../../lib/text-hue.js";
import { type Tone, toneSurfaces } from "../../lib/tone-styles.js";

type Variant = "soft" | "outline" | "solid";
type Size = "sm" | "md" | "lg";

export interface TagOwnProps {
  /** Tinted, with a line round it, or filled. Default `"soft"`, or that of the TagGroup. */
  variant?: Variant | undefined;
  /**
   * What it means, or one of eight hues that mean nothing and only help the eye: `hueFor(word)` gives
   * a word always the same one. Default `"default"`, a grey.
   */
  tone?: Tone | Hue | undefined;
  /** 20, 24 or 28px high. Default `"md"`, or that of the TagGroup. */
  size?: Size | undefined;
  /** Stands before the words. It is hidden from screen readers. */
  icon?: ReactNode | undefined;
  /** Where the tag leads to. For a router's link pass `render`. */
  href?: string | undefined;
  /**
   * Adds a cross, and is called when somebody presses it, or Delete or Backspace. Taking the tag away
   * is up to you.
   */
  onRemove?: (() => void) | undefined;
  /** The cross's name. Default: "Remove" and the tag's text. */
  removeLabel?: string | undefined;
  /** It can't be followed or removed now. Default `false`. */
  disabled?: boolean | undefined;
}

/** `render` replaces the tag's element. In a tag with a cross it replaces that of the words. */
export type TagProps = TagOwnProps & PartProps<"a">;

export interface TagGroupLabels {
  /** The name of each cross. Default: "Remove Design". */
  remove: (name: string) => string;
  /** Said to screen readers when a tag has gone. Default: "Design removed". */
  removed: (name: string) => string;
  /** The name of the button that shows the rest. Default: "+4 more". */
  more: (count: number) => string;
}

const englishLabels: TagGroupLabels = {
  remove: (name) => (name ? `Remove ${name}` : "Remove"),
  removed: (name) => (name ? `${name} removed` : "Removed"),
  more: (count) => `+${count} more`,
};

interface GroupContext {
  variant: Variant | undefined;
  size: Size | undefined;
  labels: TagGroupLabels;
  /** Told before a tag of the group is asked to go. */
  onLeave: (tag: Element, name: string) => void;
}

const TagGroupContext = createContext<GroupContext | null>(null);

const sizeClasses: Record<Size, string> = {
  sm: "gap-1 px-2 text-xs/4 [&_svg:not([class*='size-'])]:size-3",
  md: "gap-1 px-2.5 text-[0.8125rem]/5 [&_svg:not([class*='size-'])]:size-3.5",
  lg: "gap-1.5 px-3 text-sm/6 [&_svg:not([class*='size-'])]:size-4",
};

const boxClasses =
  "relative inline-flex min-w-0 max-w-full items-center rounded-(--glowyx-tag-radius,--theme(--radius-sm)) py-px align-middle font-medium";

/** Goes round the whole of a link or a button. An outline: forced colours draw it too. */
const focusClasses =
  "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-1";

const linkClasses: Record<Variant, string> = {
  // A veil of the text's colour over the fill, which every tone can take.
  soft: "[&:is(a,button)]:hover:inset-shadow-[0_0_0_2rem_color-mix(in_oklab,currentColor_8%,transparent)]",
  outline:
    "[&:is(a,button)]:hover:inset-shadow-[0_0_0_2rem_color-mix(in_oklab,currentColor_6%,transparent)]",
  solid: "[&:is(a,button)]:hover:underline",
};

function lookOf(variant: Variant, tone: Tone | Hue): string {
  if (Object.hasOwn(hueClasses, tone)) return hueClasses[tone as Hue][variant];
  return toneSurfaces[variant][Object.hasOwn(toneSurfaces.soft, tone) ? (tone as Tone) : "default"];
}

/** The words in some children, for a name. What a component draws can't be seen from here. */
function textOf(children: ReactNode): string {
  let text = "";
  Children.forEach(children, (child) => {
    if (typeof child === "string" || typeof child === "number") text += child;
    else if (isValidElement<{ children?: ReactNode }>(child)) text += textOf(child.props.children);
  });
  return text;
}

const isPlainKey = ({ altKey, ctrlKey, metaKey, shiftKey, nativeEvent }: KeyboardEvent) =>
  !(altKey || ctrlKey || metaKey || shiftKey || nativeEvent.isComposing);

export interface TagRemoveOwnProps {
  /** Its name, with what it removes: `"Remove Design"`. */
  label: string;
}

export type TagRemoveProps = TagRemoveOwnProps & Omit<PartProps<"button">, "aria-label">;

/**
 * The cross that a Tag with `onRemove` has. By itself it is for a box of your own: it draws 16px, takes
 * a press on 24 and has the colour of the text around it.
 */
export const TagRemove = forwardRef<HTMLButtonElement, TagRemoveProps>(function TagRemove(
  { label, children = <XIcon aria-hidden="true" />, ...props },
  ref,
) {
  return usePart(
    "button",
    "tag-remove",
    cn(
      "relative inline-flex size-4 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full text-inherit outline-ring",
      "after:absolute after:-inset-1 after:content-['']",
      // Faint until it is wanted. A finger can't point at it first, so there it is as strong as the text.
      "[&_svg]:pointer-events-none [&_svg]:size-3 [&_svg]:opacity-70 hover:[&_svg]:opacity-100 focus-visible:[&_svg]:opacity-100 pointer-coarse:[&_svg]:opacity-100",
      "hover:bg-current/12 focus-visible:outline-2",
      "disabled:pointer-events-none forced-colors:disabled:text-[GrayText]",
    ),
    { ...props, children },
    ref as ForwardedRef<HTMLElement>,
    { type: "button", "aria-label": label },
  );
});

/**
 * A small label for a topic or a person. It can be a link, and with `onRemove` it can be taken away. For
 * a state or a count that nobody touches use Status or Badge.
 */
export const Tag = forwardRef<HTMLElement, TagProps>(function Tag(
  {
    variant: ownVariant,
    tone = "default",
    size: ownSize,
    icon,
    href,
    onRemove,
    removeLabel,
    disabled = false,
    render,
    children,
    target,
    rel,
    ...props
  },
  ref,
) {
  const group = useContext(TagGroupContext);
  const root = useRef<HTMLElement>(null);
  const { ref: wordsRef, cut } = useIsCut({ axis: "inline" });
  const variant = ownVariant ?? group?.variant ?? "soft";
  const size = ownSize ?? group?.size ?? "md";
  const text = textOf(children);

  const isLink = href !== undefined || render !== undefined;
  const link = {
    ...(href !== undefined && !disabled && { href }),
    ...(target && !disabled && { target }),
    ...(rel && { rel }),
    // What can't be followed is still a link that is there, as a screen reader should say.
    ...(href !== undefined && disabled && { role: "link", "aria-disabled": true }),
  };

  const remove = () => {
    if (disabled || !onRemove) return;
    if (root.current) group?.onLeave(root.current, text);
    onRemove();
  };

  const words = usePart(
    onRemove && href !== undefined ? "a" : "span",
    "tag-label",
    cn(
      "min-w-0 truncate",
      onRemove &&
        isLink && [
          // Wide enough to press beside the cross, also with two letters in it.
          "min-w-6 rounded-sm text-center",
          focusClasses,
          !disabled && "[&:is(a,button)]:hover:underline",
        ],
    ),
    { children, render: onRemove && !disabled ? render : undefined } as PartProps<"a">,
    wordsRef,
    {
      title: cut && text ? text : undefined,
      suppressHydrationWarning: props.suppressHydrationWarning,
      ...(onRemove && link),
    },
  );

  return usePart(
    !onRemove && href !== undefined ? "a" : "span",
    "tag",
    cn(
      boxClasses,
      sizeClasses[size],
      lookOf(variant, tone),
      !onRemove &&
        isLink && [
          focusClasses,
          "transition-shadow duration-150 motion-reduce:transition-none",
          !disabled && linkClasses[variant],
        ],
      onRemove && "pe-1",
      disabled &&
        "cursor-(--glowyx-cursor-disabled,not-allowed) opacity-65 forced-colors:border-[GrayText] forced-colors:text-[GrayText] forced-colors:opacity-100",
    ),
    {
      ...props,
      // A router's link fails without an address, so a disabled one is ours.
      render: onRemove || disabled ? undefined : render,
      children: (
        <>
          {icon != null && icon !== false && (
            <span data-slot="tag-icon" aria-hidden="true" className="flex shrink-0">
              {icon}
            </span>
          )}
          {words}
          {onRemove && (
            <TagRemove
              label={removeLabel ?? (group?.labels ?? englishLabels).remove(text)}
              suppressHydrationWarning={props.suppressHydrationWarning}
              disabled={disabled}
              onClick={remove}
            />
          )}
        </>
      ),
    },
    useMergedRefs(root, ref),
    {
      "data-tone": tone,
      "data-variant": variant,
      "data-size": size,
      "data-disabled": disabled ? "" : undefined,
      ...(!onRemove && link),
      onKeyDown: onRemove
        ? (event: KeyboardEvent) => {
            if ((event.key !== "Delete" && event.key !== "Backspace") || !isPlainKey(event)) return;
            event.preventDefault();
            // Held down it would go on to the next tag, and take them all.
            if (!event.repeat) remove();
          }
        : undefined,
    },
  );
});

/** A tag of a TagGroup, as data. */
export interface TagGroupItem {
  /** Names it for `onRemove`. No other tag of the group has it. */
  value: string;
  label: string;
  href?: string | undefined;
  tone?: Tone | Hue | undefined;
  icon?: ReactNode | undefined;
  disabled?: boolean | undefined;
}

export interface TagGroupOwnProps {
  /** What the tags are, such as `"Topics"`. Read to screen readers. */
  label: string;
  /** The tags as data. Or put `Tag`s in it. */
  items?: readonly TagGroupItem[] | undefined;
  /** Gives each of the `items` a cross. Called with the `value` of the one that should go. */
  onRemove?: ((value: string) => void) | undefined;
  /** Shows so many at first, and a button that shows the rest. Default: all. */
  max?: number | undefined;
  /** Shown when there is no tag. Default `"None"`. */
  empty?: ReactNode | undefined;
  /** The look of the tags that don't say their own. Default `"soft"`. */
  variant?: Variant | undefined;
  /** The size of the tags that don't say their own. Default `"md"`. */
  size?: Size | undefined;
  /** The words for screen readers, for a page in another language. */
  labels?: Partial<TagGroupLabels> | undefined;
}

export type TagGroupProps = TagGroupOwnProps & PartProps<"div">;

interface Leaving {
  tag: Element;
  /** The crosses before its own, which tell where it stood. */
  before: readonly Element[];
  name: string;
  /** Whether nobody has moved the focus on since. */
  focus: boolean;
}

/** The tags that somebody can remove now, by their crosses. */
const crossesIn = (group: HTMLElement) => [
  ...group.querySelectorAll<HTMLElement>("[data-slot=tag-remove]:not(:disabled)"),
];

/** Whether the focus is nowhere, as after the element that had it has gone. */
function isFocusLost(element: HTMLElement): boolean {
  const { activeElement } = element.getRootNode() as Document | ShadowRoot;
  return !activeElement || activeElement === element.ownerDocument.body;
}

/**
 * A list of tags with a name. When one of them has been removed, the focus goes to the next, and a
 * screen reader hears of it.
 */
export const TagGroup = forwardRef<HTMLDivElement, TagGroupProps>(function TagGroup(
  {
    label,
    items,
    onRemove,
    max = Number.POSITIVE_INFINITY,
    empty = "None",
    variant,
    size,
    labels: ownLabels,
    children,
    ...props
  },
  ref,
) {
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const direction = useDirection();
  const { announce, region } = useAnnounce();
  const labels = { ...englishLabels, ...ownLabels };

  /** The tags that were asked to go. They may take a while, or stay. */
  const leaving = useRef<Leaving[]>([]);
  const [showsAll, setShowsAll] = useState(false);
  const firstNew = useRef<number | null>(null);

  // Without dependencies: the tag goes in whichever render the app takes it out.
  useIsomorphicLayoutEffect(() => {
    const group = root.current;
    if (!group) return;

    if (firstNew.current !== null) {
      const item = list.current?.children[firstNew.current] as HTMLElement | undefined;
      firstNew.current = null;
      const stop = item?.querySelector<HTMLElement>("a[href], button:not(:disabled)");
      if (!stop) item?.setAttribute("tabindex", "-1");
      (stop ?? item)?.focus();
    }

    const gone = leaving.current.filter(({ tag }) => !tag.isConnected);
    if (gone.length === 0) return;
    leaving.current = leaving.current.filter(({ tag }) => tag.isConnected);
    for (const { name } of gone) announce(labels.removed(name));
    const had = gone.find(({ focus }) => focus);
    if (!had || !isFocusLost(group)) return;
    const crosses = crossesIn(group);
    // Others may have gone as well since then, so it is counted anew what stood before it.
    const index = crosses.filter((cross) => had.before.includes(cross)).length;
    (crosses[Math.min(index, crosses.length - 1)] ?? group).focus();
  });

  const { remove, removed, more } = labels;
  const context = useMemo<GroupContext>(
    () => ({
      variant,
      size,
      labels: { remove, removed, more },
      onLeave(tag, name) {
        const crosses = root.current ? crossesIn(root.current) : [];
        const at = crosses.findIndex((cross) => tag.contains(cross));
        const others = leaving.current.filter((one) => one.tag !== tag);
        const before = crosses.slice(0, Math.max(0, at));
        leaving.current = [...others, { tag, before, name, focus: true }];
      },
    }),
    [variant, size, remove, removed, more],
  );

  const tags = items
    ? items.map(({ value, label: words, ...item }) => (
        <Tag key={value} {...item} onRemove={onRemove && (() => onRemove(value))}>
          {words}
        </Tag>
      ))
    : Children.toArray(children);
  const most = showsAll ? tags.length : Math.max(0, max);
  const hidden = Math.max(0, tags.length - most);

  return usePart(
    "div",
    "tag-group",
    cn(
      "relative min-w-0 rounded-sm outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-4",
    ),
    {
      ...props,
      children: (
        <TagGroupContext.Provider value={context}>
          {tags.length > 0 ? (
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without bullets for none.
            <ul ref={list} role="list" data-slot="tag-list" className="flex flex-wrap gap-1.5">
              {tags.slice(0, most).map((tag, index) => (
                <li
                  key={isValidElement(tag) && tag.key !== null ? tag.key : index}
                  data-slot="tag-item"
                  className="flex min-w-0 max-w-full rounded-sm outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px)"
                >
                  {tag}
                </li>
              ))}
              {hidden > 0 && (
                <li data-slot="tag-item" className="flex">
                  <button
                    type="button"
                    data-slot="tag-more"
                    aria-label={labels.more(hidden)}
                    className={cn(
                      boxClasses,
                      sizeClasses[size ?? "md"],
                      toneSurfaces.outline.default,
                      focusClasses,
                      linkClasses.outline,
                      // 24px to press, whatever the size.
                      "cursor-(--glowyx-cursor-action,pointer) tabular-nums after:absolute after:-inset-y-0.75 after:inset-x-0 after:content-['']",
                    )}
                    onClick={() => {
                      firstNew.current = most;
                      setShowsAll(true);
                    }}
                  >
                    {/* From right to left it would be "5+". */}
                    <span dir="ltr">{`+${hidden}`}</span>
                  </button>
                </li>
              )}
            </ul>
          ) : (
            empty != null &&
            empty !== false && (
              <span data-slot="tag-empty" className="text-muted-foreground text-sm">
                {empty}
              </span>
            )
          )}
          {region}
        </TagGroupContext.Provider>
      ),
    },
    useMergedRefs<HTMLElement>(root, ref as ForwardedRef<HTMLElement>),
    {
      role: "group",
      "aria-label": label,
      // Not a stop of the Tab key: it takes the focus when its last tag has gone.
      tabIndex: -1,
      onBlur() {
        // Somebody has gone on: the focus is theirs, whenever the tag goes.
        for (const one of leaving.current) if (one.tag.isConnected) one.focus = false;
      },
      onKeyDown(event: KeyboardEvent) {
        if ((event.key !== "ArrowLeft" && event.key !== "ArrowRight") || !isPlainKey(event)) return;
        const crosses = crossesIn(event.currentTarget as HTMLElement);
        const at = crosses.indexOf(event.target as HTMLElement);
        const next =
          crosses[at + ((event.key === "ArrowRight") === (direction === "ltr") ? 1 : -1)];
        if (at < 0 || !next) return;
        event.preventDefault();
        next.focus();
      },
    },
  );
});
