"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import type { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import { CalendarIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  type Ref,
  type RefCallback,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  FieldGroupInput,
  type FieldGroupList,
  type UseFieldGroupReturn,
} from "../../hooks/use-field-group.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { DateFieldDisabledContext } from "../../lib/date-field-context.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { FieldTrigger, type FieldTriggerProps, FieldTriggerValue } from "./field-trigger.js";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  type PopoverProps,
  PopoverTrigger,
  type PopoverTriggerProps,
} from "./popover.js";

/** What the date pickers have in common: a field with a popup that belongs to it. */

interface DatePopupContextValue {
  open: boolean;
  /** Closes it as if by a press, so that whoever holds `open` is asked. */
  close: () => void;
  /** The frame of the field. The popup lines up with it, and a press in it doesn't close the popup. */
  frame: MutableRefObject<HTMLElement | null>;
  frameRef: RefCallback<HTMLElement>;
  popup: MutableRefObject<HTMLDivElement | null>;
  /** The button that opens it. */
  button: MutableRefObject<HTMLButtonElement | null>;
  /** An arrow key was pressed last in the popup: radio buttons choose by it, and that ends nothing. */
  isByArrow: MutableRefObject<boolean>;
  setByArrow: (isByArrow: boolean) => void;
}

const DatePopupContext = createContext<DatePopupContextValue | null>(null);

export function useDatePopup(): DatePopupContextValue {
  const popup = useContext(DatePopupContext);
  if (!popup) throw new Error("Glowyx UI: a part of a date picker must be inside the picker.");
  return popup;
}

export interface DatePopupProps extends Pick<PopoverProps, "open" | "defaultOpen"> {
  onOpenChange?: PopoverProps["onOpenChange"] | undefined;
  /** From useFormReset: it finds the form through the field. */
  resetRef: Ref<HTMLElement>;
  /** Counts the resets. Each closes the popup. */
  resets: number;
  /** Closes the popup, as there is nothing left to do in it. */
  disabled?: boolean | undefined;
  children?: ReactNode | undefined;
}

const isWithin = (element: Element | null, target: EventTarget | null) =>
  target instanceof Node && Boolean(element?.contains(target));

export function DatePopup({
  open: ownOpen,
  defaultOpen = false,
  onOpenChange,
  resetRef,
  resets,
  disabled = false,
  children,
}: DatePopupProps) {
  const [kept, setKept] = useState(defaultOpen);
  const open = ownOpen ?? kept;
  const frame = useRef<HTMLElement | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const button = useRef<HTMLButtonElement | null>(null);
  const isByArrow = useRef(false);
  const actions = useRef<BasePopover.Root.Actions | null>(null);
  const frameRef = useMergedRefs<HTMLElement>(frame, resetRef);
  const close = useStableCallback(() => actions.current?.close());
  const setByArrow = useStableCallback((next: boolean) => {
    isByArrow.current = next;
  });
  useEffect(() => {
    if (resets > 0) close();
  }, [resets, close]);
  useEffect(() => {
    if (disabled) close();
  }, [disabled, close]);

  const context = useMemo(
    () => ({ open, close, frame, frameRef, popup, button, isByArrow, setByArrow }),
    [open, close, frameRef, setByArrow],
  );
  return (
    <DatePopupContext.Provider value={context}>
      <Popover
        open={open}
        actionsRef={actions}
        onOpenChange={(next, details) => {
          const { event, reason } = details;
          const target =
            reason === "outside-press"
              ? event.target
              : reason === "focus-out"
                ? (event as globalThis.FocusEvent).relatedTarget
                : null;
          // One may go on typing while the calendar is open: it follows.
          if (!next && isWithin(frame.current, target)) {
            details.cancel();
            return;
          }
          onOpenChange?.(next, details);
          if (!details.isCanceled) setKept(next);
        }}
        onOpenChangeComplete={(isOpen) => {
          if (isOpen) return;
          // The field was told nothing of the focus while the popup had it. If it doesn't come back, the
          // field is left now, and may say what is wrong. The focus moves right after this.
          setTimeout(() => {
            const field = frame.current;
            if (!field) return;
            const { activeElement } = field.getRootNode() as Document | ShadowRoot;
            if (!field.contains(activeElement)) {
              field.dispatchEvent(new globalThis.FocusEvent("focusout", { bubbles: true }));
            }
          });
        }}
      >
        {children}
      </Popover>
    </DatePopupContext.Provider>
  );
}

