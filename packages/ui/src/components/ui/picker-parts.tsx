"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import type { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import {
  createContext,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  FieldGroupInput,
  type FieldGroupValue,
  type UseFieldGroupOptions,
  useFieldGroup,
} from "../../hooks/use-field-group.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { FieldTrigger, type FieldTriggerProps, FieldTriggerValue } from "./field-trigger.js";
import { PopoverContent, type PopoverContentProps, PopoverTrigger } from "./popover.js";

/** A ref that is written here, not by React alone. */
interface Box<Element> {
  current: Element | null;
}

interface PickerParts {
  /** The field, or the box around the trigger. A press in it isn't one outside. */
  frame: Box<HTMLElement>;
  /** What the popup stands at. */
  anchor: Box<HTMLElement>;
  panel: Box<HTMLDivElement>;
  close: () => void;
  /** The form has been reset. */
  restart: () => void;
}

type OnOpenChange = NonNullable<BasePopover.Root.Props["onOpenChange"]>;

export interface UsePickerOptions<Value> {
  value: Value | undefined;
  defaultValue: Value;
  onValueChange: ((value: Value) => void) | undefined;
  onOpenChange: OnOpenChange | undefined;
  /** Whether two values say the same. */
  same?: ((a: Value, b: Value) => boolean) | undefined;
}

const PartsContext = createContext<PickerParts | null>(null);

/** Around what is in a picker's Popover: its field or trigger, and its content. */
export const PickerPartsProvider = PartsContext.Provider;

function useParts(): PickerParts {
  const parts = useContext(PartsContext);
  if (!parts) throw new Error("Glowyx UI: the parts of a picker must be inside it.");
  return parts;
}

/** The value of a picker, and what its field and its popup have to know of each other. */
export function usePicker<Value>(options: UsePickerOptions<Value>) {
  const { defaultValue, onValueChange, onOpenChange, same = Object.is } = options;
  const [resets, setResets] = useState(0);
  const [value, setOwn] = useResetValue(resets, options.value, defaultValue, same);
  const actions = useRef<BasePopover.Root.Actions | null>(null);
  const frame = useRef<HTMLElement | null>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);

  const close = () => {
    // Not while it closes already: the owner would hear of it twice.
    if (panel.current?.hasAttribute("data-open")) actions.current?.close();
  };
  const parts: PickerParts = {
    frame,
    anchor,
    panel,
    close,
    restart: () => {
      setResets((count) => count + 1);
      close();
    },
  };
  const changeOpen: OnOpenChange = (open, details) => {
    const { reason, event } = details;
    let target: EventTarget | null = null;
    if (reason === "outside-press") target = event.target;
    if (reason === "focus-out") target = (event as globalThis.FocusEvent).relatedTarget;
    // One goes on typing in the field while the popup shows where that leads.
    if (!open && target instanceof Node && frame.current?.contains(target)) details.cancel();
    else onOpenChange?.(open, details);
  };
  return {
    value,
    setValue: (next: Value) => {
      if (same(value, next)) return;
      setOwn(next);
      onValueChange?.(next);
    },
    parts,
    popoverProps: { actionsRef: actions, onOpenChange: changeOpen },
  };
}

type FrameBlur = FocusEvent<HTMLElement> & { preventBaseUIHandler?: () => void };

/** What the frame does when the focus leaves it. */
function useLeave({ panel, close }: PickerParts) {
  return (event: FrameBlur) => {
    const { currentTarget, relatedTarget, target } = event;
    // To its own popup is no departure: a Field would complain before anybody could choose.
    if (panel.current?.contains(relatedTarget)) event.preventBaseUIHandler?.();
    else if (relatedTarget && target !== currentTarget && !currentTarget.contains(relatedTarget))
      close();
  };
}

/**
 * What a DateField or a TimeField in a picker takes: `ref` and the handlers. Alt and Arrow Down open
 * the popup.
 */
export function usePickerField(forwardedRef: ForwardedRef<HTMLDivElement>) {
  const parts = useParts();
  const { frame, anchor, restart } = parts;
  const { key: resets, ref: resetRef } = useFormReset<HTMLDivElement>();
  const ref = useMergedRefs(
    forwardedRef,
    resetRef,
    frame as RefObject<HTMLDivElement>,
    anchor as RefObject<HTMLDivElement>,
  );
  useRestart(resets, restart);
  return {
    ref,
    onBlur: useLeave(parts),
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowDown" || !event.altKey || event.nativeEvent.isComposing) return;
      event.preventDefault();
      const opener = event.currentTarget.querySelector<HTMLElement>("[data-picker-opener]");
      if (opener?.getAttribute("aria-expanded") !== "true") opener?.click();
    },
  };
}

function useRestart(resets: number, restart: () => void) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: only another reset starts it again
  useEffect(() => {
    if (resets > 0) restart();
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [resets]);
}

export interface PickerOpenerProps {
  slot: string;
  label: string;
  size: FieldSize;
  disabled: boolean;
  children: ReactNode;
}

const openerSize: Record<FieldSize, string> = { sm: "size-6", md: "-me-1 size-7", lg: "size-8" };

