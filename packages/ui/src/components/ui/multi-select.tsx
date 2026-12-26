"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, MinusIcon, PlusIcon, XIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { FieldVariantContext } from "../../hooks/field-variant-provider.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { useVirtualRows } from "../../hooks/use-virtual-rows.js";
import { changeDetails } from "../../lib/change-details.js";
import { type ChipTone, chipClasses } from "../../lib/chip-styles.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { type FieldSize, fieldClasses } from "../../lib/field-styles.js";
import { type FieldVariant, fieldVariants } from "../../lib/field-variants.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  arrangeItems,
  ExtraItem,
  extraOf,
  flatItems,
  isGroup,
  itemLabel,
} from "../../lib/multi-select-items.js";
import { popupClasses } from "../../lib/popup-styles.js";
import {
  ComboboxContent,
  type ComboboxContentProps,
  ComboboxEmpty,
  type ComboboxEmptyProps,
  ComboboxGroup,
  ComboboxGroupLabel,
  type ComboboxGroupLabelProps,
  type ComboboxGroupProps,
  ComboboxList,
} from "./combobox.js";
import { Spinner } from "./spinner.js";

export type MultiSelectDetails = BaseCombobox.Root.ChangeEventDetails;

export interface MultiSelectLabels {
  /** The button that opens the list. Default `"Show options"`. */
  open: string;
  /** The button that removes all. Default `"Clear all"`. */
  clear: string;
  /** The button of a chip. Default `"Remove Berlin"`. */
  remove: (name: string) => string;
  /** What the field shows with `display="count"`. Default `"3 chosen"`. */
  count: (count: number) => string;
  /** What the field shows with `display="text"`. Default `"Berlin, Paris, Rome"`. */
  list: (names: string[]) => string;
  /** The name of the button for the chips that don't show. Default `"+2 more: Paris, Rome"`. */
  more: (names: string[]) => string;
  /** What a screen reader says of the field. Default `"3 chosen: Berlin, Paris, Rome"`. */
  chosen: (names: string[]) => string;
  /** Spoken after a choice. Default `"Berlin added, 3 chosen"`. */
  added: (names: string[], count: number) => string;
  /** Spoken after a removal. Default `"Berlin removed, 2 chosen"`. */
  removed: (names: string[], count: number) => string;
  /** Why the other options are disabled. Default `"You can choose 3 at most."`. */
  full: (max: number) => string;
  /** The row that adds what was typed. Default `"Add “Hamburg”"`. */
  create: (text: string) => string;
  /** The same row while `onCreate` is at work. Default `"Adding “Hamburg”"`. */
  creating: (text: string) => string;
  /** When `onCreate` failed. Default `"“Hamburg” couldn't be added. Try again."`. */
  createFailed: (text: string) => string;
}

const nameOrNumber = (names: string[]) => (names.length === 1 ? names[0] : names.length);

const english: MultiSelectLabels = {
  open: "Show options",
  clear: "Clear all",
  remove: (name) => `Remove ${name}`,
  count: (count) => `${count} chosen`,
  list: (names) => names.join(", "),
  more: (names) => `+${names.length} more: ${names.join(", ")}`,
  chosen: (names) => `${names.length} chosen: ${names.join(", ")}`,
  added: (names, count) => `${nameOrNumber(names)} added, ${count} chosen`,
  removed: (names, count) => `${nameOrNumber(names)} removed, ${count} chosen`,
  full: (max) => `You can choose ${max} at most.`,
  create: (text) => `Add “${text}”`,
  creating: (text) => `Adding “${text}”`,
  createFailed: (text) => `“${text}” couldn't be added. Try again.`,
};

type Items = readonly unknown[];
// biome-ignore lint/suspicious/noExplicitAny: a part of MultiSelect can't know the type of its items
type AnyItem = any; // eslint-disable-line -- as above
type RootProps = BaseCombobox.Root.Props<unknown, true>;
type OpenDetails = Parameters<NonNullable<RootProps["onOpenChange"]>>[1];

type HighlightListener = (index: number, byPointer: boolean) => void;

interface MultiSelectContextValue {
  values: Items;
  labels: MultiSelectLabels;
  /** What stands in the list, with the rows of our own. */
  entries: Items;
  virtualized: boolean;
  labelOf: (item: unknown) => string;
  keyOf: (item: unknown) => string;
  isChosen: (item: unknown) => boolean;
  isItemDisabled: (item: unknown) => boolean;
  /** Set when no further one can be chosen. */
  full: number | undefined;
  /** `false` when the owner said no. */
  change: (values: Items, details: MultiSelectDetails) => boolean;
  open: (event: Event) => void;
  input: MutableRefObject<HTMLInputElement | null>;
  /** Whether all of what the list shows is chosen, or a part of it. */
  all: boolean | "some";
  /** How the row that chooses all is drawn. Set while there is one. */
  allRow: MultiSelectSelectAllProps | null;
  setAllRow: (props: MultiSelectSelectAllProps | null) => void;
  /** What `onCreate` is at work on. */
  creating: string | undefined;
  createFailed: string | undefined;
  /** Says who hears of the row that is highlighted: a list that draws only those in view. */
  hearHighlight: (listener: HighlightListener | null) => void;
  /** What was typed. */
  typed: string;
  /** Whether a reset of the form has started it again. */
  restarted: boolean;
}

const MultiSelectContext = createContext<MultiSelectContextValue | null>(null);

