"use client";

import { cn } from "cn";
import {
  BanIcon,
  BellIcon,
  CheckIcon,
  ClockIcon,
  LoaderCircleIcon,
  type LucideIcon,
  RotateCwIcon,
  ShoppingBagIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { Button, type ButtonProps } from "./button.js";
import { QuantityStepper, type QuantityStepperLabels } from "./quantity-stepper.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

export type AddToCartStatus = "idle" | "pending" | "added" | "error";

export type AddToCartAvailability =
  "available" | "pre-order" | "back-order" | "sold-out" | "choose";

export interface AddToCartButtonLabels {
  /** Default "Add to cart". */
  add: string;
  /** Default "Pre-order". */
  preOrder: string;
  /** Default "Back-order". */
  backOrder: string;
  /** While a size or a colour is missing. Default "Choose options". */
  choose: string;
  /** When it is sold out and there is no `onUnavailablePress`. Default "Sold out". */
  soldOut: string;
  /** When it is sold out and there is one. Default "Notify me". */
  notify: string;
  /** Default "Added". */
  added: string;
  /** Default "Try again". */
  error: string;
  /** What a screen reader reads after the words on the button. Default ", Linen shirt". */
  item: (itemName: string) => string;
  /** What it reads once the goods are in. Default "Linen shirt added to cart". */
  addedMessage: (itemName: string | undefined) => string;
  /** What it reads when they couldn't be added. Default "Linen shirt could not be added to the cart". */
  errorMessage: (itemName: string | undefined) => string;
}

const defaultLabels: AddToCartButtonLabels = {
  add: "Add to cart",
  preOrder: "Pre-order",
  backOrder: "Back-order",
  choose: "Choose options",
  soldOut: "Sold out",
  notify: "Notify me",
  added: "Added",
  error: "Try again",
  item: (item) => `, ${item}`,
  addedMessage: (item) => (item ? `${item} added to cart` : "Added to cart"),
  errorMessage: (item) => `${item ?? "This"} could not be added to the cart`,
};

export interface AddToCartButtonOwnProps {
  /**
   * Puts it in the cart. Return the promise of your request: until it settles, another press does
   * nothing. A promise that is rejected offers to try again.
   */
  onAdd?: (() => unknown) | undefined;
  /** Runs with what `onAdd` threw. Without this handler it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** Where the adding stands, when you keep it yourself, as a form does that adds when it is sent. */
  status?: AddToCartStatus | undefined;
  /** How long it says "Added", in milliseconds. `Infinity` keeps it. Default `2000`. */
  confirmFor?: number | undefined;
  /** Whether it can be bought. `"choose"` means that a size or a colour is missing. Default `"available"`. */
  availability?: AddToCartAvailability | undefined;
  /**
   * Runs for a press on `"choose"` and `"sold-out"`: move the focus to the sizes, or open a form that
   * takes an address. Without it the button is out of use then, and says why.
   */
  onUnavailablePress?: (() => void) | undefined;
  /** How many of it are in the cart. Above 0 a Quantity Stepper takes the button's place. */
  quantity?: number | undefined;
  /** Runs with a new quantity, 0 for none. Without `onAdd` a press on the button calls it with 1. */
  onQuantityChange?: ((quantity: number) => void) | undefined;
  /** The most the stepper goes to, such as what is in stock. */
  max?: number | undefined;
  /** What stands behind the words, such as a Price. It takes the button's colour. */
  price?: ReactNode | undefined;
  /** What is added. A screen reader hears it with the words, which tells apart the buttons of a list. */
  itemName?: string | undefined;
  /** `"icon"` is a round button without words, which show in a tooltip. Default `"label"`. */
  shape?: "label" | "icon" | undefined;
  /** Default `"default"`. */
  variant?: "default" | "secondary" | "outline" | undefined;
  /** The height: 32, 40 or 44px, and more when the words need two lines. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** As wide as what it stands in. Default `false`. */
  fullWidth?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<AddToCartButtonLabels> | undefined;
  /** The words of the Quantity Stepper, for another language. */
  stepperLabels?: Partial<QuantityStepperLabels> | undefined;
  /** The language of the number in the stepper. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Goes to the element around the button, as `style` does. */
  className?: string | undefined;
}

export type AddToCartButtonProps = AddToCartButtonOwnProps &
  Pick<ComponentPropsWithoutRef<"div">, "style"> &
  Omit<ButtonProps, keyof AddToCartButtonOwnProps | "children" | "style" | "loading">;

const heights = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8)) py-1",
  md: "min-h-(--glowyx-control-md,--spacing(10)) py-2",
  lg: "min-h-(--glowyx-control-lg,--spacing(11)) py-2",
};
const iconSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

