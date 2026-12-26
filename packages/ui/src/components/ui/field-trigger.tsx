"use client";

import { cn } from "cn";
import { ChevronDownIcon, XIcon } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { chipClasses } from "../../lib/chip-styles.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { fieldTriggerClasses } from "../../lib/field-trigger-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";

/** What a FieldTriggerValue takes from the trigger around it. */
const TriggerContext = createContext<{
  size: FieldSize;
  placeholder: ReactNode;
  /** The id of the placeholder. */
  hintId: string | undefined;
  /** Says that the placeholder is there. */
  setHinted: (hinted: boolean) => void;
}>({ size: "md", placeholder: undefined, hintId: undefined, setHinted: () => {} });

const isEmpty = (children: ReactNode): boolean =>
  children == null ||
  typeof children === "boolean" ||
  children === "" ||
  (Array.isArray(children) && children.every(isEmpty));

export interface FieldTriggerOwnProps {
  /** The height, as Button's: `sm` is 32px, `md` 40px and `lg` 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** What shows while FieldTriggerValue is empty. Screen readers read it as a hint, not as the value. */
  placeholder?: ReactNode | undefined;
  /** An icon before the value. Decoration, so it isn't read. */
  icon?: ReactNode | undefined;
  /** Where the value stands: at the start, or at the end for amounts. Default `"start"`. */
  align?: "start" | "end" | undefined;
  /** Shows a button that clears the value while there is one. Default `false`. */
  showClear?: boolean | undefined;
  /** Runs when the clear button is pressed. The value is yours to clear. */
  onClear?: (() => void) | undefined;
  /** Accessible name of the clear button, read before the field's own. Default `"Clear"`. */
  clearLabel?: string | undefined;
  /** What opens, for screen readers. Default `"dialog"`. */
  popup?: "dialog" | "listbox" | "tree" | "grid" | undefined;
  /** Tells screen readers that a value is needed. FormValue is what checks it. Default `false`. */
  required?: boolean | undefined;
  /** Opens nothing, but takes the focus and keeps its contrast. Default `false`. */
  readOnly?: boolean | undefined;
  /** Marks the value as wrong. Default `false`. */
  invalid?: boolean | undefined;
}

export interface FieldTriggerProps
  extends FieldTriggerOwnProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof FieldTriggerOwnProps> {}

/**
 * The closed look of a select, for a popup of your own: give it to a PopoverTrigger, a DialogTrigger
 * or a DrawerTrigger as `render`. It keeps no value. `className` styles the frame; every other prop
 * goes to the button.
 *
 * Name it with `aria-label`, or put a FormValue around it, which gives it the label of its Field and
 * the form its value.
 */
export const FieldTrigger = forwardRef<HTMLButtonElement, FieldTriggerProps>(function FieldTrigger(
  {
    size = "md",
    variant,
    placeholder,
    icon,
    align = "start",
    showClear = false,
    onClear,
    clearLabel = "Clear",
    popup,
    required,
    readOnly = false,
    disabled,
    invalid,
    className,
    children,
    onClick,
    onMouseDown,
    onPointerDown,
    onKeyDown,
    ...props
  },
  forwardedRef,
) {
  const inherited = useContext(FieldVariantContext);
  const trigger = useRef<HTMLButtonElement>(null);
  useImperativeHandle(forwardedRef, () => trigger.current as HTMLButtonElement, []);
  const ownId = useId();
  const id = props.id ?? ownId;
  const hintId = `${id}-hint`;
  const clearId = `${id}-clear`;
  const [hinted, setHinted] = useState(false);
  const context = useMemo(
    () => ({ size, placeholder, hintId, setHinted }),
    [size, placeholder, hintId],
  );

  const wrong = invalid || props["aria-invalid"] === true || props["aria-invalid"] === "true";
  const labelledBy = props["aria-labelledby"];
  const describedBy = [props["aria-describedby"], hinted && hintId].filter(Boolean).join(" ");
  return (
    <TriggerContext.Provider value={context}>
      <div
        data-slot="field-trigger-frame"
        data-disabled={disabled ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        data-invalid={wrong ? "" : undefined}
        className={cn(
          fieldTriggerClasses.frame,
          fieldClasses.height[size],
          fieldClasses.text[size],
          fieldVariants[variant ?? inherited],
          className,
        )}
      >
        <button
          type="button"
          role="combobox"
          data-slot="field-trigger"
          aria-expanded={false}
          {...props}
          ref={trigger}
          id={id}
          disabled={disabled}
          aria-haspopup={popup ?? props["aria-haspopup"] ?? "dialog"}
          aria-required={required || props["aria-required"] || undefined}
          aria-readonly={readOnly || undefined}
          aria-invalid={wrong || undefined}
          aria-describedby={describedBy || undefined}
          className={cn(fieldTriggerClasses.button, fieldTriggerClasses.padding[size])}
          // What the PopoverTrigger around it would open by. Read-only leaves them out.
          onClick={readOnly ? undefined : onClick}
          onMouseDown={readOnly ? undefined : onMouseDown}
          onPointerDown={readOnly ? undefined : onPointerDown}
          onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
            onKeyDown?.(event);
            if (event.key !== "ArrowDown" || event.defaultPrevented) return;
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            // The page would scroll.
            event.preventDefault();
            if (event.currentTarget.getAttribute("aria-expanded") !== "true")
              event.currentTarget.click();
          }}
        >
          {!isEmpty(icon) && (
            <span
              aria-hidden="true"
              data-slot="field-trigger-icon"
              className={cn(fieldTriggerClasses.icon, fieldTriggerClasses.iconSize[size])}
            >
              {icon}
            </span>
          )}
          <span
            data-slot="field-trigger-content"
            className={cn(
              "flex min-w-0 flex-1",
              // The second one is for a placeholder, and for words beside a picture.
              align === "end" && "text-end *:justify-end tabular-nums",
            )}
          >
            {children ?? <FieldTriggerValue />}
          </span>
          {showClear && (
            <span data-slot="field-trigger-place" className={fieldTriggerClasses.clearPlace} />
          )}
          <span
            data-slot="field-trigger-arrow"
            className={cn(fieldTriggerClasses.icon, fieldTriggerClasses.iconSize[size])}
          >
            <ChevronDownIcon aria-hidden="true" />
          </span>
        </button>
        {showClear && (
          <button
            type="button"
            id={clearId}
            data-slot="field-trigger-clear"
            // "Clear Theme": its own name and the field's.
            aria-label={[clearLabel, !labelledBy && props["aria-label"]].filter(Boolean).join(" ")}
            aria-labelledby={labelledBy && `${clearId} ${labelledBy}`}
            disabled={disabled}
            className={cn(
              fieldTriggerClasses.clear,
              fieldTriggerClasses.clearSize[size],
              // By CSS, so that it is right before a script runs. It keeps its place.
              "[:has(>[role=combobox]_[data-placeholder])>&]:invisible",
            )}
            onClick={() => {
              onClear?.();
              // It goes away with the value, and the focus would go with it.
              trigger.current?.focus();
            }}
          >
            <XIcon aria-hidden="true" />
          </button>
        )}
      </div>
    </TriggerContext.Provider>
  );
});

