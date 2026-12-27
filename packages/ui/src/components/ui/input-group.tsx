"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Input as BaseInput } from "@base-ui/react/input";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type MouseEvent,
  type Ref,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { focusInBar } from "../../lib/focus-in-bar.js";
import { InputGroupContext, type InputGroupValue } from "../../lib/input-group-context.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button } from "./button.js";

const frameClasses = [
  // relative holds hidden text, or it would escape a box that scrolls.
  "relative flex flex-wrap items-center gap-x-(--glowyx-input-group-gap,--spacing(2)) px-(--glowyx-input-group-inset) has-[>textarea]:items-start",
  fieldClasses.box,
  fieldClasses.frameStates,
  // The shared states ask for an input, which a textarea isn't.
  "has-[>textarea:disabled]:cursor-(--glowyx-cursor-disabled,not-allowed) has-[>textarea:disabled]:opacity-50",
  "has-[>textarea:disabled]:[--field-edge:transparent] has-[>textarea:disabled]:[&_[data-slot][data-disabled]]:opacity-100",
  "forced-colors:has-[>textarea:disabled]:border-[GrayText] forced-colors:has-[>textarea:disabled]:text-[GrayText] forced-colors:has-[>textarea:disabled]:opacity-100",
  // The browser colours only the input when it fills it in. The frame takes a colour of its own then.
  "has-[>:autofill]:[--field-bg:color-mix(in_oklab,var(--primary)_12%,var(--background))]",
];

/** How far text stands from the frame, and how far a button does: as far as from its top and bottom. */
const frameSizes: Record<FieldSize, string> = {
  sm: "[--glowyx-input-group-inset:0.625rem] [--glowyx-input-group-edge:min(3px,(var(--glowyx-control-sm,--spacing(8))_-_2px_-_--spacing(6))/2)]",
  md: "[--glowyx-input-group-inset:0.75rem] [--glowyx-input-group-edge:min(5px,(var(--glowyx-control-md,--spacing(10))_-_2px_-_--spacing(7))/2)]",
  lg: "[--glowyx-input-group-inset:1rem] [--glowyx-input-group-edge:min(5px,(var(--glowyx-control-lg,--spacing(11))_-_2px_-_--spacing(8))/2)]",
};

// The input asks for its smallest width and grows from there. So when the parts beside it leave less,
// the row wraps and they stand above or below it, and it is never two letters wide.
const controlClasses = [
  "min-w-[max(6rem,33%)] flex-[1_1_max(6rem,33%)] border-0 bg-transparent p-0 text-[length:inherit] text-inherit leading-[inherit] outline-none",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
  // Leaves the browser's own colour behind the letters only, where their fill covers it.
  "autofill:bg-clip-text autofill:[-webkit-text-fill-color:var(--foreground)]",
  fieldClasses.typing,
];

/** Button's heights less the frame's two borders, so that the frame is as high as an Input. */
const rowHeights: Record<FieldSize, { input: string; textarea: string; addon: string }> = {
  sm: {
    input: "h-[calc(var(--glowyx-control-sm,--spacing(8))-2px)]",
    textarea: "py-[5px]",
    addon: "min-h-[calc(var(--glowyx-control-sm,--spacing(8))-2px)]",
  },
  md: {
    input: "h-[calc(var(--glowyx-control-md,--spacing(10))-2px)]",
    textarea: "py-[9px]",
    addon: "min-h-[calc(var(--glowyx-control-md,--spacing(10))-2px)]",
  },
  lg: {
    input: "h-[calc(var(--glowyx-control-lg,--spacing(11))-2px)]",
    textarea: "py-[9px]",
    addon: "min-h-[calc(var(--glowyx-control-lg,--spacing(11))-2px)]",
  },
};

/** What answers a press by itself. */
const interactive =
  "a,button,input,select,textarea,label,summary,[tabindex],[contenteditable]:not([contenteditable=false])";

/** A press on an icon, a text or the frame itself is meant for the input. */
function pressReachesInput(event: MouseEvent<HTMLElement>) {
  const group = event.currentTarget;
  const target = event.target as Element;
  // React also brings the presses in a list that a part has opened, which is elsewhere on the page.
  if (event.button !== 0 || !group.contains(target)) return;
  const taken = target.closest(interactive);
  if (taken && taken !== group && group.contains(taken)) return;
  const control = group.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    ":scope > :is(input,textarea)",
  );
  if (!control || control.disabled) return;
  // Or the press would take the focus away again.
  event.preventDefault();
  // Somebody who is typing keeps their place.
  if ((group.getRootNode() as Document | ShadowRoot).activeElement === control) return;
  focusInBar(control);
  const align = target.closest<HTMLElement>("[data-align]")?.dataset.align;
  const at = align === "start" || align === "top" ? 0 : control.value.length;
  try {
    control.setSelectionRange(at, at);
  } catch {
    // An input for numbers or email addresses has no caret that a script can move.
  }
}

