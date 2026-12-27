"use client";

import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "cn";
import {
  Children,
  createContext,
  type FocusEvent,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsCut } from "../../hooks/use-is-cut.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { ScrollFade } from "./scroll-fade.js";
import { Skeleton } from "./skeleton.js";

type Layout = "wrap" | "scroll" | "stack" | "grid";
type Size = "sm" | "md" | "lg";

export interface PromptSuggestionsOwnProps {
  /**
   * `"wrap"` puts chips on as many lines as they need, `"scroll"` on one that scrolls sideways,
   * `"stack"` makes full-width rows, and `"grid"` cards in one, two or four columns. Default `"wrap"`.
   */
  layout?: Layout | undefined;
  /** The name of the list, for screen readers. Default `"Suggestions"`. */
  label?: string | undefined;
  /** The size of the text and the room around it. Default `"md"`. */
  size?: Size | undefined;
  /** `"outline"` has a border, `"soft"` a quiet fill. Default `"outline"`. */
  variant?: "outline" | "soft" | undefined;
  /** Shows placeholders instead, while the suggestions are on their way. Default `false`. */
  loading?: boolean | undefined;
  /** How many placeholders. Default 4 in a grid, else 3. */
  loadingCount?: number | undefined;
  /** Takes all of them out of use, as while an answer runs. They keep the focus. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * Called with the `value` of the suggestion that was pressed. Send it, or put it into the prompt. A
   * double click counts once.
   */
  onSuggestionClick?: ((value: string, event: MouseEvent<HTMLElement>) => void) | undefined;
}

export type PromptSuggestionsProps = Omit<PartProps<"ul">, keyof PromptSuggestionsOwnProps> &
  PromptSuggestionsOwnProps;

interface Group {
  layout: Layout;
  size: Size;
  variant: "outline" | "soft";
  disabled: boolean;
  pick: PromptSuggestionsOwnProps["onSuggestionClick"];
}

const GroupContext = createContext<Group | null>(null);

const listClasses: Record<Layout, string> = {
  wrap: "flex flex-wrap gap-(--glowyx-prompt-suggestions-gap,--spacing(2))",
  scroll:
    "flex gap-(--glowyx-prompt-suggestions-gap,--spacing(2)) data-overflowing:pb-1 [scrollbar-color:--theme(--color-input)_transparent] [scrollbar-width:thin]",
  stack: "flex flex-col gap-(--glowyx-prompt-suggestions-gap,--spacing(2))",
  // Four columns from 56rem on, two from about 29, else one. The big number turns a width into a yes or no.
  grid: "grid auto-rows-fr gap-(--glowyx-prompt-suggestions-gap,--spacing(3)) [grid-template-columns:repeat(auto-fit,minmax(clamp(25%_-_var(--glowyx-prompt-suggestions-gap,--spacing(3)),(56rem_-_100%)*999,max(50%_-_var(--glowyx-prompt-suggestions-gap,--spacing(3))*2/3,min(100%,14rem))),1fr))]",
};

const itemClasses: Record<Layout, string> = {
  wrap: "max-w-full",
  // Never as wide as the row, so that the next one shows.
  scroll: "max-w-[min(18rem,85%)] shrink-0",
  stack: "",
  grid: "",
};

const chipSize: Record<Size, string> = {
  sm: "min-h-8 gap-1.5 rounded-(--glowyx-prompt-suggestions-radius,min(calc(var(--radius)*4),1rem)) px-3 py-1 text-[0.8125rem]/5",
  md: "min-h-9 gap-2 rounded-(--glowyx-prompt-suggestions-radius,min(calc(var(--radius)*4),1.125rem)) px-3.5 py-1.5 text-sm/5",
  lg: "min-h-11 gap-2 rounded-(--glowyx-prompt-suggestions-radius,min(calc(var(--radius)*4),1.375rem)) px-4.5 py-2 text-base/6",
};

/** Half of its height rounds a chip of one line like a pill, and leaves one of two its corners. */
const sizeClasses: Record<Layout, Record<Size, string>> = {
  wrap: chipSize,
  scroll: chipSize,
  stack: {
    sm: "min-h-9 gap-2 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-lg)) px-3 py-1.5 text-[0.8125rem]/5",
    md: "min-h-11 gap-2.5 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-lg)) px-3.5 py-2.5 text-sm/5",
    lg: "min-h-12 gap-3 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-lg)) px-4 py-2.5 text-base/6",
  },
  grid: {
    sm: "flex-col gap-2 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-lg)) p-3 text-[0.8125rem]/5 [&_svg:not([class*='size-'])]:size-4",
    md: "flex-col gap-3 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-xl)) p-4 text-sm/5 [&_svg:not([class*='size-'])]:size-5",
    lg: "flex-col gap-3 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-xl)) p-5 text-base/6 [&_svg:not([class*='size-'])]:size-5",
  },
};

