"use client";

import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button, type ButtonProps } from "./button.js";
import { ButtonGroup, type ButtonGroupProps, ButtonGroupSeparator } from "./button-group.js";
import {
  Menu,
  MenuContent,
  type MenuContentProps,
  type MenuProps,
  MenuRadioGroup,
  type MenuRadioGroupProps,
  MenuRadioItem,
  MenuTrigger,
  type MenuTriggerProps,
} from "./menu.js";

type Variant = "default" | "secondary" | "outline" | "ghost" | "destructive";
type Size = "sm" | "md" | "lg";
type ChangeDetails = Parameters<NonNullable<MenuRadioGroupProps["onValueChange"]>>[1];

interface SplitButtonState {
  variant: Variant;
  size: Size;
  disabled: boolean;
  loading: boolean;
  /** The ways to choose from, and the chosen one. */
  items: Readonly<Record<string, ReactNode>> | undefined;
  value: string | undefined;
  choose: (value: string, details: ChangeDetails) => void;
  /** Both parts together, which the menu lines up with. */
  shape: RefObject<HTMLElement | null>;
}

const SplitButtonContext = createContext<SplitButtonState>({
  variant: "default",
  size: "md",
  disabled: false,
  loading: false,
  items: undefined,
  value: undefined,
  choose: () => {},
  shape: { current: null },
});

export interface SplitButtonOwnProps {
  /** How much the button stands out. Default `"default"`. */
  variant?: Variant | undefined;
  /** The height, as Button's: 32, 40 or 44px. Default `"md"`. */
  size?: Size | undefined;
  /** Takes both parts out of use. For the main one alone, disable SplitButtonAction. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows a spinner in the main part and blocks both. Default `false`. */
  loading?: boolean | undefined;
  /** Whether the menu is open, when you keep that yourself. */
  open?: boolean | undefined;
  /** Whether the menu is open at the start. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs when the menu opens or closes. */
  onOpenChange?: MenuProps["onOpenChange"] | undefined;
  /**
   * The ways to do it, each value with its label. With them the button remembers: the menu chooses
   * what the main part says and does, and doesn't do it yet.
   */
  items?: Readonly<Record<string, ReactNode>> | undefined;
  /** The chosen one of `items`, when you keep it yourself. */
  value?: string | undefined;
  /** The one of `items` it starts with. Default the first. */
  defaultValue?: string | undefined;
  /** Runs when another one of `items` is chosen. */
  onValueChange?: ((value: string, details: ChangeDetails) => void) | undefined;
}

export type SplitButtonProps = Omit<
  ButtonGroupProps,
  "orientation" | "attached" | "collapse" | keyof SplitButtonOwnProps
> &
  SplitButtonOwnProps;

/**
 * A main action, and beside it a button that opens the other ways to do it. Holds a SplitButtonAction
 * and a SplitButtonMenu.
 */
export const SplitButton = forwardRef<HTMLElement, SplitButtonProps>(function SplitButton(
  {
    variant = "default",
    size = "md",
    disabled = false,
    loading = false,
    open,
    defaultOpen,
    onOpenChange,
    items,
    value: valueProp,
    defaultValue,
    onValueChange,
    children,
    className,
    ...props
  },
  forwardedRef,
) {
  const shape = useRef<HTMLElement>(null);
  const ref = useMergedRefs(shape, forwardedRef);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const wanted = valueProp ?? ownValue;
  // The first one in place of one that isn't there (any more), or the button would have no words.
  const value =
    items && (wanted === undefined || !Object.hasOwn(items, wanted))
      ? Object.keys(items)[0]
      : wanted;

  const context = useMemo(
    () => ({
      variant,
      size,
      disabled,
      loading,
      items,
      value,
      choose: (next: string, details: ChangeDetails) => {
        onValueChange?.(next, details);
        if (!details.isCanceled) setOwnValue(next);
      },
      shape,
    }),
    [variant, size, disabled, loading, items, value, onValueChange],
  );

  return (
    <SplitButtonContext.Provider value={context}>
      {/* Not modal: a press on the main part closes the menu and acts, both at once. */}
      <Menu
        modal={false}
        disabled={disabled || loading}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
      >
        <ButtonGroup
          ref={ref}
          collapse="none"
          data-variant={variant}
          data-size={size}
          className={cn("w-fit", className)}
          {...props}
        >
          {children}
        </ButtonGroup>
      </Menu>
    </SplitButtonContext.Provider>
  );
});

/** All labels in one place of a grid, so that the button is always as wide as the longest. */
function Labels({ items, value }: Pick<SplitButtonState, "items" | "value">) {
  return (
    <span data-slot="split-button-labels" className="grid items-center gap-[inherit]">
      {Object.entries(items ?? {}).map(([each, label]) => (
        <span
          key={each}
          data-slot="split-button-label"
          aria-hidden={each !== value || undefined}
          className={cn(
            "flex items-center justify-center gap-[inherit] [grid-area:1/1]",
            each !== value && "invisible",
          )}
        >
          {label}
        </span>
      ))}
    </span>
  );
}

const actionHeights: Record<Size, string> = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8))",
  md: "min-h-(--glowyx-control-md,--spacing(10))",
  lg: "min-h-(--glowyx-control-lg,--spacing(11))",
};

/** Every prop of Button but `variant`, `size` and `loading`, which SplitButton has. */
export type SplitButtonActionProps = Omit<ButtonProps, "variant" | "size" | "loading">;

