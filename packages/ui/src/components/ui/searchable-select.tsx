"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { ChevronDownIcon, SearchIcon, XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { fieldTriggerClasses } from "../../lib/field-trigger-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { tabbableIn } from "../../lib/tabbable.js";

/** What a ComboboxValue takes from the trigger around it. */
const TriggerContext = createContext<{
  placeholder: ReactNode;
  /** The id of the placeholder. */
  hintId: string | undefined;
  /** Says that the placeholder is there. */
  setHinted: (hinted: boolean) => void;
}>({ placeholder: undefined, hintId: undefined, setHinted: () => {} });

const isNothing = (node: ReactNode) => node == null || typeof node === "boolean" || node === "";

const popupOf = (element: Element) => element.closest("[data-slot=combobox-content]");
const searchIn = (popup: Element | null | undefined) =>
  popup?.querySelector<HTMLInputElement>("[data-slot=combobox-search]");

const hasModifier = (event: KeyboardEvent) =>
  event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;

/** What Base UI hands to a handler: the event, and the way to keep its own handler out. */
type BaseKeyboardEvent<E extends Element> = KeyboardEvent<E> & {
  preventBaseUIHandler: () => void;
};

/**
 * Opens the list with the character that was typed in its search. The browser writes it there by
 * itself if the search has the focus before the key goes on. Base UI would choose the first entry
 * that begins with it, unseen.
 */
function searchFromTrigger(event: BaseKeyboardEvent<HTMLButtonElement>) {
  const { currentTarget: trigger, key } = event;
  if (event.defaultPrevented || trigger.getAttribute("aria-expanded") === "true") return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return;
  if ([...key].length !== 1 || key === " ") return;
  event.preventBaseUIHandler();
  if (trigger.getAttribute("aria-readonly") === "true") return;
  flushSync(() => trigger.click());
  const popup = trigger.getAttribute("aria-controls");
  searchIn(popup ? trigger.ownerDocument.getElementById(popup) : null)?.focus();
}

export interface ComboboxTriggerOwnProps {
  /** The height, as Button's: `sm` is 32px, `md` 40px and `lg` 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** What shows while nothing is chosen. Screen readers read it as a hint, not as the value. */
  placeholder?: ReactNode | undefined;
  /** An icon before the value. Decoration, so it isn't read. */
  icon?: ReactNode | undefined;
  /** Shows a button that clears the choice, or all of them with `multiple`. Default `false`. */
  showClear?: boolean | undefined;
  /** Accessible name of the clear button. Default `"Clear selection"`. */
  clearLabel?: string | undefined;
}

export interface ComboboxTriggerProps
  extends ComboboxTriggerOwnProps,
    Omit<BaseCombobox.Trigger.Props, keyof ComboboxTriggerOwnProps | "className"> {
  /** Classes for the frame, or for the button with `render`. */
  className?: string | undefined;
}

/**
 * Looks like SelectTrigger, and opens a list that has a ComboboxSearch on top. Put it where
 * ComboboxInput would stand. `className` styles the frame; every other prop goes to the button.
 *
 * With `render` it is only what that is, such as a small button in a toolbar: without the frame, the
 * arrow and the clear button.
 */
export const ComboboxTrigger = forwardRef<HTMLButtonElement, ComboboxTriggerProps>(
  function ComboboxTrigger(
    {
      size = "md",
      variant,
      placeholder,
      icon,
      showClear = false,
      clearLabel = "Clear selection",
      className,
      children = <ComboboxValue />,
      render,
      onKeyDown,
      ...props
    },
    forwardedRef,
  ) {
    const inherited = useContext(FieldVariantContext);
    const trigger = useRef<HTMLButtonElement>(null);
    useImperativeHandle(forwardedRef, () => trigger.current as HTMLButtonElement, []);
    const hintId = useId();
    const [hinted, setHinted] = useState(false);
    const context = useMemo(() => ({ placeholder, hintId, setHinted }), [placeholder, hintId]);
    const wrong = props["aria-invalid"] === true || props["aria-invalid"] === "true";
    const describedBy = [props["aria-describedby"], hinted && hintId].filter(Boolean).join(" ");
    const button = {
      "data-slot": "searchable-select-trigger",
      ...props,
      ref: trigger,
      "aria-describedby": describedBy || undefined,
      onKeyDown: (event: BaseKeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);
        searchFromTrigger(event);
      },
    };

    if (render) {
      return (
        <TriggerContext.Provider value={context}>
          <BaseCombobox.Trigger {...button} render={render} className={className}>
            {children}
          </BaseCombobox.Trigger>
        </TriggerContext.Provider>
      );
    }
    return (
      <TriggerContext.Provider value={context}>
        <BaseCombobox.InputGroup
          data-slot="combobox-frame"
          // From a prop: a Field says it by itself.
          {...(wrong && { "data-invalid": "" })}
          className={cn(
            fieldTriggerClasses.frame,
            fieldClasses.height[size],
            fieldClasses.text[size],
            fieldVariants[variant ?? inherited],
            className,
          )}
        >
          <BaseCombobox.Trigger
            {...button}
            className={cn(fieldTriggerClasses.button, fieldTriggerClasses.padding[size])}
          >
            {!isNothing(icon) && (
              <span
                aria-hidden="true"
                data-slot="searchable-select-icon"
                className={cn(fieldTriggerClasses.icon, fieldTriggerClasses.iconSize[size])}
              >
                {icon}
              </span>
            )}
            {children}
            {showClear && (
              <span
                data-slot="searchable-select-place"
                className={fieldTriggerClasses.clearPlace}
              />
            )}
            <span
              data-slot="searchable-select-arrow"
              className={cn(fieldTriggerClasses.icon, fieldTriggerClasses.iconSize[size])}
            >
              <ChevronDownIcon aria-hidden="true" />
            </span>
          </BaseCombobox.Trigger>
          {showClear && (
            <BaseCombobox.Clear
              data-slot="combobox-clear"
              aria-label={clearLabel}
              // The trigger has no key that clears it, as a text field has.
              tabIndex={0}
              className={cn(fieldTriggerClasses.clear, fieldTriggerClasses.clearSize[size])}
              // It goes away with the value, and the focus would go with it.
              onClick={() => trigger.current?.focus()}
            >
              <XIcon aria-hidden="true" />
            </BaseCombobox.Clear>
          )}
        </BaseCombobox.InputGroup>
      </TriggerContext.Provider>
    );
  },
);