const emptyChip: Record<Size, string> = {
  sm: "h-8 rounded-(--glowyx-prompt-suggestions-radius,min(calc(var(--radius)*4),1rem))",
  md: "h-9 rounded-(--glowyx-prompt-suggestions-radius,min(calc(var(--radius)*4),1.125rem))",
  lg: "h-11 rounded-(--glowyx-prompt-suggestions-radius,min(calc(var(--radius)*4),1.375rem))",
};

const emptyClasses: Record<Layout, Record<Size, string>> = {
  wrap: emptyChip,
  scroll: emptyChip,
  stack: {
    sm: "h-9 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-lg))",
    md: "h-11 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-lg))",
    lg: "h-12 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-lg))",
  },
  // As a card with an icon, a title and one line below it.
  grid: {
    sm: "h-22.5 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-lg))",
    md: "h-26.5 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-xl))",
    lg: "h-30.5 rounded-(--glowyx-prompt-suggestions-radius,--theme(--radius-xl))",
  },
};

/** Words differ in length, and so do these. */
const emptyWidths = ["w-44", "w-56", "w-36", "w-48"];

const variantClasses = {
  outline:
    "bg-background [:where(&:not(:disabled,[data-disabled]))]:hover:border-[color-mix(in_oklab,--theme(--color-primary)_45%,--theme(--color-input))] [:where(&:not(:disabled,[data-disabled]))]:hover:bg-muted",
  // Forced colours show the border.
  soft: "border-transparent bg-muted [:where(&:not(:disabled,[data-disabled]))]:hover:bg-[color-mix(in_oklab,--theme(--color-muted)_94%,--theme(--color-foreground))]",
};

/**
 * Questions that people can ask with one press: before the first message, or after an answer. Put a
 * PromptSuggestion in it for each. With none it draws nothing.
 */
export const PromptSuggestions = forwardRef<HTMLElement, PromptSuggestionsProps>(
  function PromptSuggestions(props, ref) {
    const { loading, layout = "wrap", children } = props;
    if (!loading && Children.toArray(children).length === 0) return null;
    // What watches the focus holds on to the element, which is another one where it scrolls.
    return <List key={layout === "scroll" ? "scroll" : "still"} {...props} ref={ref} />;
  },
);

const List = forwardRef<HTMLElement, PromptSuggestionsProps>(function List(
  {
    layout = "wrap",
    label = "Suggestions",
    size = "md",
    variant = "outline",
    loading = false,
    loadingCount = layout === "grid" ? 4 : 3,
    disabled = false,
    onSuggestionClick,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  // A press that brings other suggestions takes away the button that had the focus.
  useFocusHandover(root, loading ? "loading" : children, () => root.current);

  const group = useMemo<Group>(
    () => ({ layout, size, variant, disabled, pick: onSuggestionClick }),
    [layout, size, variant, disabled, onSuggestionClick],
  );

  const own = {
    // Safari takes a list without marks for no list.
    role: "list",
    "aria-label": props["aria-labelledby"] ? undefined : label,
    "aria-busy": loading || undefined,
    "data-layout": layout,
    "data-size": size,
    "data-variant": variant,
    tabIndex: -1,
  };
  const content = (
    <GroupContext.Provider value={group}>
      {loading
        ? Array.from({ length: loadingCount }, (_, index) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: they are all alike
              key={index}
              aria-hidden="true"
              data-slot="prompt-suggestion-placeholder"
              className={cn("min-w-0", itemClasses[layout])}
            >
              <Skeleton
                className={cn(
                  "max-w-full",
                  emptyClasses[layout][size],
                  (layout === "wrap" || layout === "scroll") &&
                    emptyWidths[index % emptyWidths.length],
                )}
              />
            </li>
          ))
        : children}
    </GroupContext.Provider>
  );
  const isScroll = layout === "scroll";
  const list = usePart(
    "ul",
    "prompt-suggestions",
    cn(
      "m-0 min-w-0 list-none rounded-lg p-0 outline-ring focus-visible:outline-[3px] focus-visible:outline-offset-2",
      listClasses[layout],
    ),
    { ...props, children: content },
    // Only one of the two is drawn.
    isScroll ? null : ref,
    own,
  );
  if (!isScroll) return list;

  const { render = <ul />, className, onFocus, ...rest } = props;
  return (
    <ScrollFade
      axis="x"
      data-slot="prompt-suggestions"
      {...own}
      {...(rest as PartProps<"div">)}
      onFocus={(event: FocusEvent<HTMLElement>) => {
        (onFocus as ((event: FocusEvent<HTMLElement>) => void) | undefined)?.(event);
        // Browsers leave a chip that is cut where it is. Under a pointer it had better stay there.
        if (event.target !== event.currentTarget && event.target.matches(":focus-visible")) {
          event.target.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        }
      }}
      ref={ref}
      render={render as PartProps<"div">["render"]}
      className={cn(
        "list-none",
        listClasses.scroll,
        // There is nothing to scroll to yet, nor anything to reach it by.
        loading && "overflow-x-hidden",
        className,
      )}
    >
      {content}
    </ScrollFade>
  );
});

