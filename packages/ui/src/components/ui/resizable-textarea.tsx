"use client";

import { Input as BaseInput } from "@base-ui/react/input";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { usePointerDrag } from "../../hooks/use-pointer-drag.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { observeSize } from "../../lib/observe-size.js";

export interface ResizableTextareaRowsDetails {
  /** Dragged, changed with a key, or given back by a double click or Enter on the handle. */
  reason: "drag" | "keyboard" | "reset";
  event: Event;
}

export interface ResizableTextareaOwnProps {
  /** The fewest lines it shows, and how many it begins with. Default `3`. */
  minRows?: number | undefined;
  /** The most lines it shows before the text scrolls. Default `20`. */
  maxRows?: number | undefined;
  /**
   * How many lines it shows, when you keep that yourself. `null` leaves it to `minRows`, or with
   * `autoGrow` to the text.
   */
  rows?: number | null | undefined;
  /** How many lines it shows at first. Default `null`: `minRows`, or with `autoGrow` as the text needs. */
  defaultRows?: number | null | undefined;
  /** Called when somebody changes its height, and with `null` when they give the height back. */
  onRowsChange?: ((rows: number | null, details: ResizableTextareaRowsDetails) => void) | undefined;
  /** Whether it has a handle. Default `"vertical"`. */
  resize?: "vertical" | "none" | undefined;
  /** Grows with its text up to `maxRows`, until somebody uses the handle. Default `false`. */
  autoGrow?: boolean | undefined;
  /** Stands inside the frame above the text: a row of buttons. */
  toolbar?: ReactNode | undefined;
  /** Stands inside the frame below the text: a count, a button that sends. */
  footer?: ReactNode | undefined;
  /** The name of the handle for screen readers. Default `"Resize"`. */
  handleLabel?: string | undefined;
  /** The text and the room around it, as Input's. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Classes of the frame. All other props, `ref` too, go to the textarea. */
  className?: string | undefined;
  /** Styles of the frame. */
  style?: CSSProperties | undefined;
}

export type ResizableTextareaProps = Omit<
  ComponentPropsWithoutRef<"textarea">,
  keyof ResizableTextareaOwnProps | "children" | "cols"
> &
  Pick<BaseInput.Props, "onValueChange"> &
  ResizableTextareaOwnProps;

const frameClasses = [
  "group/resizable-textarea relative flex cursor-text flex-col",
  fieldClasses.box,
  fieldClasses.area,
  fieldClasses.frameStates,
  // The shared states ask for an input, which a textarea isn't.
  "has-[textarea:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[textarea:disabled]:opacity-50 has-[textarea:disabled]:[--field-edge:transparent]",
  "has-[textarea:disabled]:[&_[data-slot][data-disabled]]:opacity-100",
  "forced-colors:has-[textarea:disabled]:border-[GrayText] forced-colors:has-[textarea:disabled]:text-[GrayText] forced-colors:has-[textarea:disabled]:opacity-100",
  // The handle has a ring of its own. Two would leave open which of them has the focus.
  "[&:has([data-slot=resizable-textarea-handle]:focus-visible)]:ring-0",
];

const boxClasses = [
  "block w-full min-w-0 shrink-0 resize-none overflow-y-auto border-0 bg-transparent text-inherit",
  "pt-(--glowyx-resizable-textarea-top) pb-(--glowyx-resizable-textarea-bottom)",
  // In lines, so that it stays right when the size of the text changes. Never higher than most of the
  // window: the handle, and what stands below it in a dialog, has to stay within reach.
  "[--glowyx-resizable-textarea-pad:calc(var(--glowyx-resizable-textarea-top)+var(--glowyx-resizable-textarea-bottom))]",
  "min-h-[calc(var(--glowyx-resizable-textarea-min)*1lh+var(--glowyx-resizable-textarea-pad))]",
  "max-h-[min(calc(var(--glowyx-resizable-textarea-max)*1lh+var(--glowyx-resizable-textarea-pad)),80dvh)]",
  // On paper nobody can scroll.
  "print:field-sizing-content print:h-auto print:max-h-none",
  "focus-visible:outline-hidden disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
  fieldClasses.typing,
];