export interface FieldTriggerValueOwnProps {
  /** What is chosen, as small boxes in one row. Those that don't fit are counted at its end. */
  chips?: readonly string[] | undefined;
  /** What stands for the chips that don't fit. Default `(count) => "+3"`. */
  moreLabel?: ((count: number) => string) | undefined;
}

export interface FieldTriggerValueProps
  extends FieldTriggerValueOwnProps,
    HTMLAttributes<HTMLSpanElement> {}

/**
 * What is chosen: text, `chips`, or anything that isn't a control. Without any, the trigger's
 * placeholder shows.
 */
export const FieldTriggerValue = forwardRef<HTMLSpanElement, FieldTriggerValueProps>(
  function FieldTriggerValue(
    { chips = [], moreLabel = (count) => `+${count}`, className, children, ...props },
    ref,
  ) {
    const { placeholder, hintId, setHinted } = useContext(TriggerContext);
    const empty = chips.length === 0 && isEmpty(children);
    const hinted = empty && !isEmpty(placeholder);
    useIsomorphicLayoutEffect(() => {
      setHinted(hinted);
      return () => setHinted(false);
    }, [hinted, setHinted]);

    return (
      <span
        ref={ref}
        data-slot="field-trigger-value"
        data-placeholder={empty ? "" : undefined}
        className={cn(
          fieldTriggerClasses.value,
          empty && fieldTriggerClasses.placeholder,
          className,
        )}
        {...props}
      >
        {empty && hinted ? (
          // Not the value, so it is read as the button's description only.
          <span aria-hidden="true" id={hintId} data-slot="field-trigger-placeholder">
            {placeholder}
          </span>
        ) : chips.length > 0 ? (
          <Chips chips={chips} moreLabel={moreLabel} />
        ) : (
          children
        )}
      </span>
    );
  },
);

function Chips({
  chips,
  moreLabel,
}: Required<{ [Prop in "chips" | "moreLabel"]: NonNullable<FieldTriggerValueOwnProps[Prop]> }>) {
  const { size } = useContext(TriggerContext);
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({
    count: chips.length,
    // A field with chosen values never shows the number alone.
    priority: (index) => (index === 0 ? Number.POSITIVE_INFINITY : 0),
  });
  return (
    <>
      <span
        ref={ref}
        aria-hidden="true"
        data-slot="field-trigger-chips"
        className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden"
      >
        {chips.map((chip, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a text may be there twice, and a chip keeps nothing
            key={index}
            ref={itemRef(index)}
            data-slot="field-trigger-chip"
            className={cn(
              chipClasses.chip,
              chipClasses.tone.default,
              chipClasses.size[size],
              // Leaves room for the number beside a long first one, in a narrow field with large text too.
              "shrink-0 not-only:max-w-[min(70%,100%-2rem)]",
            )}
          >
            <span data-slot="field-trigger-chip-label" className={chipClasses.label}>
              {chip}
            </span>
          </span>
        ))}
        {hidden.size > 0 && (
          <span
            ref={moreRef}
            // Or a page from right to left writes "3+".
            dir="auto"
            data-slot="field-trigger-more"
            className="shrink-0 text-muted-foreground tabular-nums"
          >
            {moreLabel(hidden.size)}
          </span>
        )}
      </span>
      {/* All of them, whatever there is room for. */}
      <span data-slot="field-trigger-all" className="sr-only">
        {chips.join(", ")}
      </span>
    </>
  );
}