const availabilityIcons: Record<AddToCartAvailability, LucideIcon> = {
  available: ShoppingBagIcon,
  "pre-order": ClockIcon,
  "back-order": ClockIcon,
  "sold-out": BanIcon,
  choose: SlidersHorizontalIcon,
};

/** All in one place, and one of them seen. */
const layer = (seen: boolean) =>
  cn(
    "col-start-1 row-start-1 transition-[opacity,visibility] duration-200 motion-reduce:transition-none",
    !seen && "invisible opacity-0",
  );

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnOfNoName(): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    'Glowyx UI: an AddToCartButton with shape="icon" needs an itemName. Without one every button of a list is called "Add to cart".',
  );
}

/**
 * Puts something in the cart: once for a double click, with a word on how it went, and as wide in
 * every state. `className` and `style` go to the element around it, the rest of the props and `ref` to
 * the button.
 */
export const AddToCartButton = forwardRef<HTMLElement, AddToCartButtonProps>(
  function AddToCartButton(
    {
      onAdd,
      onError,
      status: givenStatus,
      confirmFor = 2000,
      availability = "available",
      onUnavailablePress,
      quantity = 0,
      onQuantityChange,
      max,
      price,
      itemName,
      shape = "label",
      variant = "default",
      size = "md",
      fullWidth = false,
      labels,
      stepperLabels,
      locale,
      className,
      style,
      disabled,
      focusableWhenDisabled,
      onClick,
      ...props
    },
    ref,
  ) {
    const words = { ...defaultLabels, ...labels };
    const [confirmed, setConfirmed] = useState({ times: 0, shown: false });
    const { run, pending, error } = useAsyncAction(() => onAdd?.(), {
      onSuccess: () => setConfirmed(({ times }) => ({ times: times + 1, shown: true })),
      onError: (reason) => (onError ? onError(reason) : console.error(reason)),
    });
    const polite = useAnnounce({ delay: 300 });
    const urgent = useAnnounce({ delay: 100, politeness: "assertive" });

    const ownStatus = pending
      ? "pending"
      : error !== null
        ? "error"
        : confirmed.shown
          ? "added"
          : "idle";
    const status = givenStatus ?? ownStatus;
    const spins = useSteadyPending(status === "pending", { delay: 150 });

    useEffect(() => {
      if (confirmed.times === 0 || !Number.isFinite(confirmFor)) return;
      const timer = setTimeout(
        () => setConfirmed(({ times }) => ({ times, shown: false })),
        confirmFor,
      );
      return () => clearTimeout(timer);
    }, [confirmed.times, confirmFor]);

    // Two in quick succession are two results, though the status is the same.
    const result = `${status} ${confirmed.times}`;
    const resultBefore = useRef(result);
    const sayResult = useStableCallback(() => {
      if (status === "added") polite.announce(words.addedMessage(itemName));
      else if (status === "error") urgent.announce(words.errorMessage(itemName));
    });
    useEffect(() => {
      if (resultBefore.current === result) return;
      resultBefore.current = result;
      sayResult();
    }, [result, sayResult]);

    const isStepper = quantity > 0;
    const root = useRef<HTMLDivElement>(null);
    useFocusHandover(root, isStepper, () =>
      root.current?.querySelector<HTMLElement>(
        isStepper ? "[data-slot=quantity-stepper-increment]" : "button,a,[tabindex]",
      ),
    );

    const isIcon = shape === "icon";
    const hasName = Boolean(itemName || props["aria-label"] || props["aria-labelledby"]);
    useEffect(() => {
      if (isIcon && !hasName) warnOfNoName();
    }, [isIcon, hasName]);

    const isMissing = availability === "choose" || availability === "sold-out";
    // Goods that went out of stock can't be tried again.
    const shown = status === "error" && isMissing ? "idle" : status;
    const isOff = isMissing && !onUnavailablePress;
    const isSoldOut = availability === "sold-out" && shown === "idle";

    const ownWords = {
      available: words.add,
      "pre-order": words.preOrder,
      "back-order": words.backOrder,
      choose: words.choose,
      "sold-out": onUnavailablePress ? words.notify : words.soldOut,
    }[availability];
    const isNotice = availability === "sold-out" && onUnavailablePress !== undefined;
    /** What the button can say, all of it in the page. */
    const faces = [
      { icon: isNotice ? BellIcon : availabilityIcons[availability], text: ownWords },
      { icon: CheckIcon, text: words.added },
      { icon: RotateCwIcon, text: words.error },
    ];
    const at = shown === "added" ? 1 : shown === "error" ? 2 : 0;

    const lookOf = () => {
      if (shown === "error") return "outline";
      return isSoldOut && variant === "default" ? "secondary" : variant;
    };

    const button = (
      <Button
        ref={ref}
        data-slot="add-to-cart-button-button"
        variant={lookOf()}
        size={isIcon ? iconSizes[size] : size}
        disabled={disabled || status === "pending" || isOff}
        // Out of use, but not out of reach: the focus stays where it is.
        focusableWhenDisabled={status === "pending" || isOff || focusableWhenDisabled}
        aria-busy={status === "pending" || undefined}
        className={cn(
          // A line in every state, since the one of an error would make the button wider.
          "border border-transparent hover:forced-colors:border-[Highlight] forced-colors:before:hidden",
          lookOf() === "outline" && "border-input",
          shown === "error" && "border-destructive text-destructive",
          !isIcon && ["h-auto max-w-full whitespace-normal text-center", heights[size]],
          fullWidth && !isIcon && "w-full",
          isOff && !disabled && "text-muted-foreground data-disabled:not-aria-busy:opacity-100",
          // Light that is only there in the dark.
          lookOf() === "default" &&
            shown === "added" &&
            "shadow-[0_0_24px_-2px_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*70%),transparent)]",
        )}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          if (isMissing) {
            event.preventDefault();
            onUnavailablePress?.();
          } else if (onAdd) {
            event.preventDefault();
            void run();
          } else if (onQuantityChange) {
            event.preventDefault();
            onQuantityChange(1);
          }
        }}
        {...props}
      >
        {/* As wide as the longest of them, so that nothing beside the button moves. */}
        <span data-slot="add-to-cart-button-states" className="inline-grid min-w-0 [gap:inherit]">
          {faces.map(({ icon: Icon, text }, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: the place is what it is known by.
              key={index}
              data-slot="add-to-cart-button-state"
              aria-hidden={index !== at || undefined}
              className={cn(
                "inline-flex min-w-0 items-center justify-center [gap:inherit]",
                layer(index === at),
              )}
            >
              <span
                aria-hidden="true"
                data-slot="add-to-cart-button-icon"
                className="inline-grid shrink-0"
              >
                <Icon data-slot="add-to-cart-button-svg" className={layer(index > 0 || !spins)} />
                {index === 0 && (
                  <LoaderCircleIcon
                    data-slot="add-to-cart-button-spinner"
                    className={cn(layer(spins), spins && "animate-spin motion-reduce:animate-none")}
                  />
                )}
              </span>
              <span
                data-slot="add-to-cart-button-text"
                className={isIcon ? "sr-only" : "min-w-0 wrap-anywhere"}
              >
                {text}
              </span>
            </span>
          ))}
        </span>
        {price != null && price !== false && availability !== "sold-out" && !isIcon && (
          <span
            data-slot="add-to-cart-button-price"
            className="ms-1 border-current/30 border-s ps-3 tabular-nums [&_[data-slot=price]]:text-[length:inherit] [&_[data-slot=price]_*]:text-inherit [&_[data-slot=price]]:text-inherit"
          >
            {price}
          </span>
        )}
        {itemName && (
          <span data-slot="add-to-cart-button-item" className="sr-only">
            {words.item(itemName)}
          </span>
        )}
      </Button>
    );

    let control: ReactNode = button;
    if (isStepper) {
      control = (
        <QuantityStepper
          value={quantity}
          onValueChange={onQuantityChange}
          onRemove={onQuantityChange && (() => onQuantityChange(0))}
          max={max}
          itemName={itemName}
          labels={stepperLabels}
          locale={locale}
          size={size}
          disabled={disabled}
          pending={status === "pending"}
          className={cn(
            fullWidth &&
              "w-full [&_[data-slot=quantity-stepper-control]]:w-full [&_[data-slot=quantity-stepper-number]]:grow [&_[data-slot=quantity-stepper-number]]:justify-center [&_[data-slot=quantity-stepper-rest]]:grow",
          )}
        />
      );
    } else if (isIcon) {
      control = (
        <Tooltip>
          <TooltipTrigger render={button} />
          <TooltipContent>{faces[at]?.text}</TooltipContent>
        </Tooltip>
      );
    }

    return (
      <div
        ref={root}
        data-slot="add-to-cart-button"
        data-status={status}
        data-availability={availability}
        style={style}
        className={cn(
          "relative min-w-0 max-w-full align-middle",
          fullWidth ? "flex w-full" : "inline-flex w-fit",
          className,
        )}
      >
        {control}
        {polite.region}
        {urgent.region}
      </div>
    );
  },
);