export interface InputGroupOwnProps {
  /** The height and the text of all parts, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Takes the input and every button out of use. A disabled Field does it too. Default `false`. */
  disabled?: boolean | undefined;
  /**
   * The input can be read and copied but not changed. Its buttons are disabled, but for those with
   * `keepEnabled`. Default `false`.
   */
  readOnly?: boolean | undefined;
}

export type InputGroupProps = PartProps<"div"> & InputGroupOwnProps;

const free = { disabled: false, readOnly: false };

/**
 * One frame around an InputGroupInput or InputGroupTextarea and what stands beside it. `className`
 * styles the frame.
 */
export const InputGroup = forwardRef<HTMLElement, InputGroupProps>(function InputGroup(
  { size = "md", variant: variantProp, disabled = false, readOnly = false, ...props },
  ref,
) {
  const inherited = useContext(FieldVariantContext);
  const variant = variantProp ?? inherited;
  const [said, setSaid] = useState(free);
  const [descriptions, setDescriptions] = useState<readonly string[]>([]);

  const report = useCallback((state: InputGroupValue["now"]) => setSaid(state), []);
  const describe = useCallback((id: string) => {
    setDescriptions((ids) => [...ids, id]);
    return () => setDescriptions((ids) => ids.filter((each) => each !== id));
  }, []);
  const now = useMemo(
    () => ({ disabled: disabled || said.disabled, readOnly: readOnly || said.readOnly }),
    [disabled, readOnly, said],
  );
  const context = useMemo(
    () => ({ size, own: { disabled, readOnly }, now, descriptions, describe, report }),
    [size, disabled, readOnly, now, descriptions, describe, report],
  );
  return (
    <InputGroupContext.Provider value={context}>
      {usePart(
        "div",
        "input-group",
        cn(
          frameClasses,
          frameSizes[size],
          fieldClasses.text[size],
          fieldVariants[variant],
          "rounded-(--glowyx-input-group-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md))))",
        ),
        props,
        ref,
        {
          "data-size": size,
          "data-variant": variant,
          "data-disabled": now.disabled ? "" : undefined,
          "data-readonly": now.readOnly ? "" : undefined,
          onMouseDown: pressReachesInput,
        },
      )}
    </InputGroupContext.Provider>
  );
});

interface ControlProps extends Omit<ComponentPropsWithoutRef<"input">, "className"> {
  tag: "input" | "textarea";
  className?: string | undefined;
  own: BaseInput.Props["render"];
  state: BaseInput.State;
}

/** The element itself. It stands under Base UI's, where the Field's state and descriptions are known. */
const Control = forwardRef<HTMLElement, ControlProps>(function Control(
  { tag, own, state, disabled = false, readOnly = false, ...props },
  ref,
) {
  const { descriptions, report } = useContext(InputGroupContext);
  useEffect(() => report({ disabled, readOnly }), [disabled, readOnly, report]);
  const describedBy = [...descriptions, props["aria-describedby"]].filter(Boolean).join(" ");
  return useRender({
    defaultTagName: tag,
    render: own as useRender.RenderProp<Record<string, unknown>>,
    ref,
    state: { ...state },
    props: { ...props, disabled, readOnly, "aria-describedby": describedBy || undefined },
  });
});

/** Every prop of Input but `size` and `variant`, which are the group's. */
export type InputGroupInputProps = Omit<BaseInput.Props, "size">;

export const InputGroupInput = forwardRef<HTMLInputElement, InputGroupInputProps>(
  function InputGroupInput({ className, disabled, readOnly, render, ...props }, ref) {
    const { size, own } = useContext(InputGroupContext);
    return (
      <BaseInput
        ref={ref}
        data-slot="input-group-input"
        disabled={own.disabled || disabled}
        readOnly={own.readOnly || readOnly}
        className={mergeClassName(
          cn(controlClasses, rowHeights[size].input, "text-ellipsis"),
          className,
        )}
        render={(control, state) => (
          <Control {...(control as ControlProps)} tag="input" own={render} state={state} />
        )}
        {...props}
      />
    );
  },
);

interface InputGroupTextareaOwnProps {
  /** Grows with its content instead of scrolling, where the browser supports CSS field-sizing. Default `false`. */
  autoGrow?: boolean | undefined;
}