/**
 * Text that scrolls shows in the room below it as well. In front of the handle's strip or a footer,
 * the tips of a line would stand there cut off, so that room belongs to those.
 */
const tightClasses = "[--glowyx-resizable-textarea-bottom:0.125rem]";

const sizes: Record<FieldSize, { box: string; strip: string; footer: string }> = {
  sm: {
    box: "px-2.5 [--glowyx-resizable-textarea-top:0.375rem] [--glowyx-resizable-textarea-bottom:0.375rem]",
    strip: "px-1.5",
    footer: "pt-1",
  },
  md: {
    box: "px-3 [--glowyx-resizable-textarea-top:0.5rem] [--glowyx-resizable-textarea-bottom:0.5rem]",
    strip: "px-2",
    footer: "pt-1.5",
  },
  lg: {
    box: "px-4 [--glowyx-resizable-textarea-top:0.625rem] [--glowyx-resizable-textarea-bottom:0.625rem]",
    strip: "px-2.5",
    footer: "pt-2",
  },
};

const stripClasses =
  "flex min-w-0 flex-wrap items-center gap-1 text-muted-foreground text-sm wrap-anywhere";

const handleClasses = [
  // 24px high for a finger, half of it below the edge, and only the line can be seen.
  "group/handle absolute inset-x-0 -bottom-3 flex h-6 cursor-row-resize justify-center rounded-md pt-[5px] print:hidden",
  "focus-visible:outline-hidden",
];
const lineClasses = [
  "h-1 w-8 rounded-full bg-input transition-colors duration-150 motion-reduce:transition-none",
  "group-hover/handle:bg-[color-mix(in_oklab,var(--input)_50%,var(--foreground))]",
  "group-focus-visible/handle:bg-primary group-focus-visible/handle:ring-(length:--glowyx-ring-width,3px) group-focus-visible/handle:ring-ring",
  "group-data-dragging/handle:bg-primary",
  "forced-colors:bg-[ButtonText] forced-colors:group-hover/handle:bg-[Highlight] forced-colors:group-data-dragging/handle:bg-[Highlight]",
  "forced-colors:group-focus-visible/handle:bg-[Highlight] forced-colors:group-focus-visible/handle:outline-2 forced-colors:group-focus-visible/handle:outline-offset-2",
];

/** A press on these is meant for them. Anywhere else in the frame it is meant for the text. */
const interactive =
  "a,button,input,select,textarea,label,summary,[tabindex],[contenteditable]:not([contenteditable=false])";

/** A hand is never quite still: a move of less than this is a click. */
const STILL = 3;

/** Browsers that can't size a text box by its content yet have it measured. */
const sizesItself = () =>
  typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content") === true;

/** Gives the box the height of its text. */
function fit(box: HTMLTextAreaElement) {
  const frame = box.parentElement;
  // The frame keeps its height meanwhile, or a page that is scrolled to its end would jump up.
  if (frame) frame.style.minHeight = `${frame.offsetHeight}px`;
  box.style.height = "auto";
  const { scrollHeight } = box;
  if (scrollHeight > 0) box.style.height = `${scrollHeight}px`;
  if (frame) frame.style.minHeight = "";
}

/** The height of a line and of the room above and below the text, in px. */
function measure(box: HTMLTextAreaElement) {
  const style = getComputedStyle(box);
  const px = (value: string) => Number.parseFloat(value) || 0;
  return {
    line: px(style.lineHeight) || px(style.fontSize) * 1.5 || 20,
    padding: px(style.paddingTop) + px(style.paddingBottom),
  };
}

/**
 * A text box whose height people change with a handle: by mouse, finger or keys. It can grow with its
 * text as well, and hold a toolbar and a footer in its frame.
 */
