"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { cn } from "cn";
import {
  cloneElement,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  useId,
  useRef,
  useState,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Kbd, type KbdProps } from "./kbd.js";
import { Tooltip, TooltipContent, type TooltipContentProps } from "./tooltip.js";

export type TooltipArrowProps = Omit<BaseTooltip.Arrow.Props, "children">;

/**
 * Where the arrow stands, by the side of the trigger that the tooltip is on. It is drawn pointing down,
 * and its first pixel lies in the tooltip. A surface has a border, and the places are measured from
 * inside it: one pixel further, the arrow covers the border.
 */
const arrowSides = {
  top: "[bottom:-5px] group-data-[variant=surface]/tooltip:[translate:-1px_1px]",
  bottom: "[top:-5px] rotate-180 group-data-[variant=surface]/tooltip:[translate:-1px_-1px]",
  left: "[right:-7px] -rotate-90 group-data-[variant=surface]/tooltip:[translate:1px_-1px]",
  right: "[left:-7px] rotate-90 group-data-[variant=surface]/tooltip:[translate:-1px_-1px]",
};

/**
 * Points at the trigger, on whichever side the tooltip has found room. It goes straight inside a
 * TooltipContent. The tooltip then doesn't scroll, so keep its text short.
 */
export const TooltipArrow = forwardRef<HTMLDivElement, TooltipArrowProps>(function TooltipArrow(
  { className, ...props },
  ref,
) {
  // Base UI places the tooltip by this direction, not by the one of the page's CSS.
  const direction = useDirection();
  return (
    <BaseTooltip.Arrow
      ref={ref}
      data-slot="tooltip-arrow"
      className={(state) => {
        const { side } = state;
        const place =
          side === "inline-start" || side === "inline-end"
            ? (side === "inline-start") === (direction === "ltr")
              ? "left"
              : "right"
            : side;
        return mergeClassName(["h-[6px] w-[10px]", arrowSides[place]], className)(state);
      }}
      {...props}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 10 6"
        data-slot="tooltip-arrow-shape"
        className="block size-full overflow-visible fill-foreground group-data-[variant=surface]/tooltip:fill-popover forced-colors:fill-[Canvas]!"
      >
        <path d="M0 0H10L5.7 5.2a.9.9 0 0 1-1.4 0Z" />
        <path
          d="M.4.5L4.3 5.2a.9.9 0 0 0 1.4 0L9.6.5"
          data-slot="tooltip-arrow-edge"
          className="fill-none stroke-none group-data-[variant=surface]/tooltip:stroke-border forced-colors:stroke-[CanvasText]!"
        />
      </svg>
    </BaseTooltip.Arrow>
  );
});

export type TooltipTitleProps = PartProps<"div">;

/** A first line of medium weight, over what follows it. It suits a TooltipContent of size `md`. */
export const TooltipTitle = forwardRef<HTMLElement, TooltipTitleProps>(
  function TooltipTitle(props, ref) {
    return usePart("div", "tooltip-title", "mb-0.5 font-medium", props, ref);
  },
);

export type TooltipShortcutProps = KbdProps;

/**
 * The keys that do the same, behind the tooltip's words. Screen readers don't read a tooltip: give
 * the trigger `aria-keyshortcuts` too.
 */
export const TooltipShortcut = forwardRef<HTMLElement, TooltipShortcutProps>(
  function TooltipShortcut({ className, ...props }, ref) {
    return (
      <Kbd
        ref={ref}
        data-slot="tooltip-shortcut"
        className={cn(
          // It stands in a line of text and doesn't make that line higher.
          "ms-2 -my-0.5",
          "group-data-[variant=inverted]/tooltip:border-transparent group-data-[variant=inverted]/tooltip:bg-background/15 group-data-[variant=inverted]/tooltip:text-background",
          className,
        )}
        {...props}
      />
    );
  },
);