/** Every prop of Textarea but `variant`, which is the group's. */
export type InputGroupTextareaProps = Omit<ComponentPropsWithoutRef<"textarea">, "className"> &
  Pick<BaseInput.Props, "className" | "render" | "onValueChange"> &
  InputGroupTextareaOwnProps;

export const InputGroupTextarea = forwardRef<HTMLTextAreaElement, InputGroupTextareaProps>(
  function InputGroupTextarea(
    { className, autoGrow = false, disabled, readOnly, render, ...props },
    ref,
  ) {
    const { size, own } = useContext(InputGroupContext);
    return (
      <BaseInput
        // Base UI types the ref for an input; the element rendered here is a textarea.
        ref={ref as Ref<HTMLInputElement>}
        data-slot="input-group-textarea"
        data-auto-grow={autoGrow ? "" : undefined}
        disabled={own.disabled || disabled}
        readOnly={own.readOnly || readOnly}
        className={mergeClassName(
          cn(
            controlClasses,
            rowHeights[size].textarea,
            "min-h-20 resize-y",
            autoGrow && "field-sizing-content",
          ),
          className,
        )}
        render={(control, state) => (
          <Control {...(control as ControlProps)} tag="textarea" own={render} state={state} />
        )}
        {...(props as BaseInput.Props)}
      />
    );
  },
);

const addonClasses = [
  "flex min-w-0 shrink-0 cursor-text select-none items-center gap-1.5 text-muted-foreground wrap-anywhere",
  "[[data-disabled]>&]:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:[[data-disabled]>&]:text-[GrayText]",
  "[&>svg:not([class*='size-'])]:size-4 [&>svg]:shrink-0",
  // An addon reaches to the frame's edge. What stands first and last in it says how far it stays away.
  // Base UI puts hidden elements beside the button of an open menu, which don't count.
  "[--glowyx-input-group-start:var(--glowyx-input-group-inset)] [--glowyx-input-group-end:var(--glowyx-input-group-inset)]",
  "has-[>:is(button,[data-slot=native-select]):nth-child(1_of_:not([type=hidden],[style*='position:']))]:[--glowyx-input-group-start:var(--glowyx-input-group-edge)]",
  "has-[>:is(button,[data-slot=native-select]):nth-last-child(1_of_:not([type=hidden],[style*='position:']))]:[--glowyx-input-group-end:var(--glowyx-input-group-edge)]",
];

const addonPlaces = {
  start:
    "-order-1 ms-[calc(var(--glowyx-input-group-inset)*-1)] max-w-[calc(100%+var(--glowyx-input-group-inset))] ps-(--glowyx-input-group-start)",
  // The margin is for a line of its own; beside the input there is no room left to take.
  end: "order-1 ms-auto me-[calc(var(--glowyx-input-group-inset)*-1)] max-w-[calc(100%+var(--glowyx-input-group-inset))] pe-(--glowyx-input-group-end)",
  top: "-order-2 mx-[calc(var(--glowyx-input-group-inset)*-1)] basis-[calc(100%+var(--glowyx-input-group-inset)*2)] ps-(--glowyx-input-group-start) pe-(--glowyx-input-group-end)",
  bottom:
    "order-2 mx-[calc(var(--glowyx-input-group-inset)*-1)] basis-[calc(100%+var(--glowyx-input-group-inset)*2)] ps-(--glowyx-input-group-start) pe-(--glowyx-input-group-end)",
};

const addonLines = {
  start: "self-stretch border-input border-e pe-2",
  end: "self-stretch border-input border-s ps-2",
  top: "border-input border-b",
  bottom: "border-input border-t",
};

/** A select in an addon is as high as a button there, and as wide as its words. */
const addonSelects: Record<FieldSize, string> = {
  sm: "[&>:is([data-slot=select-trigger],[data-slot=native-select])]:h-6 [&>:is([data-slot=select-trigger],[data-slot=native-select])]:w-auto [&>:is([data-slot=select-trigger],[data-slot=native-select])]:text-[length:inherit] [&>[data-slot=select-trigger]]:px-2",
  md: "[&>:is([data-slot=select-trigger],[data-slot=native-select])]:h-7 [&>:is([data-slot=select-trigger],[data-slot=native-select])]:w-auto [&>:is([data-slot=select-trigger],[data-slot=native-select])]:text-[length:inherit] [&>[data-slot=select-trigger]]:px-2",
  lg: "[&>:is([data-slot=select-trigger],[data-slot=native-select])]:h-8 [&>:is([data-slot=select-trigger],[data-slot=native-select])]:w-auto [&>:is([data-slot=select-trigger],[data-slot=native-select])]:text-[length:inherit] [&>[data-slot=select-trigger]]:px-2",
};