/** The button at the end of a field that opens the popup. */
export function PickerOpener({ slot, label, size, disabled, children }: PickerOpenerProps) {
  const button = useRef<HTMLButtonElement>(null);
  const [isFieldOff, setIsFieldOff] = useState(false);
  // Only the frame hears whether the Field around it is disabled.
  useIsomorphicLayoutEffect(() => {
    const frame = button.current?.closest("[data-date-segments]");
    if (!frame) return;
    const read = () => setIsFieldOff(frame.hasAttribute("data-disabled"));
    read();
    const observer = new MutationObserver(read);
    observer.observe(frame, { attributeFilter: ["data-disabled"] });
    return () => observer.disconnect();
  }, []);
  return (
    <PopoverTrigger
      ref={button}
      type="button"
      data-slot={slot}
      data-picker-opener=""
      aria-label={label}
      disabled={disabled || isFieldOff}
      className={cn(
        "inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-sm text-muted-foreground",
        "transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
        "hover:not-disabled:bg-(--field-hover,--theme(--color-muted)) hover:not-disabled:text-foreground data-popup-open:text-foreground",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
        openerSize[size],
      )}
      suppressHydrationWarning
    >
      {children}
    </PopoverTrigger>
  );
}

/** What a picker's trigger tells its form. */
export type PickerForm = Pick<
  UseFieldGroupOptions<FieldGroupValue>,
  "required" | "disabled" | "readOnly" | "invalid" | "form"
> & { name?: string | readonly string[] | undefined };

/** The props that people may give the trigger of a picker. */
export type PickerTriggerProps = Omit<
  FieldTriggerProps,
  | "align"
  | "clearLabel"
  | "disabled"
  | "form"
  | "invalid"
  | "name"
  | "onClear"
  | "popup"
  | "readOnly"
  | "required"
  | "showClear"
  | "value"
> & {
  /** Shows a button that empties it while there is a value. Default `false`. */
  clearable?: boolean | undefined;
};

interface PickerFieldTriggerProps extends PickerTriggerProps {
  slot: string;
  control: PickerForm;
  value: FieldGroupValue;
  /** The value in words. Empty shows the placeholder. */
  text: string;
  clearLabel: string;
  onClear: () => void;
}

/** A button that looks like a select and shows the value. It is one control of its Field and form. */
export const PickerFieldTrigger = forwardRef<HTMLButtonElement, PickerFieldTriggerProps>(
  function PickerFieldTrigger(
    {
      slot,
      control,
      value,
      text,
      clearLabel,
      onClear,
      clearable = false,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const parts = useParts();
    const { frame, anchor, restart, close } = parts;
    const ref = useMergedRefs(forwardedRef, anchor as RefObject<HTMLButtonElement>);
    const group = useFieldGroup({
      ...(control as UseFieldGroupOptions),
      value: value as string | null,
    });
    useRestart(group.resets, restart);
    // The button has the name and the hint: a group of one would only be read twice.
    const {
      // eslint-disable-next-line -- it is only kept out of the rest
      role: _,
      "aria-labelledby": labelledBy,
      "aria-describedby": describedBy,
      ...rootProps
    } = group.rootProps;
    const described = [describedBy, props["aria-describedby"]].filter(Boolean).join(" ");
    return (
      <div
        {...mergeProps<"div">(rootProps, { onBlur: useLeave(parts) })}
        ref={frame as RefObject<HTMLDivElement>}
        data-slot={slot}
        className={cn("relative w-full min-w-0", className)}
      >
        <PopoverTrigger
          ref={ref}
          disabled={group.disabled}
          render={
            <FieldTrigger
              {...(!props["aria-label"] && { "aria-labelledby": labelledBy })}
              {...props}
              aria-describedby={described || undefined}
              data-field-group-part=""
              required={group.partProps["aria-required"]}
              readOnly={control.readOnly}
              invalid={group.invalid}
              showClear={clearable}
              clearLabel={clearLabel}
              onClear={() => {
                onClear();
                close();
              }}
            >
              {children ?? (
                // By its own direction, or an English value in an Arabic page is cut off at its start.
                <FieldTriggerValue>
                  {text && (
                    <span dir="auto" data-slot={`${slot}-value`} suppressHydrationWarning>
                      {text}
                    </span>
                  )}
                </FieldTriggerValue>
              )}
            </FieldTrigger>
          }
        />
        <FieldGroupInput {...group.inputProps} />
      </div>
    );
  },
);

/** The popup. The focus goes to what has `data-picker-start`. */
export const PickerContent = forwardRef<HTMLDivElement, PopoverContentProps>(function PickerContent(
  { onBlur, ...props },
  forwardedRef,
) {
  const { anchor, frame, panel } = useParts();
  const ref = useMergedRefs(forwardedRef, panel);
  return (
    <PopoverContent
      ref={ref}
      anchor={anchor as RefObject<HTMLElement>}
      align="start"
      initialFocus={() =>
        panel.current?.querySelector<HTMLElement>("[data-picker-start]") ?? panel.current ?? true
      }
      onBlur={(event) => {
        onBlur?.(event);
        const { currentTarget, relatedTarget } = event;
        const isElsewhere =
          relatedTarget &&
          !currentTarget.contains(relatedTarget) &&
          !frame.current?.contains(relatedTarget);
        // It left the field when it came here, and only now it is gone: the Field may check.
        if (isElsewhere) {
          frame.current?.dispatchEvent(
            new window.FocusEvent("focusout", { bubbles: true, relatedTarget }),
          );
        }
      }}
      {...props}
    />
  );
});