export interface PromptSuggestionOwnProps {
  /** What is asked: `onSuggestionClick` gets it. */
  value: string;
  /** What is shown. Default: the `value`. */
  children?: ReactNode | undefined;
  /** A second line. The layouts `"stack"` and `"grid"` have room for it, chips don't show it. */
  description?: ReactNode | undefined;
  /** An icon before the words. Screen readers pass over it. */
  icon?: ReactNode | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
}

export type PromptSuggestionProps = Omit<BaseButton.Props, keyof PromptSuggestionOwnProps> &
  PromptSuggestionOwnProps;

/** One suggestion: a button in an item of the list. */
export const PromptSuggestion = forwardRef<HTMLElement, PromptSuggestionProps>(
  function PromptSuggestion(
    { value, children = value, description, icon, disabled = false, className, onClick, ...props },
    ref,
  ) {
    const group = useContext(GroupContext);
    if (!group)
      throw new Error("Glowyx UI: PromptSuggestion must be used inside PromptSuggestions.");
    const { layout, size, variant, pick } = group;
    const isChip = layout === "wrap" || layout === "scroll";
    const hasDescription = !isChip && description != null && description !== false;
    const { ref: wordsRef, cut } = useIsCut({ axis: "block", disabled: !isChip });

    return (
      <li
        data-slot="prompt-suggestion-item"
        className={cn(
          "flex min-w-0",
          itemClasses[layout],
          // One after the other. Nothing hides them where this isn't known.
          "transition-[opacity,translate] duration-150 nth-2:delay-40 nth-3:delay-80 nth-[n+4]:delay-120 starting:translate-x-0 starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none",
        )}
      >
        <BaseButton
          ref={ref}
          data-slot="prompt-suggestion"
          disabled={disabled || group.disabled}
          // Out of use for a while, it keeps its place and the focus.
          focusableWhenDisabled={group.disabled && !disabled}
          title={cut && typeof children === "string" ? children : undefined}
          {...props}
          onClick={(event) => {
            onClick?.(event);
            // The second press of a double click would ask again, or press what has come in its place.
            if (event.detail < 2) pick?.(value, event);
          }}
          className={mergeClassName(
            [
              "m-0 box-border flex min-w-0 flex-1 cursor-(--glowyx-cursor-action,pointer) select-none border text-start text-foreground",
              "transition-[color,background-color,border-color,box-shadow] duration-150 motion-reduce:transition-none",
              "focus-visible:border-ring focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
              "[:where(&:not(:disabled,[data-disabled]))]:active:inset-shadow-[0_0_0_999px_--theme(--color-foreground/8%)]",
              "[:where(&:not(:disabled,[data-disabled]))]:hover:forced-colors:border-[Highlight]",
              "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:opacity-50 disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50",
              "forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
              "[&_svg]:pointer-events-none [&_svg]:shrink-0",
              variantClasses[variant],
              layout === "grid"
                ? "items-start"
                : "items-center [&_svg:not([class*='size-'])]:size-4",
              variant === "soft" ? "" : isChip ? "border-input" : "border-border",
              variant === "outline" && layout === "grid" ? "bg-card" : "",
              // A box that scrolls cuts off what lies around a chip.
              layout === "scroll" ? "focus-visible:ring-inset" : "",
              sizeClasses[layout][size],
            ],
            className,
          )}
        >
          {icon != null && (
            <span
              aria-hidden="true"
              data-slot="prompt-suggestion-icon"
              className={cn(
                "flex shrink-0",
                layout === "grid" ? "text-primary" : "text-muted-foreground",
              )}
            >
              {icon}
            </span>
          )}
          <span
            data-slot="prompt-suggestion-text"
            className="flex min-w-0 max-w-full flex-col gap-0.5"
          >
            <span
              ref={wordsRef}
              data-slot="prompt-suggestion-label"
              className={cn(
                "wrap-anywhere",
                isChip && "line-clamp-2",
                hasDescription && "font-medium",
              )}
            >
              {children}
            </span>
            {/* Or both would be read as one word. */}
            {hasDescription && " "}
            {hasDescription && (
              <span
                data-slot="prompt-suggestion-description"
                className={cn(
                  "wrap-anywhere text-muted-foreground",
                  size === "sm" && "text-xs/5",
                  size === "lg" && "text-sm/6",
                )}
              >
                {description}
              </span>
            )}
          </span>
        </BaseButton>
      </li>
    );
  },
);
