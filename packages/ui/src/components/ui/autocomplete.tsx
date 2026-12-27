"use client";

import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { cn } from "cn";
import { LoaderCircleIcon, XIcon } from "lucide-react";
import {
  createContext,
  type Dispatch,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  type SetStateAction,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { MatchText, matchScore } from "../../lib/match-score.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";

type Details = BaseAutocomplete.Root.ChangeEventDetails;
type BaseProps = BaseAutocomplete.Root.Props<unknown>;

const isGroup = (entry: unknown): entry is { items: readonly unknown[] } =>
  Array.isArray((entry as { items?: unknown } | null | undefined)?.items);

const withoutGroups = (items: readonly unknown[]): readonly unknown[] =>
  isGroup(items[0]) ? (items as { items: readonly unknown[] }[]).flatMap((g) => g.items) : items;

/** What Base UI writes into the field for an item. */
function textOf(item: unknown, itemToStringValue: BaseProps["itemToStringValue"]): string {
  if (itemToStringValue) return itemToStringValue(item);
  if (item === null || typeof item !== "object") return String(item ?? "");
  const { label, value } = item as { label?: unknown; value?: unknown };
  return String(label ?? value ?? "");
}

/** What `onValueChange` is told when a completion is taken: the same as for a press on the item. */
function choiceDetails(event: Event): Details {
  let canceled = false;
  let allowed = false;
  return {
    reason: "item-press",
    event: event as KeyboardEvent["nativeEvent"],
    trigger: undefined,
    cancel: () => {
      canceled = true;
    },
    allowPropagation: () => {
      allowed = true;
    },
    get isCanceled() {
      return canceled;
    },
    get isPropagationAllowed() {
      return allowed;
    },
  };
}

interface Completion {
  /** What was typed. The completion counts only while this is the value. */
  typed: string;
  text: string;
  item: unknown;
}

interface AutocompleteContextValue {
  /** What the list is filtered by. */
  search: string;
  open: boolean;
  /** Whether we know what is in the list. Without `items` only the person who wrote it does. */
  hasItems: boolean;
  /** The item under a press, for `onItemSelect`. The value alone may fit several. */
  pressed: MutableRefObject<unknown>;
  hasContent: MutableRefObject<boolean>;
  hasEmpty: boolean;
  setHasEmpty: Dispatch<SetStateAction<boolean>>;
  hasStatus: boolean;
  setHasStatus: Dispatch<SetStateAction<boolean>>;
  onInputBlur: (event: FocusEvent<HTMLInputElement>) => void;
  onInputKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  onClear: () => void;
}

const AutocompleteContext = createContext<AutocompleteContextValue | null>(null);

function useAutocomplete(part: string): AutocompleteContextValue {
  const context = useContext(AutocompleteContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must stand inside an Autocomplete.`);
  return context;
}

/** How many suggestions there are, and whether the popup has nothing to show for it. */
function useOffer({ hasItems, hasEmpty }: AutocompleteContextValue) {
  const { length } = withoutGroups(BaseAutocomplete.useFilteredItems<unknown>());
  return { count: length, nothing: hasItems && length === 0 && !hasEmpty };
}

export interface AutocompleteOwnProps<Item = unknown> {
  /** The text in the field. */
  value?: string | undefined;
  /** The text at the start, and after a form's reset. Default `""`. */
  defaultValue?: string | undefined;
  /** Runs with the text, typed or chosen. */
  onValueChange?: ((value: string, details: Details) => void) | undefined;
  /** Runs with the item somebody chose, for filling in other fields from it. */
  onItemSelect?: ((item: Item, details: Details) => void) | undefined;
  /**
   * `list` offers the items that fit the text. `both` also completes the text in the field with the
   * first one that begins with it. `inline` completes and leaves the list as it is, and `none` only
   * shows the list as it is. Default `"list"`.
   */
  mode?: "list" | "both" | "inline" | "none" | undefined;
  /**
   * Highlights the first suggestion, so that Enter takes it and no longer what was typed. Without
   * effect where `mode` completes the text. Default `false`.
   */
  autoHighlight?: boolean | "always" | undefined;
  /** The most suggestions to show. Default `50`. */
  limit?: number | undefined;
  /** Opens the list with a press on the field, before anything is typed. Default `false`. */
  openOnInputClick?: boolean | undefined;
  /** Submits the form when a suggestion is chosen, as in a search field. Default `false`. */
  submitOnItemClick?: boolean | undefined;
}

export type AutocompleteProps<Item = unknown> = Omit<
  BaseAutocomplete.Root.Props<Item>,
  keyof AutocompleteOwnProps | "inline"
> &
  AutocompleteOwnProps<Item>;

function AutocompleteRoot({
  children,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onItemSelect,
  onItemHighlighted,
  onOpenChange,
  open: openProp,
  defaultOpen = false,
  mode = "list",
  autoHighlight = false,
  limit = 50,
  openOnInputClick = false,
  items,
  filteredItems,
  filter,
  itemToStringValue,
  locale,
  actionsRef,
  ...props
}: AutocompleteProps) {
  const { key, ref } = useFormReset<HTMLInputElement>();
  const [value, setValue] = useResetValue(key, valueProp, defaultValue);
  // The text the list is filtered by. After a choice it stays until the list opens again, or the list
  // would shrink to the one item while it fades out.
  const [search, setSearch] = useState(value);
  const [completion, setCompletion] = useState<Completion | null>(null);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [hasEmpty, setHasEmpty] = useState(false);
  const [hasStatus, setHasStatus] = useState(false);
  const open = openProp ?? ownOpen;
  const pressed = useRef<unknown>(undefined);
  const hasContent = useRef(false);
  const highlighted = useRef<{ item: unknown; byKey: boolean } | null>(null);
  const typedIn = useRef<HTMLInputElement | null>(null);
  const ownActions = useRef<BaseAutocomplete.Root.Actions | null>(null);
  const actions = actionsRef ?? ownActions;
  const { contains } = BaseAutocomplete.useFilter({ locale });

  const completes = mode === "both" || mode === "inline";
  const completed = completion?.typed === value ? completion : null;

  function complete(typed: string, event: Event): Completion | null {
    const input = event.target as HTMLInputElement;
    const { inputType, isComposing } = event as InputEvent;
    // Only what is typed at the end. After Backspace the completion that was taken away would be
    // back at once, and an input method writes into the field by itself.
    if (!completes || inputType !== "insertText" || isComposing || !typed.trim()) return null;
    if (input.selectionEnd !== typed.length) return null;
    const { compare } = new Intl.Collator(locale, { usage: "search", sensitivity: "base" });
    let found: Completion | null = null;
    for (const item of withoutGroups(filteredItems ?? items ?? [])) {
      const text = textOf(item, itemToStringValue);
      if (compare(text.slice(0, typed.length), typed) !== 0) continue;
      // The word is there already: "Bern" isn't the beginning of "Bernau".
      if (text.length === typed.length) return null;
      found ??= { typed, text, item };
    }
    if (found) typedIn.current = input;
    return found;
  }

  function change(next: string, details: Details, item?: { item: unknown }) {
    onValueChange?.(next, details);
    if (details.isCanceled) return;
    setValue(next);
    const typed = details.reason === "input-change";
    if (typed) setSearch(next);
    setCompletion(typed ? complete(next, details.event) : null);
    if (item) onItemSelect?.(item.item, details);
  }

  // The rest of the word is selected, so typing on replaces it.
  useIsomorphicLayoutEffect(() => {
    if (completed)
      typedIn.current?.setSelectionRange(completed.typed.length, completed.text.length);
  }, [completed]);

  /** Makes the text that a completion or a highlight only shows the value. */
  function keepShown(event: Event) {
    // A mouse over an item writes nothing into the field, so there is nothing of it to keep.
    const shown = highlighted.current?.byKey ? highlighted.current : completed;
    if (!completes || !shown) return;
    change(textOf(shown.item, itemToStringValue), choiceDetails(event), shown);
    highlighted.current = null;
  }

  const onInputBlur = useStableCallback((event: FocusEvent<HTMLInputElement>) =>
    keepShown(event.nativeEvent),
  );
  const onInputKeyDown = useStableCallback((event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && !highlighted.current) keepShown(event.nativeEvent);
    if (event.key !== "Escape" || open) return;
    // It clears the field, which is enough for one key: a dialog around it stays.
    if (event.currentTarget.value !== "") event.stopPropagation();
    if (!completed) return;
    // Without a list, the first Escape takes back what we wrote and not what was typed.
    (event as typeof event & { preventBaseUIHandler: () => void }).preventBaseUIHandler();
    setCompletion(null);
  });
  const onClear = useStableCallback(() => {
    if (!openOnInputClick) actions.current?.close();
  });

  const context = useMemo(
    () => ({
      search,
      open,
      hasItems: items !== undefined || filteredItems !== undefined,
      pressed,
      hasContent,
      hasEmpty,
      setHasEmpty,
      hasStatus,
      setHasStatus,
      onInputBlur,
      onInputKeyDown,
      onClear,
    }),
    [search, open, items, filteredItems, hasEmpty, hasStatus, onInputBlur, onInputKeyDown, onClear],
  );

  const query = search.trim();
  const fits = useMemo((): typeof filter => {
    if (filter === null) return null;
    const isMatch = filter ?? contains;
    // By what was typed, not by what the field shows.
    return (item, _, toText) => query === "" || isMatch(item, query, toText);
  }, [filter, contains, query]);

  return (
    <AutocompleteContext.Provider value={context}>
      <BaseAutocomplete.Root
        {...props}
        items={items}
        filteredItems={filteredItems}
        filter={fits}
        itemToStringValue={itemToStringValue}
        locale={locale}
        mode={mode}
        limit={limit}
        openOnInputClick={openOnInputClick}
        actionsRef={actions}
        // Base UI would write the first item into the field, also one that doesn't begin with the text.
        autoHighlight={completes ? false : autoHighlight}
        value={completed?.text ?? value}
        onValueChange={(next, details) =>
          change(
            next,
            details,
            details.reason === "item-press" ? { item: pressed.current } : undefined,
          )
        }
        onItemHighlighted={(item, details) => {
          onItemHighlighted?.(item, details);
          const byKey = details.reason === "keyboard";
          highlighted.current = item === undefined ? null : { item, byKey };
          if (byKey) setCompletion(null);
        }}
        open={open}
        onOpenChange={(next, details) => {
          // Completing alone needs no list.
          if (next && !hasContent.current) {
            details.cancel();
            return;
          }
          onOpenChange?.(next, details);
          if (details.isCanceled) return;
          setOwnOpen(next);
          // Tab closes the list before the field loses the focus, and the word is kept only then.
          if (details.reason === "escape-key") setCompletion(null);
          if (next && details.reason !== "input-change") setSearch(value);
        }}
      >
        {children}
      </BaseAutocomplete.Root>
      {/* Knows the form, as in Combobox: a reset takes the text back to `defaultValue`. */}
      <input ref={ref} type="hidden" form={props.form} />
    </AutocompleteContext.Provider>
  );
}

// biome-ignore lint/suspicious/noExplicitAny: as Base UI does, so that the type comes from the groups
type AnyGroups = readonly { items: readonly any[] }[]; // eslint-disable-line -- as said above

/**
 * A text field with suggestions. Its value is the text itself, whether or not it is one of the items:
 * that is the difference from Combobox. Nothing is highlighted by itself, so Enter submits what was
 * typed. When its form resets, it goes back to `defaultValue`.
 */
// The cast keeps the type of the items for `onItemSelect`, also of those in groups.
export const Autocomplete = AutocompleteRoot as {
  <Groups extends AnyGroups>(
    props: Omit<AutocompleteProps<Groups[number]["items"][number]>, "items"> & { items: Groups },
  ): ReactElement;
  <Item>(
    props: Omit<AutocompleteProps<Item>, "items"> & { items?: readonly Item[] | undefined },
  ): ReactElement;
};

const suggestions = (count: number) =>
  count === 0 ? "" : `${count} ${count === 1 ? "suggestion" : "suggestions"}`;

/** `disabled`, `readOnly`, `required` and `name` go on Autocomplete. */
export interface AutocompleteInputProps
  extends Omit<BaseAutocomplete.Input.Props, "size" | "disabled" | "readOnly" | "required"> {
  /** The height, as Button's: `sm` is 32px, `md` 40px and `lg` 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** An icon before the text, such as a magnifying glass. */
  icon?: ReactNode | undefined;
  /** Shows that suggestions are on their way. Default `false`. */
  loading?: boolean | undefined;
  /** Shows a button that empties the field, while there is text in it. Default `false`. */
  showClear?: boolean | undefined;
  /** Accessible name of the clear button. Default `"Clear"`. */
  clearLabel?: string | undefined;
  /** What a screen reader hears when suggestions come up. Default: "5 suggestions". */
  statusLabel?: ((count: number) => string) | undefined;
}

const iconSizes: Record<FieldSize, string> = {
  sm: "ms-2.5 [&_svg]:size-3.5",
  md: "ms-3 [&_svg]:size-4",
  lg: "ms-4 [&_svg]:size-4",
};

const clearSizes: Record<FieldSize, string> = {
  sm: "me-[3px] size-6 [&_svg]:size-3.5",
  md: "me-1.5 size-7 [&_svg]:size-4",
  lg: "me-1.5 size-8 [&_svg]:size-4",
};

/** The text field. `className` styles its frame; every other prop goes to the input. */
export const AutocompleteInput = forwardRef<HTMLInputElement, AutocompleteInputProps>(
  function AutocompleteInput(
    {
      size = "md",
      variant,
      className,
      icon,
      loading = false,
      showClear = false,
      clearLabel = "Clear",
      statusLabel = suggestions,
      onBlur,
      onKeyDown,
      ...props
    },
    ref,
  ) {
    const inherited = useContext(FieldVariantContext);
    const context = useAutocomplete("AutocompleteInput");
    const { count, nothing } = useOffer(context);
    return (
      <BaseAutocomplete.InputGroup
        data-slot="autocomplete-frame"
        className={mergeClassName(
          [
            "relative flex items-center",
            fieldClasses.box,
            fieldClasses.frameStates,
            fieldClasses.height[size],
            fieldVariants[variant ?? inherited],
            "rounded-(--glowyx-autocomplete-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md))))",
          ],
          className,
        )}
      >
        {icon ? (
          <span
            aria-hidden="true"
            data-slot="autocomplete-icon"
            className={cn(
              "pointer-events-none flex shrink-0 items-center text-muted-foreground [&_svg]:shrink-0",
              iconSizes[size],
            )}
          >
            {icon}
          </span>
        ) : null}
        <BaseAutocomplete.Input
          ref={ref}
          data-slot="autocomplete-input"
          className={cn(
            "h-full min-w-0 flex-1 text-ellipsis rounded-[inherit] border-0 bg-transparent py-1 text-foreground",
            "outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
            fieldClasses.typing,
            fieldClasses.padding[size],
            icon && "ps-2",
            fieldClasses.text[size],
            // In a field for a search the browser draws a cross of its own beside it.
            showClear && "[&::-webkit-search-cancel-button]:hidden",
          )}
          aria-busy={loading || undefined}
          // An empty popup isn't shown, and so isn't there for a screen reader either.
          {...(nothing && { "aria-expanded": false, "aria-controls": undefined })}
          {...props}
          onBlur={(event) => {
            onBlur?.(event);
            context.onInputBlur(event);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (!event.defaultPrevented) context.onInputKeyDown(event);
          }}
        />
        {loading && (
          <LoaderCircleIcon
            aria-hidden="true"
            data-slot="autocomplete-spinner"
            className={cn(
              "me-3 size-4 shrink-0 animate-spin text-muted-foreground motion-reduce:animate-none",
              size === "lg" && "me-4",
              showClear && "me-1",
            )}
          />
        )}
        {showClear && (
          <BaseAutocomplete.Clear
            data-slot="autocomplete-clear"
            aria-label={clearLabel}
            onClick={context.onClear}
            className={cn(
              "inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-transparent text-muted-foreground",
              "focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
              "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
              "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
              "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) [[data-readonly]>&]:hidden forced-colors:disabled:text-[GrayText]",
              "[&_svg]:pointer-events-none [&_svg]:shrink-0",
              clearSizes[size],
            )}
          >
            <XIcon aria-hidden="true" />
          </BaseAutocomplete.Clear>
        )}
        {!context.hasStatus && (
          <BaseAutocomplete.Status data-slot="autocomplete-announcement" className="sr-only">
            {context.open && context.hasItems ? statusLabel(count) : ""}
          </BaseAutocomplete.Status>
        )}
      </BaseAutocomplete.InputGroup>
    );
  },
);

export interface AutocompleteContentProps
  extends BaseAutocomplete.Popup.Props,
    Pick<
      BaseAutocomplete.Positioner.Props,
      "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding" | "anchor"
    >,
    Pick<BaseAutocomplete.Portal.Props, "container"> {}

/**
 * The popup with the suggestions, as wide as the field. It shows only while it has something to
 * offer. Leave it out to complete words in the field without a list.
 */
export const AutocompleteContent = forwardRef<HTMLDivElement, AutocompleteContentProps>(
  function AutocompleteContent(
    {
      className,
      style,
      side,
      // The field keeps the focus while the list is open: 4 would touch its ring.
      sideOffset = 6,
      align,
      alignOffset,
      collisionPadding,
      anchor,
      container,
      ...props
    },
    ref,
  ) {
    const context = useAutocomplete("AutocompleteContent");
    const { nothing } = useOffer(context);
    const { hasContent } = context;
    useIsomorphicLayoutEffect(() => {
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      hasContent.current = true;
      return () => {
        hasContent.current = false;
      };
    }, [hasContent]);
    return (
      <BaseAutocomplete.Portal container={container} className={useThemeScope()}>
        <BaseAutocomplete.Positioner
          data-slot="autocomplete-positioner"
          className={popupClasses.positioner}
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          collisionPadding={collisionPadding}
          anchor={anchor}
        >
          <BaseAutocomplete.Popup
            ref={ref}
            data-slot="autocomplete-content"
            className={mergeClassName(
              cn(
                popupClasses.surface,
                // This height cuts a row through its text, which says that the list goes on.
                "flex max-h-[min(var(--available-height),var(--glowyx-autocomplete-list-height,19.5rem))] w-(--anchor-width) flex-col",
              ),
              className,
            )}
            style={(state) => ({
              ...(typeof style === "function" ? style(state) : style),
              ...(nothing && { display: "none" }),
            })}
            {...props}
          />
        </BaseAutocomplete.Positioner>
      </BaseAutocomplete.Portal>
    );
  },
);

export type AutocompleteListProps = BaseAutocomplete.List.Props;

/** The suggestions. With `items` on Autocomplete, its child is a function that renders each one that fits. */
export const AutocompleteList = forwardRef<HTMLDivElement, AutocompleteListProps>(
  function AutocompleteList({ className, ...props }, ref) {
    return (
      <BaseAutocomplete.List
        ref={ref}
        data-slot="autocomplete-list"
        className={mergeClassName(
          "min-h-0 flex-1 overflow-y-auto outline-none data-empty:p-0",
          className,
        )}
        {...props}
      />
    );
  },
);

export interface AutocompleteItemOwnProps {
  /** Puts the letters that fit what was typed in semibold. For an item whose child is a text. Default `false`. */
  highlightMatch?: boolean | undefined;
}

export type AutocompleteItemProps = BaseAutocomplete.Item.Props & AutocompleteItemOwnProps;

/** A suggestion. Choosing it writes `value` into the field: a text, or the label of an object. */
export const AutocompleteItem = forwardRef<HTMLDivElement, AutocompleteItemProps>(
  function AutocompleteItem(
    { className, children, highlightMatch = false, onClick, onMouseUp, ...props },
    ref,
  ) {
    const { search, pressed } = useAutocomplete("AutocompleteItem");
    const ranges =
      highlightMatch && typeof children === "string" && matchScore(children, search)?.ranges;
    return (
      <BaseAutocomplete.Item
        ref={ref}
        data-slot="autocomplete-item"
        className={mergeClassName(cn(popupClasses.item, "pe-2"), className)}
        {...props}
        // Both can choose it: a mouse button may go down on one item and up on another.
        // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
        onMouseUp={(event) => {
          // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
          pressed.current = props.value;
          onMouseUp?.(event);
        }}
        // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
        onClick={(event) => {
          // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
          pressed.current = props.value;
          onClick?.(event);
        }}
      >
        {ranges ? (
          <MatchText
            text={children as string}
            ranges={ranges}
            className="[&_mark]:bg-transparent [&_mark]:font-semibold"
          />
        ) : (
          children
        )}
      </BaseAutocomplete.Item>
    );
  },
);

export type AutocompleteEmptyProps = BaseAutocomplete.Empty.Props;

/**
 * What shows when nothing fits the text. Mostly better left out: the field takes any text, so there
 * is nothing wrong. Without it the popup goes away.
 */
export const AutocompleteEmpty = forwardRef<HTMLDivElement, AutocompleteEmptyProps>(
  function AutocompleteEmpty({ className, ...props }, ref) {
    const { setHasEmpty } = useAutocomplete("AutocompleteEmpty");
    useIsomorphicLayoutEffect(() => {
      setHasEmpty(true);
      return () => setHasEmpty(false);
    }, [setHasEmpty]);
    return (
      <BaseAutocomplete.Empty
        ref={ref}
        data-slot="autocomplete-empty"
        className={mergeClassName("px-2 py-1.5 text-muted-foreground text-sm empty:p-0", className)}
        {...props}
      />
    );
  },
);

export interface AutocompleteStatusOwnProps {
  /** Writes the line from the number of suggestions. Default: "5 suggestions", and nothing for none. */
  label?: ((count: number) => string) | undefined;
}

export type AutocompleteStatusProps = BaseAutocomplete.Status.Props & AutocompleteStatusOwnProps;

/**
 * A line that says what goes on, for everybody: the number of suggestions, or your own words as its
 * children. The field says the number to screen readers by itself, and leaves it to this one when it
 * is there. Put it below the field, not in the popup, which isn't always there.
 */
export const AutocompleteStatus = forwardRef<HTMLDivElement, AutocompleteStatusProps>(
  function AutocompleteStatus({ className, children, label = suggestions, ...props }, ref) {
    const context = useAutocomplete("AutocompleteStatus");
    const { count } = useOffer(context);
    const { setHasStatus } = context;
    useIsomorphicLayoutEffect(() => {
      setHasStatus(true);
      return () => setHasStatus(false);
    }, [setHasStatus]);
    return (
      <BaseAutocomplete.Status
        ref={ref}
        data-slot="autocomplete-status"
        // Empty it stays in the page, or what comes into it wouldn't be read, and takes no room.
        className={mergeClassName(
          "text-muted-foreground text-sm wrap-break-word empty:absolute",
          className,
        )}
        {...props}
      >
        {children ?? (context.open && context.hasItems ? label(count) : "")}
      </BaseAutocomplete.Status>
    );
  },
);

export type AutocompleteGroupProps = BaseAutocomplete.Group.Props;

export const AutocompleteGroup = forwardRef<HTMLDivElement, AutocompleteGroupProps>(
  function AutocompleteGroup(props, ref) {
    return <BaseAutocomplete.Group ref={ref} data-slot="autocomplete-group" {...props} />;
  },
);

export type AutocompleteGroupLabelProps = BaseAutocomplete.GroupLabel.Props;

/** Names a group of suggestions. Must sit inside an AutocompleteGroup. */
export const AutocompleteGroupLabel = forwardRef<HTMLDivElement, AutocompleteGroupLabelProps>(
  function AutocompleteGroupLabel({ className, ...props }, ref) {
    return (
      <BaseAutocomplete.GroupLabel
        ref={ref}
        data-slot="autocomplete-group-label"
        className={mergeClassName(popupClasses.groupLabel, className)}
        {...props}
      />
    );
  },
);

export type AutocompleteSeparatorProps = BaseAutocomplete.Separator.Props;

export const AutocompleteSeparator = forwardRef<HTMLDivElement, AutocompleteSeparatorProps>(
  function AutocompleteSeparator({ className, ...props }, ref) {
    return (
      <BaseAutocomplete.Separator
        ref={ref}
        data-slot="autocomplete-separator"
        className={mergeClassName(popupClasses.separator, className)}
        {...props}
      />
    );
  },
);