/**
 * The main part. With `items` on SplitButton it shows the label of the chosen one, and has it as its
 * `value`: in `event.currentTarget.value`, and in the form it submits when it has a `name`.
 */
export const SplitButtonAction = forwardRef<HTMLElement, SplitButtonActionProps>(
  function SplitButtonAction({ disabled, className, children, ...props }, ref) {
    const { variant, size, items, value, ...group } = useContext(SplitButtonContext);
    return (
      <Button
        ref={ref}
        data-slot="split-button-action"
        variant={variant}
        size={size}
        loading={group.loading}
        disabled={group.disabled || disabled}
        className={mergeClassName(
          // A long label wraps, and the arrow beside it grows with it.
          cn("h-auto min-w-0 shrink whitespace-normal py-1 wrap-break-word", actionHeights[size]),
          className,
        )}
        {...(items && { value })}
        {...props}
      >
        {children ?? <Labels items={items} value={value} />}
      </Button>
    );
  },
);

const triggerSizes = {
  sm: { size: "icon-sm", height: "min-h-(--glowyx-control-sm,--spacing(8))" },
  md: { size: "icon", height: "min-h-(--glowyx-control-md,--spacing(10))" },
  lg: { size: "icon-lg", height: "min-h-(--glowyx-control-lg,--spacing(11))" },
} as const;

export type SplitButtonTriggerProps = MenuTriggerProps;

/**
 * The button that opens the menu. SplitButtonMenu has one; this is for one with another icon, in its
 * `trigger`. Name it with an `aria-label`.
 */
export const SplitButtonTrigger = forwardRef<HTMLButtonElement, SplitButtonTriggerProps>(
  function SplitButtonTrigger({ children, className, ...props }, ref) {
    const { variant, size, disabled, loading } = useContext(SplitButtonContext);
    return (
      <>
        {/* Outline buttons share a border, and need no line. */}
        {variant !== "outline" && (
          <ButtonGroupSeparator
            className={cn(variant === "ghost" && "bg-input", disabled && "opacity-50")}
          />
        )}
        <MenuTrigger
          ref={ref}
          data-slot="split-button-trigger"
          className={mergeClassName(
            cn(
              "h-auto self-stretch",
              triggerSizes[size].height,
              // Both parts keep their fill while the main one works: only the arrow fades.
              loading && "data-disabled:not-aria-busy:opacity-100 [&_svg]:opacity-50",
            ),
            className,
          )}
          render={
            // While it loads the focus stays: the menu has just given it back to this button.
            <Button
              variant={variant}
              size={triggerSizes[size].size}
              disabled={disabled || loading}
              focusableWhenDisabled={loading}
            />
          }
          {...props}
        >
          {children ?? <ChevronDownIcon aria-hidden="true" />}
        </MenuTrigger>
      </>
    );
  },
);

export interface SplitButtonMenuOwnProps {
  /**
   * The name of the arrow, and of its menu. "More ways to send" says more than the default. Default
   * `"More options"`.
   */
  label?: string | undefined;
  /** A SplitButtonTrigger of your own, in place of the arrow. */
  trigger?: ReactNode | undefined;
}

export type SplitButtonMenuProps = MenuContentProps & SplitButtonMenuOwnProps;

/**
 * The arrow and the menu it opens, with MenuItems inside. With `items` on SplitButton it lists them
 * by itself; for more than their labels, put MenuRadioItems inside.
 */
export const SplitButtonMenu = forwardRef<HTMLDivElement, SplitButtonMenuProps>(
  function SplitButtonMenu(
    { label = "More options", trigger, align = "end", className, children, ...props },
    ref: ForwardedRef<HTMLDivElement>,
  ) {
    const { items, value, choose, shape } = useContext(SplitButtonContext);
    const { announce, region } = useAnnounce();
    const chosen = useRef<{ value: string; words: string } | null>(null);
    // The focus goes back to the arrow, so nothing else says what the main part does now. Only once
    // it does: an owner may refuse the choice, or take it over later.
    useEffect(() => {
      if (chosen.current && chosen.current.value === value) announce(chosen.current.words);
      chosen.current = null;
    }, [value, announce]);
    return (
      <>
        {trigger ?? <SplitButtonTrigger aria-label={label} />}
        <MenuContent
          ref={ref}
          anchor={shape}
          align={align}
          className={mergeClassName("min-w-(--anchor-width)", className)}
          {...props}
        >
          {items ? (
            <MenuRadioGroup<string>
              value={value ?? ""}
              onValueChange={(next, details) => {
                choose(next, details);
                if (details.isCanceled) return;
                const label = items[next];
                // The press may have been on an icon in the item.
                const item = (details.event.target as Element).closest("[role=menuitemradio]");
                chosen.current = {
                  value: next,
                  words: typeof label === "string" ? label : (item?.textContent ?? ""),
                };
              }}
            >
              {children ??
                Object.entries(items).map(([each, text]) => (
                  <MenuRadioItem key={each} value={each} closeOnClick>
                    {text}
                  </MenuRadioItem>
                ))}
            </MenuRadioGroup>
          ) : (
            children
          )}
        </MenuContent>
        {/* Out of the flow, so that the group doesn't take it for a part. */}
        {items && (
          <span data-slot="split-button-status" style={{ position: "absolute" }}>
            {region}
          </span>
        )}
      </>
    );
  },
);