function useMultiSelect(part: string): MultiSelectContextValue {
  const context = useContext(MultiSelectContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must stand inside a MultiSelect.`);
  return context;
}

export interface MultiSelectOwnProps<Item = unknown> {
  /** The options, or groups of them: objects with `items`, and a `label` for MultiSelectList's own drawing. */
  items: readonly unknown[];
  /** What is chosen, in the order of the chips. One that isn't among `items` shows too. */
  value?: readonly Item[] | undefined;
  /** What is chosen to begin with, and after a reset of the form. Default `[]`. */
  defaultValue?: readonly Item[] | undefined;
  /** Called with all that is chosen. `details.cancel()` refuses the change. */
  onValueChange?: ((value: Item[], details: MultiSelectDetails) => void) | undefined;
  /** How many can be chosen at most. The other options are then disabled, and the list says why. */
  max?: number | undefined;
  /** Offers to add what was typed when no option has that name. Default `false`. */
  creatable?: boolean | undefined;
  /**
   * Makes the new item, at once or with a promise. When it fails, the text stays and people can try
   * again. Default: the text itself is the item.
   */
  onCreate?: ((text: string) => Item | Promise<Item>) | undefined;
  /** Which options can't be chosen. Default: those with `disabled: true`. */
  isItemDisabled?: ((item: Item) => boolean) | undefined;
  /** Whether an option fits what was typed. `null` shows all: for `items` that your server has filtered. Default: its label has the text in it. */
  filter?: ((item: Item, text: string) => boolean) | null | undefined;
  /** Draws only the rows in view, for thousands of options. Not for groups. Default `false`. */
  virtualized?: boolean | undefined;
  /** The words, in English unless you give others. */
  labels?: Partial<MultiSelectLabels> | undefined;
}

type SharedRootProps =
  | "autoHighlight"
  | "children"
  | "defaultOpen"
  | "disabled"
  | "form"
  | "id"
  | "inputRef"
  | "isItemEqualToValue"
  | "itemToStringLabel"
  | "itemToStringValue"
  | "locale"
  | "loopFocus"
  | "name"
  | "onInputValueChange"
  | "onItemHighlighted"
  | "onOpenChange"
  | "onOpenChangeComplete"
  | "open"
  | "readOnly"
  | "required";

export type MultiSelectProps<Item = unknown> = MultiSelectOwnProps<Item> &
  Pick<BaseCombobox.Root.Props<Item, true>, SharedRootProps>;

const none: Items = [];
const isMarkedDisabled = (item: unknown) =>
  typeof item === "object" && (item as { disabled?: unknown } | null)?.disabled === true;

function MultiSelectRoot({
  items,
  value: valueProp,
  defaultValue = none,
  onValueChange,
  max,
  creatable = false,
  onCreate = (text) => text,
  isItemDisabled = isMarkedDisabled,
  filter,
  virtualized = false,
  labels: ownLabels,
  autoHighlight = true,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onOpenChangeComplete,
  onInputValueChange,
  onItemHighlighted,
  itemToStringLabel,
  itemToStringValue,
  isItemEqualToValue = Object.is,
  children,
  ...props
}: MultiSelectProps): ReactElement {
  const { key, ref } = useFormReset<HTMLInputElement>(undefined, {
    part: "[data-slot=multi-select-frame]",
  });
  const isSame = (a: Items, b: Items) =>
    a.length === b.length && a.every((item, index) => isItemEqualToValue(item, b[index]));
  const [values, setValues] = useResetValue(key, valueProp, defaultValue, isSame);
  const labels = { ...english, ...ownLabels };
  const { announce, region } = useAnnounce();
  const input = useRef<HTMLInputElement | null>(null);
  const onHighlight = useRef<HighlightListener | null>(null);
  const hearHighlight = useCallback((listener: HighlightListener | null) => {
    onHighlight.current = listener;
  }, []);
  const [allRow, setAllRow] = useState<MultiSelectSelectAllProps | null>(null);

  const labelOf = (item: unknown) =>
    item instanceof ExtraItem ? item.text : itemLabel(item, itemToStringLabel);
  const has = (list: Items, item: unknown) => list.some((one) => isItemEqualToValue(item, one));
  const isChosen = (item: unknown) => has(values, item);

  // ---- Open and closed.

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = openProp ?? ownOpen;
  // What was chosen when the list opened stands first, and nothing moves under the pointer after that.
  const [seenOpen, setSeenOpen] = useState(false);
  const [atOpening, setAtOpening] = useState(none);
  if (seenOpen !== isOpen) {
    setSeenOpen(isOpen);
    if (isOpen) setAtOpening(values);
  }
  const changeOpen = (open: boolean, details: OpenDetails) => {
    onOpenChange?.(open, details);
    if (!details.isCanceled) setOwnOpen(open);
  };

  // ---- What is typed, and what fits it.

  const [text, setText] = useState("");
  const [created, setCreated] = useState(none);
  // A reset of the form empties the field.
  const [seenKey, setSeenKey] = useState(key);
  if (seenKey !== key) {
    setSeenKey(key);
    setText("");
  }
  const { contains } = BaseCombobox.useFilter({ multiple: true, locale: props.locale });
  const { compare } = useMemo(
    () => new Intl.Collator(props.locale, { usage: "search", sensitivity: "base" }),
    [props.locale],
  );
  const isNamed = (item: unknown) => compare(labelOf(item).trim(), text) === 0;
  // The app may have put a new item among its own by now.
  const added = created.filter((item) => !has(flatItems(items), item));
  const known =
    added.length === 0
      ? items
      : isGroup(items[0])
        ? [...items, { items: added }]
        : [...items, ...added];
  const shown = arrangeItems(
    known,
    text
      ? {
          fits: (item) =>
            filter === null || (filter ? filter(item, text) : contains(item, text, labelOf)),
          // Enter takes the first, and "Kansas" would give "Arkansas" if that came earlier.
          comesFirst: isNamed,
          movesGroups: true,
        }
      : { comesFirst: (item) => atOpening.length > 0 && has(atOpening, item) },
  );
  const choosable = flatItems(shown).filter((item) => !isItemDisabled(item));
  const missing = choosable.filter((item) => !isChosen(item));
  const room = max === undefined ? Number.POSITIVE_INFINITY : max - values.length;

  // ---- Changes.

  /** The newest value, for an item that takes its time to be made. */
  const latest = useRef(values);
  useIsomorphicLayoutEffect(() => {
    latest.current = values;
  });
  const change = (next: Items, details: MultiSelectDetails): boolean => {
    onValueChange?.([...next], details);
    if (details.isCanceled) return false;
    const names = (list: Items, other: Items) =>
      list.filter((item) => !has(other, item)).map(labelOf);
    const [plus, minus] = [names(next, values), names(values, next)];
    const said = plus.length
      ? labels.added(plus, next.length)
      : minus.length
        ? labels.removed(minus, next.length)
        : "";
    announce(
      plus.length && max !== undefined && next.length >= max
        ? `${said}. ${labels.full(max)}`
        : said,
    );
    latest.current = next;
    setValues(next);
    return true;
  };

  const [attempt, setAttempt] = useState<string>();
  const create = useAsyncAction((_, name: string) => onCreate(name), {
    onSuccess: (item, name) => {
      setCreated((others) => (has(others, item) ? others : [...others, item]));
      const now = latest.current;
      // While it was made, others may have been chosen. And it may be one that was there under another name.
      if (max !== undefined && now.length >= max) announce(labels.full(max));
      else if (!has(now, item)) {
        change([...now, item], changeDetails("none", new Event("create")));
      }
      if (input.current?.value.trim() === name) input.current.select();
    },
    onError: (_, name) => announce(labels.createFailed(name)),
  });

  const chooseExtra = (extra: ExtraItem, event: Event) => {
    if (extra.kind === "create") {
      setAttempt(extra.text);
      create.run(extra.text);
      return;
    }
    const next =
      missing.length > 0
        ? [...values, ...missing]
        : // Those the filter hides stay chosen.
          values.filter((item) => !has(choosable, item));
    change(next, changeDetails("item-press", event));
  };

  // ---- The list.

  const newRow = useMemo(() => new ExtraItem("create", text), [text]);
  const extras: ExtraItem[] = [];
  if (allRow && choosable.length > 0 && missing.length <= room) extras.push(allItem);
  if (creatable && text && room > 0 && !flatItems(known).some(isNamed) && !values.some(isNamed)) {
    extras.push(newRow);
  }
  const entries =
    extras.length === 0
      ? shown
      : isGroup(shown[0])
        ? [...shown, ...extras.map((extra) => ({ items: [extra] }))]
        : [...shown, ...extras];

  return (
    <MultiSelectContext.Provider
      value={{
        values,
        labels,
        entries,
        virtualized,
        labelOf,
        keyOf: (item) =>
          item instanceof ExtraItem
            ? `glowyx:${item.kind}`
            : (itemToStringValue?.(item) ??
              String((item as { value?: unknown } | null)?.value ?? labelOf(item))),
        isChosen,
        isItemDisabled,
        full: room <= 0 ? max : undefined,
        change,
        open: (event) => {
          input.current?.focus();
          const extra = { preventUnmountOnClose: () => {} };
          changeOpen(true, changeDetails<OpenDetails>("trigger-press", event, extra));
        },
        input,
        all: missing.length === 0 || (missing.length < choosable.length && "some"),
        allRow,
        setAllRow,
        creating: create.pending ? attempt : undefined,
        createFailed: create.error && attempt === text ? attempt : undefined,
        hearHighlight,
        typed: text,
        restarted: key > 0,
      }}
    >
      <BaseCombobox.Root
        key={key}
        {...(props as RootProps)}
        multiple
        items={entries}
        // Done above: only here is it known what the filter leaves, for the row that chooses all.
        filter={null}
        autoHighlight={autoHighlight}
        virtualized={virtualized}
        itemToStringLabel={labelOf}
        itemToStringValue={itemToStringValue}
        isItemEqualToValue={(item, value) =>
          item instanceof ExtraItem || value instanceof ExtraItem
            ? item === value
            : isItemEqualToValue(item, value)
        }
        value={values as unknown[]}
        onValueChange={(next, details) => {
          const extra = next.find((item) => item instanceof ExtraItem);
          if (details.reason === "escape-key") {
            // Escape on a closed list would remove all, and keep the key from the dialog around it.
            details.allowPropagation();
            details.cancel();
          } else if (extra) {
            details.cancel();
            chooseExtra(extra as ExtraItem, details.event);
          } else if (next.length > values.length && room <= 0) details.cancel();
          else if (!change(next, details)) details.cancel();
        }}
        open={isOpen}
        onOpenChange={(open, details) => {
          // It stays open after a choice, also with a text in the field. That is marked, so that the
          // next word takes its place.
          if (!open && details.reason === "item-press") {
            details.cancel();
            input.current?.select();
            return;
          }
          changeOpen(open, details);
        }}
        onOpenChangeComplete={(open) => {
          onOpenChangeComplete?.(open);
          // Not before: the options would change places while the list fades out.
          if (!open) setText("");
        }}
        onInputValueChange={(next, details) => {
          const { inputType } = details.event as InputEvent;
          // Spaces alone don't open the list, so nothing would clear them, and they hide the placeholder.
          if (next !== "" && next.trim() === "" && inputType?.startsWith("insert")) {
            details.cancel();
            return;
          }
          onInputValueChange?.(next, details);
          if (details.reason === "input-change" && !details.isCanceled) setText(next.trim());
        }}
        onItemHighlighted={(item, details) => {
          if (!(item instanceof ExtraItem)) onItemHighlighted?.(item, details);
          onHighlight.current?.(details.index, details.reason === "pointer");
        }}
      >
        {children}
      </BaseCombobox.Root>
      {/* Knows the form, as in Combobox. */}
      <input ref={ref} type="hidden" form={props.form} />
      {/* While the list is open, Base UI hides all of the page from screen readers but the field, the
          list and what says that it is live. */}
      {isValidElement<{ "aria-live": string }>(region) &&
        cloneElement(region, { "aria-live": "polite" })}
    </MultiSelectContext.Provider>
  );
}

const allItem = new ExtraItem("all");

/**
 * Holds what is chosen and filters the options as the user types. The list stays open after a choice,
 * and what is chosen stands first when it opens again. When its form resets, it goes back to
 * `defaultValue`.
 */
// The cast gives it a type parameter for the items, which a component would lose.
export const MultiSelect = MultiSelectRoot as <Item = unknown>(
  props: MultiSelectProps<Item>,
) => ReactElement;

// ---- The field.

const frameHeight = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8))",
  md: "min-h-(--glowyx-control-md,--spacing(10))",
  lg: "min-h-(--glowyx-control-lg,--spacing(11))",
};
// With the row's own padding, the text begins where Input's does.
const textStart = { sm: "ps-1.5", md: "ps-1.5", lg: "ps-2.5" };

const iconButtonClasses = [
  "inline-flex shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-transparent text-muted-foreground",
  "focus-visible:outline-hidden transition-[color,background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "hover:bg-(--field-hover,--theme(--color-muted)) hover:text-foreground",
  "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0",
];
const iconButtonSizes = {
  sm: "size-6 last:me-[3px] [&_svg]:size-3.5",
  md: "size-7 last:me-1 [&_svg]:size-4",
  lg: "size-8 last:me-1 [&_svg]:size-4",
};

interface ChipContextValue {
  item: unknown;
  size: FieldSize;
  /** One row, in which a chip isn't squeezed: it shows whole or not at all. */
  isRow: boolean;
  /** Without a button to remove it: the field is disabled or read-only. */
  isFixed: boolean;
  isDisabled: boolean;
  measure: Ref<HTMLSpanElement> | undefined;
  remove: (event: Event) => void;
}

const ChipContext = createContext<ChipContextValue | null>(null);

export interface MultiSelectFieldOwnProps {
  /** The height with one row, as Button's: `sm` is 32px, `md` 40px and `lg` 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** Shows while nothing is chosen. */
  placeholder?: string | undefined;
  /** What is chosen: as chips, as their number, or as a line of text that is cut at the end. The last two keep one row. Default `"chips"`. */
  display?: "chips" | "count" | "text" | undefined;
  /**
   * The most chips that show. The rest are behind a button, as "+3". `"auto"` keeps the field in one
   * row, with as many as fit. Default: all, and the field grows.
   */
  maxChips?: number | "auto" | undefined;
  /** Shows a button that removes all. Default `false`. */
  showClear?: boolean | undefined;
  /** Draws a chip of your own for an item: return a MultiSelectChip. */
  children?: ((item: AnyItem) => ReactNode) | undefined;
}

export type MultiSelectFieldProps = MultiSelectFieldOwnProps &
  Omit<
    BaseCombobox.Input.Props,
    keyof MultiSelectFieldOwnProps | "disabled" | "readOnly" | "required"
  >;

type BaseKeyboardEvent = KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void };

/**
 * The field: what is chosen, and the input that searches. `className` styles the frame; every other
 * prop and `ref` go to the input.
 */
export const MultiSelectField = forwardRef<HTMLInputElement, MultiSelectFieldProps>(
  function MultiSelectField(
    {
      size = "md",
      variant,
      placeholder,
      display = "chips",
      maxChips,
      showClear = false,
      className,
      children = () => <MultiSelectChip />,
      autoFocus,
      onKeyDown,
      "aria-describedby": describedBy,
      ...props
    },
    forwardedRef,
  ) {
    const select = useMultiSelect("MultiSelectField");
    const { values, labels, labelOf, keyOf, change, input } = select;
    const inherited = useContext(FieldVariantContext);
    const inputRef = useMergedRefs(forwardedRef, input);
    const row = useRef<HTMLDivElement>(null);
    const chosenId = useId();
    const isRow = maxChips === "auto";
    const showsChips = display === "chips";
    const { ref, itemRef, moreRef, hidden } = useOverflowItems({
      // The last one is the least room for the input, which never goes.
      count: isRow && showsChips ? values.length + 1 : 0,
      priority: (index) => (index === values.length ? Number.POSITIVE_INFINITY : 0),
    });
    const rowRef = useMergedRefs(row, isRow && showsChips ? ref : undefined);
    const names = values.map(labelOf);
    const isCut = (index: number) => (isRow ? hidden.has(index) : index >= (maxChips ?? Infinity));
    const cut = showsChips ? names.filter((_, index) => isCut(index)) : [];

    /** The buttons in the row that show, from the first chip's to the one for the rest. */
    const stops = () => [
      ...(row.current?.querySelectorAll<HTMLElement>(
        "[data-slot=multi-select-chip]:not([inert]) [data-slot=multi-select-chip-remove],[data-slot=multi-select-more]:not([inert])",
      ) ?? []),
    ];
    const isRtl = (element: Element) => getComputedStyle(element).direction === "rtl";

    const remove = (index: number, event: Event) => {
      const { activeElement } = input.current?.ownerDocument ?? {};
      const hadFocus =
        activeElement !== input.current && row.current?.contains(activeElement ?? null);
      flushSync(() => {
        change(
          values.filter((_, i) => i !== index),
          changeDetails("chip-remove-press", event),
        );
      });
      if (!hadFocus) return;
      // To the neighbour, and to the input when there is none.
      const left = stops();
      (left[Math.min(index, left.length - 1)] ?? input.current)?.focus();
    };

    const onRowKeyDown = (event: KeyboardEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      if (target === input.current || event.ctrlKey || event.metaKey || event.altKey) return;
      const all = stops();
      const at = all.indexOf(target);
      if (at < 0) return;
      const [back, on] = isRtl(target) ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
      if (event.key === back || event.key === on) {
        event.preventDefault();
        (all[event.key === back ? Math.max(at - 1, 0) : at + 1] ?? input.current)?.focus();
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        if (target.dataset.slot === "multi-select-chip-remove") target.click();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        select.open(event.nativeEvent);
      } else if (event.key.length === 1 && event.key !== " ") {
        // What is typed goes where it can be read.
        input.current?.focus();
      }
    };

    const onInputKeyDown = (event: BaseKeyboardEvent) => {
      onKeyDown?.(event);
      const { currentTarget: field, key, repeat } = event;
      if (event.defaultPrevented || field.disabled || field.readOnly) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const isErasing = key === "Backspace" && field.value === "";
      const isLeaving =
        key === (isRtl(field) ? "ArrowRight" : "ArrowLeft") &&
        field.selectionStart === 0 &&
        field.selectionEnd === 0;
      if (!isErasing && !isLeaving) return;
      event.preventBaseUIHandler();
      const all = stops();
      // Held down, it empties the field and stops there. The first press after that only marks the
      // last chip, and the next one removes it.
      if (repeat || all.length === 0) return;
      event.preventDefault();
      const chips = all.filter(({ dataset }) => dataset.slot !== "multi-select-more");
      const last = isErasing ? (chips.at(-1) ?? all.at(-1)) : all.at(-1);
      last?.focus();
    };

    const field = (
      <BaseCombobox.Input
        {...props}
        ref={inputRef}
        data-slot="multi-select-input"
        placeholder={values.length > 0 ? undefined : placeholder}
        aria-describedby={cn(describedBy, values.length > 0 && chosenId) || undefined}
        autoFocus={autoFocus && !select.restarted}
        onKeyDown={onInputKeyDown}
        className={cn(
          // It only takes a new line below the chips when there is something to read in it.
          select.typed || isRow || !showsChips ? "min-w-16" : "min-w-4",
          "flex-1 self-stretch text-ellipsis border-0 bg-transparent text-foreground",
          "outline-none disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:disabled:text-[GrayText]",
          fieldClasses.typing,
          fieldClasses.text[size],
          textStart[size],
          // It stands on the room that is kept for it.
          isRow && showsChips && (size === "lg" ? "-ms-17.5" : "-ms-17"),
        )}
      />
    );

    const draw = (state: { disabled: boolean; readOnly: boolean }) => {
      if (!showsChips) {
        return (
          <div
            className={cn(chipClasses.row[size], "min-h-0 min-w-0 flex-1 flex-nowrap")}
            data-slot="multi-select-row"
          >
            {values.length > 0 && (
              <span
                aria-hidden="true"
                data-slot="multi-select-text"
                className={cn(
                  "min-w-0 truncate",
                  display === "count" && "shrink-0",
                  fieldClasses.text[size],
                  textStart[size],
                )}
              >
                {display === "count" ? labels.count(values.length) : labels.list(names)}
              </span>
            )}
            {field}
          </div>
        );
      }
      return (
        <BaseCombobox.Chips
          ref={rowRef}
          data-slot="multi-select-row"
          onKeyDown={onRowKeyDown}
          className={cn(chipClasses.row[size], "min-h-0 min-w-0 flex-1", isRow && "flex-nowrap")}
        >
          {values.map((item, index) =>
            !isRow && isCut(index) ? null : (
              <ChipContext.Provider
                key={keyOf(item)}
                value={{
                  item,
                  size,
                  isRow,
                  isFixed: state.disabled || state.readOnly,
                  isDisabled: state.disabled,
                  measure: isRow ? itemRef(index) : undefined,
                  remove: (event) => remove(index, event),
                }}
              >
                {children(item)}
              </ChipContext.Provider>
            ),
          )}
          {cut.length > 0 && (
            <button
              type="button"
              ref={isRow ? moreRef : undefined}
              tabIndex={-1}
              data-slot="multi-select-more"
              aria-label={labels.more(cut)}
              disabled={state.disabled}
              onClick={({ nativeEvent }) => select.open(nativeEvent)}
              className={cn(
                chipClasses.chip,
                chipClasses.tone.default,
                chipClasses.size[size],
                "shrink-0 cursor-(--glowyx-cursor-action,pointer) px-2 tabular-nums hover:border-input disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
              )}
            >
              {/* Or a page from right to left writes "3+". */}
              <span dir="ltr">+{cut.length}</span>
            </button>
          )}
          {isRow && (
            <span
              ref={itemRef(values.length)}
              aria-hidden="true"
              data-slot="multi-select-room"
              className="w-16 shrink-0"
            />
          )}
          {field}
        </BaseCombobox.Chips>
      );
    };

    return (
      <BaseCombobox.InputGroup
        data-slot="multi-select-frame"
        className={mergeClassName(
          [
            "relative flex items-center",
            fieldClasses.box,
            fieldClasses.frameStates,
            frameHeight[size],
            fieldVariants[variant ?? inherited],
            "rounded-(--glowyx-multi-select-radius,var(--glowyx-fields-corner,var(--glowyx-radius-field,--theme(--radius-md))))",
          ],
          className,
        )}
        // Only Base UI knows whether a Field disables it.
        render={(frameProps, state) => (
          <div {...frameProps} aria-disabled={state.disabled || undefined}>
            {draw(state)}
            {showClear && values.length > 0 && !state.readOnly && (
              <BaseCombobox.Clear
                data-slot="multi-select-clear"
                aria-label={labels.clear}
                className={cn(iconButtonClasses, iconButtonSizes[size])}
              >
                <XIcon aria-hidden="true" />
              </BaseCombobox.Clear>
            )}
            <BaseCombobox.Trigger
              data-slot="multi-select-trigger"
              aria-label={labels.open}
              // Base UI points it at the field's label, which would win over the name above.
              aria-labelledby={undefined}
              className={cn(iconButtonClasses, iconButtonSizes[size])}
            >
              <ChevronDownIcon aria-hidden="true" />
            </BaseCombobox.Trigger>
            {values.length > 0 && (
              <span id={chosenId} data-slot="multi-select-chosen" className="sr-only">
                {labels.chosen(names)}
              </span>
            )}
          </div>
        )}
      />
    );
  },
);

export interface MultiSelectChipOwnProps {
  /** `primary` is a tint, for one that stands out. Default `"default"`. */
  tone?: ChipTone | undefined;
  /** What stands before the text: an icon, a small picture or a dot. */
  media?: ReactNode | undefined;
  /** Default: the item's label. */
  children?: ReactNode | undefined;
}

export type MultiSelectChipProps = Omit<ComponentPropsWithoutRef<"span">, "children"> &
  MultiSelectChipOwnProps;

/** A chosen item, with a button that removes it. Only for MultiSelectField's function. */
export const MultiSelectChip = forwardRef<HTMLSpanElement, MultiSelectChipProps>(
  function MultiSelectChip(
    { tone = "default", media, className, children, ...props },
    forwardedRef,
  ) {
    const { labels, labelOf } = useMultiSelect("MultiSelectChip");
    const chip = useContext(ChipContext);
    if (!chip)
      throw new Error("Glowyx UI: MultiSelectChip belongs in MultiSelectField's function.");
    const ref = useMergedRefs(forwardedRef, chip.measure);
    const name = labelOf(chip.item);
    return (
      <span
        ref={ref}
        data-slot="multi-select-chip"
        data-disabled={chip.isDisabled ? "" : undefined}
        className={cn(
          chipClasses.chip,
          chipClasses.tone[tone],
          chipClasses.size[chip.size],
          chip.isRow && "max-w-40 shrink-0",
          // The chip is marked and not the small button in it.
          "has-[button:focus-visible]:border-ring has-[button:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[button:focus-visible]:ring-ring",
          "forced-colors:has-[button:focus-visible]:outline-2 forced-colors:has-[button:focus-visible]:outline-[Highlight]",
          className,
        )}
        {...props}
      >
        {media != null && (
          <span
            aria-hidden="true"
            data-slot="multi-select-chip-media"
            className="-ms-1 inline-flex shrink-0 items-center [&>svg]:size-3.5"
          >
            {media}
          </span>
        )}
        <span title={name} data-slot="multi-select-chip-label" className={chipClasses.label}>
          {children ?? name}
        </span>
        {!chip.isFixed && (
          <button
            type="button"
            tabIndex={-1}
            data-slot="multi-select-chip-remove"
            aria-label={labels.remove(name)}
            // The focus stays where it is: on a phone, the keyboard would open else.
            onMouseDown={(event) => event.preventDefault()}
            onClick={({ nativeEvent }) => chip.remove(nativeEvent)}
            className={cn(chipClasses.remove, "focus-visible:ring-0")}
          >
            <XIcon aria-hidden="true" />
          </button>
        )}
      </span>
    );
  },
);

// ---- The list.

export type MultiSelectContentProps = ComboboxContentProps;

/**
 * The popup, as wide as the field. Default: MultiSelectEmpty and MultiSelectList. It says by itself
 * when `max` is reached and when a new item couldn't be added.
 */
export const MultiSelectContent = forwardRef<HTMLDivElement, MultiSelectContentProps>(
  function MultiSelectContent({ children, ...props }, ref) {
    const { full, createFailed, labels } = useMultiSelect("MultiSelectContent");
    const note =
      createFailed !== undefined
        ? labels.createFailed(createFailed)
        : full !== undefined && labels.full(full);
    return (
      <ComboboxContent ref={ref} data-slot="multi-select-content" {...props}>
        {children ?? (
          <>
            <MultiSelectEmpty />
            <MultiSelectList />
          </>
        )}
        {note && (
          <p
            data-slot="multi-select-note"
            className={cn(
              "-mx-1 mt-1 -mb-1 border-border border-t px-3 py-2 text-sm",
              createFailed === undefined ? "text-muted-foreground" : "text-destructive",
            )}
          >
            {note}
          </p>
        )}
      </ComboboxContent>
    );
  },
);

/** Where a row stands in a list that draws only those in view. */
const RowContext = createContext<{
  index: number;
  gap: number;
  count: number;
  measure: (element: Element | null) => void;
} | null>(null);

export interface MultiSelectListOwnProps {
  /** Draws an option, or a group when `items` are groups. Default: a MultiSelectItem with its label. */
  children?: ((item: AnyItem, index: number) => ReactNode) | undefined;
}

export type MultiSelectListProps = Omit<BaseCombobox.List.Props, "children"> &
  MultiSelectListOwnProps;

/** The options that fit what was typed. */
export const MultiSelectList = forwardRef<HTMLDivElement, MultiSelectListProps>(
  function MultiSelectList({ children, className, ...props }, forwardedRef) {
    const { entries, virtualized, keyOf } = useMultiSelect("MultiSelectList");
    const drawEntry = (entry: unknown, index: number): ReactNode => {
      if (!isGroup(entry)) return <MultiSelectItem key={keyOf(entry)} value={entry} />;
      // One without a label holds what was added here.
      const { label } = entry as { label?: unknown };
      return (
        <MultiSelectGroup key={`group:${label ?? index}`}>
          {label != null && <MultiSelectGroupLabel>{String(label)}</MultiSelectGroupLabel>}
          {entry.items.map(drawEntry)}
        </MultiSelectGroup>
      );
    };
    const own = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(forwardedRef, own);
    const draw = (entry: unknown, index: number) => {
      const extra = extraOf(entry);
      if (extra) return <ExtraRow key={extra.kind} extra={extra} />;
      return children ? children(entry, index) : drawEntry(entry, index);
    };
    return (
      <ComboboxList
        ref={ref}
        data-slot="multi-select-list"
        // Room for the row at the end, which covers what is under it.
        className={mergeClassName("has-[[data-slot=multi-select-all]]:scroll-pb-9", className)}
        {...props}
      >
        {virtualized ? (
          <VirtualRows entries={entries} keyOf={keyOf} draw={draw} scroller={own} />
        ) : (
          draw
        )}
      </ComboboxList>
    );
  },
);

function VirtualRows({
  entries,
  keyOf,
  draw,
  scroller,
}: {
  entries: Items;
  keyOf: (item: unknown) => string;
  draw: (entry: unknown, index: number) => ReactNode;
  scroller: RefObject<HTMLDivElement | null>;
}): ReactElement {
  const { hearHighlight } = useMultiSelect("MultiSelectList");
  const [active, setActive] = useState(-1);
  /** The row that the keys have just led to. */
  const byKey = useRef(-1);
  // The row that chooses all stays in view, so it has to be there.
  const kept = [active, entries.lastIndexOf(allItem)];
  const { items, before, after, scrollToIndex } = useVirtualRows({
    count: entries.length,
    getKey: (index) => keyOf(entries[index]),
    estimate: 32,
    scroller,
    keep: kept.filter((index) => index >= 0 && index < entries.length),
  });
  useIsomorphicLayoutEffect(() => {
    hearHighlight((index, byPointer) => {
      byKey.current = byPointer ? -1 : index;
      setActive(index);
      if (index >= 0 && !byPointer) scrollToIndex(index, { align: "nearest" });
    });
    return () => hearHighlight(null);
  }, [hearHighlight, scrollToIndex]);
  useIsomorphicLayoutEffect(() => {
    if (byKey.current !== active) return;
    byKey.current = -1;
    // Out from under that row: this heeds the list's scroll padding, which the hook knows nothing of.
    scroller.current
      ?.querySelector(`[aria-posinset="${active + 1}"]`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [active, scroller]);
  return (
    <div data-slot="multi-select-rows" style={{ paddingTop: before, paddingBottom: after }}>
      {items.map(({ index, key, gap, measure }) => (
        <RowContext.Provider key={key} value={{ index, gap, count: entries.length, measure }}>
          {draw(entries[index], index)}
        </RowContext.Provider>
      ))}
    </div>
  );
}

export type MultiSelectItemProps = Omit<BaseCombobox.Item.Props, "disabled" | "index">;

/** An option with a checkbox. Without children it shows its label. */
export const MultiSelectItem = forwardRef<HTMLElement, MultiSelectItemProps>(
  function MultiSelectItem({ value, className, style, children, ...props }, forwardedRef) {
    const { isChosen, isItemDisabled, full, labelOf, typed } = useMultiSelect("MultiSelectItem");
    const row = useContext(RowContext);
    const shared = useMergedRefs(forwardedRef, row?.measure);
    // A new one for each text, so that Enter finds the option that has just come first: ComboboxItem
    // says why. A row that knows its place has no need of it.
    const text = row ? "" : typed;
    // biome-ignore lint/correctness/useExhaustiveDependencies: a new function for each text
    const ref = useCallback(
      (element: HTMLElement | null) => shared(element),
      // eslint-disable-next-line -- what it depends on is chosen on purpose
      [shared, text],
    );
    return (
      <BaseCombobox.Item
        ref={ref as Ref<HTMLDivElement>}
        data-slot="multi-select-item"
        value={value}
        index={row?.index}
        aria-setsize={row?.count}
        aria-posinset={row ? row.index + 1 : undefined}
        disabled={isItemDisabled(value) || (full !== undefined && !isChosen(value))}
        className={mergeClassName(cn(popupClasses.item, "pe-2"), className)}
        style={row?.gap ? { marginTop: row.gap, ...(style as object) } : style}
        {...props}
      >
        <span
          aria-hidden="true"
          data-slot="multi-select-mark"
          className={choiceClasses.mark.square}
        >
          <BaseCombobox.ItemIndicator data-slot="multi-select-item-indicator">
            <CheckIcon />
          </BaseCombobox.ItemIndicator>
        </span>
        {children ?? (
          <span className="min-w-0 flex-1" data-slot="multi-select-item-label">
            {labelOf(value)}
          </span>
        )}
      </BaseCombobox.Item>
    );
  },
);

/** The row that chooses all, and the one that adds what was typed. */
function ExtraRow({ extra }: { extra: ExtraItem }): ReactElement | null {
  const { labels, creating, all, allRow } = useMultiSelect("MultiSelectList");
  const row = useContext(RowContext);
  if (extra.kind === "create") {
    const isMaking = creating === extra.text;
    return (
      <BaseCombobox.Item
        ref={row?.measure}
        index={row?.index}
        data-slot="multi-select-create"
        value={extra}
        disabled={creating !== undefined}
        style={row?.gap ? { marginTop: row.gap } : undefined}
        className={cn(popupClasses.item, "pe-2")}
      >
        {isMaking ? <Spinner label="" className="size-4" /> : <PlusIcon aria-hidden="true" />}
        <span className="min-w-0 flex-1" data-slot="multi-select-item-label">
          {isMaking ? labels.creating(extra.text) : labels.create(extra.text)}
        </span>
      </BaseCombobox.Item>
    );
  }
  const { label = "Select all", className, ...props } = allRow ?? {};
  const drawn = (
    <BaseCombobox.Item
      ref={row?.measure}
      index={row?.index}
      data-slot="multi-select-all"
      value={extra}
      aria-selected={all === true}
      data-selected={all === true ? "" : undefined}
      className={cn(
        popupClasses.item,
        // In view however long the list is.
        "sticky bottom-0 z-10 mt-1 bg-popover pe-2 before:absolute before:inset-x-0 before:-top-1 before:border-border before:border-t",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot="multi-select-mark"
        data-checked={all ? "" : undefined}
        className={choiceClasses.mark.square}
      >
        {all === true ? <CheckIcon /> : all === "some" && <MinusIcon />}
      </span>
      <span className="min-w-0 flex-1" data-slot="multi-select-item-label">
        {label}
      </span>
    </BaseCombobox.Item>
  );
  if (!row?.gap) return drawn;
  return (
    <>
      {/* The room is no margin here: what sticks can't leave the place of its margin. */}
      <div role="presentation" style={{ height: row.gap }} />
      {drawn}
    </>
  );
}

export interface MultiSelectSelectAllOwnProps {
  /** Default `"Select all"`. */
  label?: string | undefined;
}

export type MultiSelectSelectAllProps = MultiSelectSelectAllOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, "children">;

/**
 * Adds a row to the end of the list that chooses all options that fit what was typed, or removes them
 * again. Put it anywhere in MultiSelectContent. It leaves out what is disabled, and isn't there when
 * `max` leaves too little room.
 */
export function MultiSelectSelectAll(props: MultiSelectSelectAllProps): null {
  const { setAllRow } = useMultiSelect("MultiSelectSelectAll");
  // It is drawn in the list, as only an option there can be reached with the arrow keys. `props` is
  // another object only when the page draws this again, and not when the list does.
  useIsomorphicLayoutEffect(() => setAllRow(props), [setAllRow, props]);
  useIsomorphicLayoutEffect(() => () => setAllRow(null), [setAllRow]);
  return null;
}

export type MultiSelectEmptyProps = ComboboxEmptyProps;

/** What shows when nothing fits the text. Leave it in place always, so that screen readers read it out. */
export const MultiSelectEmpty = forwardRef<HTMLDivElement, MultiSelectEmptyProps>(
  function MultiSelectEmpty({ children = "No matches", ...props }, ref) {
    return (
      <ComboboxEmpty ref={ref} data-slot="multi-select-empty" {...props}>
        {children}
      </ComboboxEmpty>
    );
  },
);

export type MultiSelectStatusProps = BaseCombobox.Status.Props;

/** What the list is waiting for, or what went wrong: read out when it changes. Leave it in place, empty if there is nothing to say. */
export const MultiSelectStatus = forwardRef<HTMLDivElement, MultiSelectStatusProps>(
  function MultiSelectStatus({ className, ...props }, ref) {
    return (
      <BaseCombobox.Status
        ref={ref}
        data-slot="multi-select-status"
        className={mergeClassName(
          "flex items-center gap-2 px-2 py-1.5 text-muted-foreground text-sm empty:p-0",
          className,
        )}
        {...props}
      />
    );
  },
);

export type MultiSelectGroupProps = ComboboxGroupProps;

/** Options that belong together. */
export const MultiSelectGroup = forwardRef<HTMLDivElement, MultiSelectGroupProps>(
  function MultiSelectGroup(props, ref) {
    return <ComboboxGroup ref={ref} data-slot="multi-select-group" {...props} />;
  },
);

export type MultiSelectGroupLabelProps = ComboboxGroupLabelProps;

/** Names a group. Must sit inside a MultiSelectGroup. */
export const MultiSelectGroupLabel = forwardRef<HTMLDivElement, MultiSelectGroupLabelProps>(
  function MultiSelectGroupLabel(props, ref) {
    return <ComboboxGroupLabel ref={ref} data-slot="multi-select-group-label" {...props} />;
  },
);