/** The day that is chosen, or today: where the focus begins in the popup. */
const startOf = (popup: HTMLElement | null) =>
  popup?.querySelector<HTMLElement>("[data-slot=calendar-day][tabindex='0']") ?? null;

/** For the frame of the field: Alt and the arrow open the popup, and going into it isn't leaving. */
export function useDatePopupFrame() {
  const { open, close, frame, frameRef, popup, button } = useDatePopup();
  return {
    ref: frameRef,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (open && event.key === "Tab" && !event.defaultPrevented) {
        // Base UI puts guards round its button while the popup is open, and they send Tab back.
        const stops = tabbableIn(event.currentTarget).filter(
          (stop) => !stop.hasAttribute("data-base-ui-focus-guard"),
        );
        const at = stops.indexOf(event.target as HTMLElement);
        const next = event.shiftKey ? stops[at - 1] : (stops[at + 1] ?? startOf(popup.current));
        if (at < 0 || !next) return;
        event.preventDefault();
        next.focus();
        return;
      }
      if (event.key !== "ArrowDown" || !event.altKey || event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      if (!open) button.current?.click();
    },
    onFocusCapture: (event: FocusEvent<HTMLElement>) => {
      const { target, relatedTarget } = event;
      if (!target.hasAttribute("data-base-ui-focus-guard")) return;
      if (isWithin(frame.current, relatedTarget) || isWithin(popup.current, relatedTarget)) return;
      // Tab comes from elsewhere while the popup is open. The guard would send it back there.
      event.stopPropagation();
      (startOf(popup.current) ?? button.current)?.focus();
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!open) return;
      // Before the field's own handler, which mergeProps runs after this one.
      (
        event as FocusEvent<HTMLElement> & { preventBaseUIHandler?: () => void }
      ).preventBaseUIHandler?.();
      const { relatedTarget } = event;
      const isElsewhere =
        relatedTarget !== null &&
        !isWithin(frame.current, relatedTarget) &&
        !isWithin(popup.current, relatedTarget) &&
        !relatedTarget.hasAttribute("data-base-ui-focus-guard");
      if (isElsewhere) close();
    },
  };
}

/** While the popup is open, the ring stays round the field that it belongs to. */
export const openFrameClasses = [
  "has-[[data-popup-open]]:border-ring has-[[data-popup-open]]:ring-(length:--glowyx-ring-width,3px) has-[[data-popup-open]]:ring-ring",
  "data-invalid:has-[[data-popup-open]]:border-destructive data-invalid:has-[[data-popup-open]]:ring-destructive",
  "forced-colors:has-[[data-popup-open]]:outline-2 forced-colors:has-[[data-popup-open]]:outline-[Highlight]",
].join(" ");

const buttonClasses = {
  base: [
    "-me-1 inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground",
    "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
    "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
    "data-popup-open:bg-(--field-hover,--theme(--color-muted)) data-popup-open:text-foreground",
    "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    "disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ].join(" "),
  size: { sm: "size-6", md: "size-7", lg: "size-7" } satisfies Record<FieldSize, string>,
};

interface DatePopupButtonProps extends PopoverTriggerProps {
  size?: FieldSize | undefined;
}

/** The calendar at the end of a field one types in. */
export function DatePopupButton({ size = "md", disabled, ...props }: DatePopupButtonProps) {
  const { button } = useDatePopup();
  const isFieldDisabled = useContext(DateFieldDisabledContext);
  return (
    <PopoverTrigger
      ref={button}
      disabled={disabled || isFieldDisabled}
      className={cn(buttonClasses.base, buttonClasses.size[size])}
      {...props}
    >
      <CalendarIcon aria-hidden="true" />
    </PopoverTrigger>
  );
}

export interface DatePopupTriggerProps
  extends Omit<FieldTriggerProps, "showClear" | "clearLabel" | "invalid" | "popup"> {
  /** From useFieldGroup: the form's side of it. */
  group: Pick<
    UseFieldGroupReturn<FieldGroupList>,
    "rootProps" | "inputProps" | "disabled" | "invalid"
  >;
  /** What is chosen, in words. `children` stand in its place. */
  text?: ReactNode | undefined;
  /** Its name where no Field and no `aria-label` gives it one. */
  label: string;
  clearable?: boolean | undefined;
  clearLabel: string;
}