export interface ComboboxValueOwnProps {
  /** Draws the value, or the list of them with `multiple`. It isn't called while nothing is chosen. Default: the label of the item. */
  children?: BaseCombobox.Value.Props["children"] | undefined;
}

export interface ComboboxValueProps
  extends ComboboxValueOwnProps,
    Omit<HTMLAttributes<HTMLSpanElement>, "children"> {}

/** What is chosen, or the trigger's placeholder. A value that isn't among the items shows too. */
export const ComboboxValue = forwardRef<HTMLSpanElement, ComboboxValueProps>(function ComboboxValue(
  { children, ...props },
  ref,
) {
  return (
    <BaseCombobox.Value>
      {(value: unknown) => {
        const empty = value == null || (Array.isArray(value) && value.length === 0);
        return (
          <ValueText {...props} ref={ref} empty={empty}>
            {empty ? null : typeof children === "function" ? (
              children(value)
            ) : (
              <BaseCombobox.Value>{children}</BaseCombobox.Value>
            )}
          </ValueText>
        );
      }}
    </BaseCombobox.Value>
  );
});

const ValueText = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement> & { empty: boolean }>(
  function ValueText({ empty, className, children, ...props }, ref) {
    const { placeholder, hintId, setHinted } = useContext(TriggerContext);
    const hinted = empty && !isNothing(placeholder);
    useIsomorphicLayoutEffect(() => {
      setHinted(hinted);
      return () => setHinted(false);
    }, [hinted, setHinted]);
    return (
      <span
        ref={ref}
        data-slot="combobox-value"
        data-placeholder={empty ? "" : undefined}
        className={cn(
          fieldTriggerClasses.value,
          empty && fieldTriggerClasses.placeholder,
          className,
        )}
        {...props}
      >
        {hinted ? (
          // Not the value, so it is read as the button's description only.
          <span aria-hidden="true" id={hintId} data-slot="combobox-placeholder">
            {placeholder}
          </span>
        ) : (
          children
        )}
      </span>
    );
  },
);

/** How long after the last key the number of results is read: before that it would cut off the letters. */
const PAUSE = 800;

export interface ComboboxSearchOwnProps {
  /** What screen readers hear once people stop typing. Return `""` to say nothing. Default `(count) => "5 results"`. */
  resultsLabel?: ((count: number) => string) | undefined;
}

export interface ComboboxSearchProps
  extends ComboboxSearchOwnProps,
    Omit<BaseCombobox.Input.Props, "disabled" | "readOnly" | "required" | "className"> {
  /** Classes for the row. */
  className?: string | undefined;
}

/**
 * The search field in the popup of a ComboboxTrigger: the first thing in ComboboxContent. It takes
 * the focus when the list opens, and is empty each time. `className` styles the row; every other
 * prop goes to the input.
 */