export interface InputGroupAddonOwnProps {
  /**
   * Where it stands: before or after the input, or in a row of its own above or below it. Write the
   * parts in the order in which the Tab key should reach them. Default `"start"`.
   */
  align?: "start" | "end" | "top" | "bottom" | undefined;
  /** Draws a line between it and the input. Default `false`. */
  divided?: boolean | undefined;
}

export type InputGroupAddonProps = Omit<ComponentPropsWithoutRef<"div">, "className"> &
  Pick<BaseField.Root.Props, "className" | "render"> &
  InputGroupAddonOwnProps;

/** Holds icons, texts, buttons, a Kbd, a Spinner, or a Select with a name of its own. */
export const InputGroupAddon = forwardRef<HTMLDivElement, InputGroupAddonProps>(
  function InputGroupAddon({ align = "start", divided = false, className, ...props }, ref) {
    const { size, now } = useContext(InputGroupContext);
    return (
      <FieldVariantContext.Provider value="plain">
        {/* A Field of its own: a Select in here must not take the label and the name of the input. */}
        <BaseField.Root
          ref={ref}
          data-slot="input-group-addon"
          data-align={align}
          disabled={now.disabled}
          aria-disabled={now.disabled || undefined}
          className={mergeClassName(
            cn(
              addonClasses,
              rowHeights[size].addon,
              addonPlaces[align],
              addonSelects[size],
              divided && addonLines[align],
            ),
            className,
          )}
          {...props}
        />
      </FieldVariantContext.Provider>
    );
  },
);

export interface InputGroupTextOwnProps {
  /**
   * Hides the text from screen readers. Without it they read it with the input, since "kg" or
   * "https://" is part of the question. Default `false`.
   */
  decorative?: boolean | undefined;
}

export type InputGroupTextProps = PartProps<"span"> & InputGroupTextOwnProps;

/** A quiet text that belongs to what is typed, such as "https://" or "kg". It describes the input. */
export const InputGroupText = forwardRef<HTMLElement, InputGroupTextProps>(function InputGroupText(
  { decorative = false, id: idProp, ...props },
  ref,
) {
  const { describe } = useContext(InputGroupContext);
  const ownId = useId();
  const id = idProp ?? ownId;
  useEffect(() => (decorative ? undefined : describe(id)), [decorative, describe, id]);
  return usePart("span", "input-group-text", "min-w-0", { ...props, id }, ref, {
    "aria-hidden": decorative || undefined,
  });
});

const buttonSizes: Record<FieldSize, { text: string; icon: string }> = {
  sm: { text: "h-6 gap-1 px-2 text-xs [&_svg:not([class*='size-'])]:size-3.5", icon: "size-6" },
  md: { text: "h-7 gap-1.5 px-2.5 text-[0.8125rem]", icon: "size-7" },
  lg: { text: "h-8 px-3 text-sm", icon: "size-8" },
};

// By the component, as shadcn's button.tsx, which may stand in for ours in a copy, has no type of the name.
type ButtonProps = ComponentPropsWithoutRef<typeof Button>;

export interface InputGroupButtonOwnProps {
  /** How much the button stands out. Default `"ghost"`. */
  variant?: ButtonProps["variant"] | undefined;
  /** Makes it a square for one icon. Give it an `aria-label` then. Default `false`. */
  iconOnly?: boolean | undefined;
  /** Leaves it usable while the group is read-only, for a button that copies. Default `false`. */
  keepEnabled?: boolean | undefined;
}

export type InputGroupButtonProps = Omit<ButtonProps, "size" | "variant"> &
  InputGroupButtonOwnProps;

/** A Button as high as the frame has room for: 24, 28 or 32px. */
export const InputGroupButton = forwardRef<HTMLElement, InputGroupButtonProps>(
  function InputGroupButton(
    { variant = "ghost", iconOnly = false, keepEnabled = false, disabled, className, ...props },
    ref,
  ) {
    const { size, now } = useContext(InputGroupContext);
    return (
      <Button
        ref={ref}
        data-slot="input-group-button"
        variant={variant}
        size={iconOnly ? (size === "sm" ? "icon-xs" : "icon-sm") : "sm"}
        disabled={disabled || now.disabled || (now.readOnly && !keepEnabled)}
        className={mergeClassName(
          cn(
            buttonSizes[size][iconOnly ? "icon" : "text"],
            // On the soft fill, ghost's own hover could hardly be seen.
            variant === "ghost" &&
              "[:where(&:not(:disabled,[data-disabled]))]:hover:bg-(--field-hover,--theme(--color-muted))",
          ),
          className,
        )}
        {...props}
      />
    );
  },
);