export interface DisabledReasonProps
  extends Pick<TooltipContentProps, "side" | "align" | "variant" | "size" | "container"> {
  /**
   * Why the control can't be used now, in a short sentence. While there is one, the control is
   * disabled. With `undefined`, `null`, `false` or an empty string it works as if nothing were round it.
   */
  reason: string | false | null | undefined;
  /** One Button, link or menu trigger. It has to pass its props and its ref on to its element. */
  children: ReactElement;
  /** Whether the reason shows. Without it, hovering, focusing and pressing decide. */
  open?: boolean | undefined;
  /** Whether the reason shows at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when the reason is about to show or go away. */
  onOpenChange?: ((open: boolean) => void) | undefined;
}

/** What is read of the child's own props. */
interface ControlProps {
  disabled?: boolean | undefined;
  "aria-describedby"?: string | undefined;
}

/** The keys that open a menu from its trigger. */
const opensMenu = /^(Enter| |ArrowUp|ArrowDown)$/;

/** Base UI opens a menu on the way down of a press, before there is a click to stop. */
function keepMenuShut(event: (KeyboardEvent | MouseEvent) & { preventBaseUIHandler?: () => void }) {
  if (!event.currentTarget.hasAttribute("aria-haspopup")) return;
  if ("key" in event && !opensMenu.test(event.key)) return;
  event.preventBaseUIHandler?.();
}

/**
 * Disables the control in it and says why: on hover, on focus, and on a press or a tap, which the
 * tooltip of an ordinary disabled button never answers. The control stays in the Tab order, and
 * screen readers read the reason as its description. Once the reason is gone the same element works
 * again, and keeps focus.
 */
export function DisabledReason({
  reason,
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...content
}: DisabledReasonProps) {
  const id = useId();
  const [openState, setOpenState] = useState(defaultOpen);
  // The words stay while the tooltip fades.
  const [shown, setShown] = useState(reason);
  if (reason && reason !== shown) setShown(reason);
  // A tap on a control whose reason shows takes it away. Read at the start of the tap: the focus that
  // the tap brings may show the reason before the click comes.
  const tapCloses = useRef(false);

  const blocked = Boolean(reason);
  // A reason that comes back later doesn't show by itself.
  if (!blocked && openState) setOpenState(false);
  const open = blocked && (openProp ?? openState);
  function setOpen(next: boolean) {
    if (next === open) return;
    setOpenState(next);
    onOpenChange?.(next);
  }

  const child = unwrapElement(children);
  const own: ControlProps = isValidElement<ControlProps>(child) ? child.props : {};
  const control =
    blocked && isValidElement<ControlProps>(child)
      ? cloneElement(child, {
          "aria-describedby": [own["aria-describedby"], id].filter(Boolean).join(" "),
          // The browser would take a button with this out of the Tab order.
          ...(own.disabled ? { disabled: false } : undefined),
        })
      : child;

  return (
    <Tooltip open={open} onOpenChange={setOpen} disabled={!blocked}>
      <BaseTooltip.Trigger
        render={control}
        closeOnClick={false}
        {...(blocked && {
          "aria-disabled": true,
          "data-disabled": "",
          onPointerDown(event: PointerEvent) {
            tapCloses.current = event.pointerType === "touch" && open;
            keepMenuShut(event);
          },
          onMouseDown: keepMenuShut,
          onKeyDown(event: KeyboardEvent) {
            tapCloses.current = false;
            keepMenuShut(event);
          },
          // On the way down, so that no handler of the control itself hears of it. A form's Enter key
          // presses its submit button, and comes by here too.
          onClickCapture(event: MouseEvent) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(!tapCloses.current);
            // Assistive technology may send the next click without a pointer before it.
            tapCloses.current = false;
          },
          // The middle button opens a link in a new tab, and is no click.
          onAuxClickCapture(event: MouseEvent) {
            event.preventDefault();
            event.stopPropagation();
          },
        })}
      />
      <TooltipContent {...content}>{shown}</TooltipContent>
      {blocked && (
        <span hidden id={id} data-slot="disabled-reason">
          {reason}
        </span>
      )}
    </Tooltip>
  );
}