export const ComboboxSearch = forwardRef<HTMLInputElement, ComboboxSearchProps>(
  function ComboboxSearch(
    {
      placeholder = "Search",
      resultsLabel = (count) => `${count} ${count === 1 ? "result" : "results"}`,
      className,
      onChange,
      onKeyDown,
      ...props
    },
    forwardedRef,
  ) {
    const input = useRef<HTMLInputElement>(null);
    useImperativeHandle(forwardedRef, () => input.current as HTMLInputElement, []);
    const [status, setStatus] = useState("");
    const pause = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(pause.current), []);

    useIsomorphicLayoutEffect(() => {
      const popup = input.current && popupOf(input.current);
      if (!(popup instanceof HTMLElement) || !input.current) return;
      // The size of the whole list. The popup keeps its width, and its height too where it stands
      // above the trigger: the search would move away under people's eyes as the list gets shorter.
      // As wide as the trigger at least, which may be a small button.
      popup.style.setProperty(
        "--combobox-width",
        `max(min(${popup.offsetWidth}px, 24rem), var(--anchor-width, 0px), 12rem)`,
      );
      popup.style.setProperty("--combobox-height", `${popup.offsetHeight}px`);
      // Base UI makes it a dialog, which needs a name.
      if (popup.hasAttribute("aria-label") || popup.hasAttribute("aria-labelledby")) return;
      const labelledBy = input.current.getAttribute("aria-labelledby");
      if (labelledBy) popup.setAttribute("aria-labelledby", labelledBy);
      else
        popup.setAttribute(
          "aria-label",
          input.current.getAttribute("aria-label") ?? input.current.placeholder,
        );
    }, []);

    const announce = () => {
      clearTimeout(pause.current);
      setStatus("");
      pause.current = setTimeout(() => {
        const popup = input.current && popupOf(input.current);
        const options = popup?.querySelectorAll("[role=option]") ?? [];
        // A list that draws only what is in view says how long it is.
        const count = Number(options[0]?.getAttribute("aria-setsize")) || options.length;
        // ComboboxEmpty says it when there is none.
        setStatus(count > 0 ? resultsLabel(count) : "");
      }, PAUSE);
    };

    return (
      <div
        data-slot="combobox-search-row"
        className={cn(
          "relative -mx-1 -mt-1 mb-1 flex h-10 shrink-0 items-center gap-2 border-border border-b px-3 pointer-coarse:h-11",
          // The line below it says that the letters go in here, and not to the footer.
          "transition-[border-color] duration-150 focus-within:border-ring motion-reduce:transition-none forced-colors:focus-within:border-[Highlight]",
          className,
        )}
      >
        <SearchIcon
          aria-hidden="true"
          data-slot="combobox-search-icon"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <BaseCombobox.Input
          data-slot="combobox-search"
          autoComplete="off"
          placeholder={placeholder}
          {...props}
          ref={input}
          className={cn(
            "h-full min-w-0 flex-1 text-ellipsis border-0 bg-transparent text-foreground outline-none",
            fieldClasses.typing,
            fieldClasses.text.md,
          )}
          onChange={(event) => {
            onChange?.(event);
            announce();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || event.nativeEvent.isComposing) return;
            const { currentTarget } = event;
            if (event.key === "Enter" && !currentTarget.getAttribute("aria-activedescendant")) {
              // Base UI would close the list, and the browser send the form that `form` names.
              event.preventDefault();
              event.preventBaseUIHandler();
            } else if (event.key === "ArrowDown" && !hasModifier(event)) {
              const popup = popupOf(currentTarget);
              const footer = popup?.querySelector("[data-slot=combobox-footer]");
              const last = [
                ...(popup?.querySelectorAll("[role=option]:not([aria-disabled=true])") ?? []),
              ].pop();
              const active = currentTarget.getAttribute("aria-activedescendant");
              if (!footer || (last && last.id !== active)) return;
              const [first] = tabbableIn(footer);
              if (!first) return;
              event.preventDefault();
              event.preventBaseUIHandler();
              first.focus();
            }
          }}
        />
        <BaseCombobox.Status data-slot="combobox-results" className="sr-only">
          {status}
        </BaseCombobox.Status>
      </div>
    );
  },
);

export type ComboboxFooterProps = ComponentPropsWithoutRef<"div">;

/**
 * What stays below the list, such as a button that makes a new entry. Going on with the arrow key
 * after the last option leads into it, and Tab does too.
 */
export const ComboboxFooter = forwardRef<HTMLDivElement, ComboboxFooterProps>(
  function ComboboxFooter({ className, onKeyDown, ...props }, ref) {
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: it only moves the focus between its controls
      <div
        ref={ref}
        data-slot="combobox-footer"
        className={cn("-mx-1 mt-1 -mb-1 shrink-0 border-border border-t p-1", className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || hasModifier(event)) return;
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          // Both keys have work of their own in these.
          if ((event.target as Element).matches("input:not([type=checkbox]),select,textarea"))
            return;
          event.preventDefault();
          const stops = tabbableIn(event.currentTarget);
          const at = stops.indexOf(event.target as HTMLElement);
          if (event.key === "ArrowDown") stops[at + 1]?.focus();
          else (stops[at - 1] ?? searchIn(popupOf(event.currentTarget)))?.focus();
        }}
        {...props}
      />
    );
  },
);