export const ResizableTextarea = forwardRef<HTMLTextAreaElement, ResizableTextareaProps>(
  function ResizableTextarea(
    {
      minRows = 3,
      maxRows = 20,
      rows,
      defaultRows = null,
      onRowsChange,
      resize = "vertical",
      autoGrow = false,
      toolbar,
      footer,
      handleLabel = "Resize",
      size = "md",
      variant: ownVariant,
      className,
      style,
      id: ownId,
      onInput,
      ...props
    },
    forwardedRef,
  ) {
    const inherited = useContext(FieldVariantContext);
    const variant = ownVariant ?? inherited;
    const generatedId = useId();
    const id = ownId ?? generatedId;
    const box = useRef<HTMLTextAreaElement | null>(null);
    const ref = useMergedRefs<HTMLTextAreaElement>(box, forwardedRef);

    const min = Math.max(1, minRows);
    const max = Math.max(min, maxRows);
    const clamp = (value: number) => Math.min(max, Math.max(min, value));

    const [chosen, setChosen] = useControllableState<
      number | null,
      [details: ResizableTextareaRowsDetails]
    >({ value: rows, defaultValue: defaultRows, onValueChange: onRowsChange, name: "rows" });
    const grows = autoGrow && chosen === null;
    /** How many lines the text has made of it. */
    const [grown, setGrown] = useState(min);
    const now = clamp(chosen ?? (grows ? grown : min));

    // Everything can change the height it needs, a new `value` above all.
    useIsomorphicLayoutEffect(() => {
      if (!box.current || sizesItself()) return;
      if (grows) fit(box.current);
      else box.current.style.height = "";
    });
    useEffect(() => {
      const element = box.current;
      if (!element || !grows) return;
      let width: number | undefined;
      const stop = observeSize(element, (now) => {
        if (width !== undefined && width !== now.width && !sizesItself()) fit(element);
        width = now.width;
        const { line, padding } = measure(element);
        setGrown(Math.round((now.height - padding) / line));
      });
      // The browser empties the text only after the event has been through the page.
      const page = element.ownerDocument;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const onReset = (event: Event) => {
        if (event.target === element.form && !sizesItself()) timer = setTimeout(fit, 0, element);
      };
      page.addEventListener("reset", onReset);
      return () => {
        stop();
        clearTimeout(timer);
        page.removeEventListener("reset", onReset);
      };
    }, [grows]);

    /** As many lines as somebody asks for, but no more than the window has room for. */
    const allowed = (element: HTMLTextAreaElement, wanted: number) => {
      const { line, padding } = measure(element);
      const room = Math.floor((window.innerHeight * 0.8 - padding) / line);
      return clamp(Math.min(Math.round(wanted), room));
    };
    const giveBack = (event: Event) => {
      // Back to the text's own height, or to the one it began with.
      setChosen(autoGrow ? null : defaultRows, { reason: "reset", event });
    };

    /** Where a drag began, and what there was to go back to. */
    const drag = useRef({ y: 0, rows: 0, before: chosen, moved: false });
    const dragProps = usePointerDrag({
      axis: "y",
      onStart: ({ event }) => {
        drag.current = { y: event.clientY, rows: now, before: chosen, moved: false };
      },
      onMove: ({ event }) => {
        const held = drag.current;
        const way = event.clientY - held.y;
        if (!box.current || (!held.moved && Math.abs(way) < STILL)) return;
        held.moved = true;
        const next = allowed(box.current, held.rows + way / measure(box.current).line);
        // A small move doesn't take the height away from the text.
        if (next !== held.rows || chosen !== held.before)
          setChosen(next, { reason: "drag", event });
      },
      onEnd: ({ canceled, event }) => {
        if (canceled && drag.current.moved) {
          setChosen(drag.current.before, { reason: "drag", event });
        }
      },
    });

    const onHandleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
      if (!box.current || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Enter") {
        event.preventDefault();
        giveBack(event.nativeEvent);
        return;
      }
      const far = event.shiftKey ? 5 : 1;
      const wanted = {
        ArrowUp: now - far,
        ArrowDown: now + far,
        PageUp: now - 5,
        PageDown: now + 5,
        Home: min,
        End: max,
      }[event.key];
      if (wanted === undefined) return;
      event.preventDefault();
      const next = allowed(box.current, wanted);
      if (next !== now) setChosen(next, { reason: "keyboard", event: event.nativeEvent });
    };

    /** A press on the frame, or on a text in the footer, is meant for the text. */
    const onFrameMouseDown = (event: MouseEvent<HTMLElement>) => {
      const frame = event.currentTarget;
      const target = event.target as Element;
      if (event.button !== 0 || !frame.contains(target)) return;
      const taken = target.closest(interactive);
      if ((taken && taken !== frame && frame.contains(taken)) || box.current?.disabled) return;
      event.preventDefault();
      box.current?.focus();
    };

    const hasToolbar = toolbar != null && toolbar !== false;
    const hasFooter = footer != null && footer !== false;
    const strip = cn(stripClasses, sizes[size].strip);
    const draw = (control: ComponentPropsWithoutRef<"textarea">, disabled: boolean) => (
      // biome-ignore lint/a11y/noStaticElementInteractions: the mouse finds the text more easily; keys go to the text itself
      <div
        data-slot="resizable-textarea"
        data-size={size}
        data-variant={variant}
        data-disabled={disabled ? "" : undefined}
        data-readonly={props.readOnly ? "" : undefined}
        className={cn(
          frameClasses,
          fieldVariants[variant],
          "rounded-(--glowyx-resizable-textarea-radius,var(--glowyx-radius-field,--theme(--radius-md)))",
          // The handle's own strip, so that no line of the text runs under it.
          resize === "vertical" && "pb-3 print:pb-0",
          className,
        )}
        style={style}
        onMouseDown={onFrameMouseDown}
      >
        {hasToolbar && (
          <div
            data-slot="resizable-textarea-toolbar"
            aria-disabled={disabled || undefined}
            className={cn(strip, "pt-1.5")}
          >
            {toolbar}
          </div>
        )}
        <textarea {...control} />
        {hasFooter && (
          <div
            data-slot="resizable-textarea-footer"
            aria-disabled={disabled || undefined}
            className={cn(strip, sizes[size].footer, resize === "none" && "pb-1.5")}
          >
            {footer}
          </div>
        )}
        {resize === "vertical" && (
          // biome-ignore lint/a11y/useSemanticElements: an hr has no value and takes no focus
          <div
            {...dragProps}
            data-slot="resizable-textarea-handle"
            role="separator"
            tabIndex={0}
            aria-label={handleLabel}
            aria-orientation="horizontal"
            aria-valuenow={now}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-controls={id}
            className={cn(handleClasses)}
            // Somebody who is typing keeps their place in the text.
            onMouseDown={(event) => event.preventDefault()}
            onDoubleClick={(event) => giveBack(event.nativeEvent)}
            onKeyDown={onHandleKeyDown}
          >
            <span data-slot="resizable-textarea-line" className={cn(lineClasses)} />
          </div>
        )}
      </div>
    );

    return (
      <BaseInput
        // Base UI types the ref for an input; the element rendered here is a textarea.
        ref={ref as Ref<HTMLInputElement>}
        data-slot="resizable-textarea-input"
        data-auto-grow={grows ? "" : undefined}
        className={cn(
          boxClasses,
          fieldClasses.text[size],
          sizes[size].box,
          grows
            ? "field-sizing-content"
            : "h-[calc(var(--glowyx-resizable-textarea-rows)*1lh+var(--glowyx-resizable-textarea-pad))]",
          (resize === "vertical" || hasFooter) && tightClasses,
        )}
        {...(props as BaseInput.Props)}
        id={id}
        style={
          {
            "--glowyx-resizable-textarea-min": min,
            "--glowyx-resizable-textarea-max": max,
            "--glowyx-resizable-textarea-rows": now,
          } as CSSProperties
        }
        onInput={(event) => {
          onInput?.(event as unknown as Parameters<NonNullable<typeof onInput>>[0]);
          if (grows && box.current && !sizesItself()) fit(box.current);
        }}
        // Around the text box, since only here is it known whether a Field disables it.
        render={(control, { disabled }) =>
          draw({ ...(control as ComponentPropsWithoutRef<"textarea">), rows: now }, disabled)
        }
      />
    );
  },
);