/** A field that is all button. `className` goes to its frame, every other prop to the button. */
export const DatePopupTrigger = forwardRef<HTMLButtonElement, DatePopupTriggerProps>(
  function DatePopupTrigger(
    {
      group,
      text,
      label,
      clearable = false,
      icon = <CalendarIcon />,
      readOnly,
      className,
      "aria-label": ownLabel,
      "aria-labelledby": ownLabelledBy,
      "aria-describedby": ownDescribedBy,
      children,
      ...props
    },
    ref,
  ) {
    const { button } = useDatePopup();
    const { ref: frameRef, ...frameProps } = useDatePopupFrame();
    const buttonRef = useMergedRefs<HTMLButtonElement>(button, ref);
    const {
      "aria-labelledby": fieldLabel,
      "aria-describedby": described,
      ...rootProps
    } = group.rootProps;
    const labelledBy = ownLabelledBy ?? (ownLabel ? undefined : fieldLabel);
    return (
      <div
        {...mergeProps<"div">(
          rootProps as ComponentPropsWithoutRef<"div">,
          // One button is no group.
          { role: undefined },
          frameProps,
        )}
        ref={frameRef}
        data-slot="date-popup-frame"
        className={cn("relative w-full min-w-0", className)}
      >
        <PopoverTrigger
          ref={buttonRef}
          disabled={group.disabled}
          render={(trigger) => (
            <FieldTrigger
              // Handlers of both run: somebody's own `onClick` doesn't keep the popup shut.
              {...(mergeProps<"button">(
                trigger as ComponentPropsWithoutRef<"button">,
                readOnly ? { onClickCapture: trigger.onClick } : {},
                props as ComponentPropsWithoutRef<"button">,
              ) as FieldTriggerProps)}
              icon={icon}
              readOnly={readOnly}
              invalid={group.invalid}
              showClear={clearable && !readOnly}
              aria-label={ownLabel ?? (labelledBy ? undefined : label)}
              aria-labelledby={labelledBy}
              aria-describedby={[described, ownDescribedBy].filter(Boolean).join(" ") || undefined}
            >
              {children ?? (
                // On a page that runs the other way "24 Dec 2026" would begin with its month.
                <FieldTriggerValue>
                  {text ? (
                    <bdi
                      data-slot="date-popup-text"
                      className="min-w-0 truncate"
                      suppressHydrationWarning
                    >
                      {text}
                    </bdi>
                  ) : null}
                </FieldTriggerValue>
              )}
            </FieldTrigger>
          )}
        />
        <FieldGroupInput {...group.inputProps} focusRef={button as RefObject<HTMLElement | null>} />
      </div>
    );
  },
);

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

export interface DatePopupContentProps extends PopoverContentProps {
  /** What a screen reader calls it. */
  label: string;
}

/** The panel. Its focus begins on the day that is chosen, or on today, and Tab goes round inside. */
export const DatePopupContent = forwardRef<HTMLDivElement, DatePopupContentProps>(
  function DatePopupContent(
    { label, className, children, onKeyDown, onKeyDownCapture, onPointerDownCapture, ...props },
    ref,
  ) {
    const { frame, popup, setByArrow } = useDatePopup();
    const popupRef = useMergedRefs<HTMLDivElement>(popup, ref);
    return (
      <PopoverContent
        ref={popupRef}
        align="start"
        anchor={frame}
        aria-label={props["aria-labelledby"] ? undefined : label}
        initialFocus={() => startOf(popup.current)}
        className={mergeClassName("w-auto gap-2 p-2", className)}
        onKeyDownCapture={(event) => {
          onKeyDownCapture?.(event);
          setByArrow(event.key.startsWith("Arrow"));
        }}
        onPointerDownCapture={(event) => {
          onPointerDownCapture?.(event);
          setByArrow(false);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          const { currentTarget: panel, key, shiftKey } = event;
          // Not Base UI's own trap, which hides the field from screen readers: one may type there.
          if (key !== "Tab" || event.defaultPrevented || event.altKey || event.ctrlKey) return;
          const target = event.target as HTMLElement;
          if (!panel.contains(target)) return;
          const stops = tabbableIn(panel);
          if (target !== (shiftKey ? stops[0] : stops.at(-1)) && target !== panel) return;
          event.preventDefault();
          (shiftKey ? stops.at(-1) : stops[0])?.focus();
        }}
        {...props}
      >
        {/* In a Field these controls would take its label, and be checked in the field's place. */}
        <BaseField.Root render={contentsOnly}>{children}</BaseField.Root>
      </PopoverContent>
    );
  },
);
