"use client";

import { cn } from "cn";
import { ChevronLeftIcon, PlusIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPartContext } from "../../hooks/part-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useDebouncedCallback } from "../../hooks/use-debounced-callback.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsCut } from "../../hooks/use-is-cut.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  beginCondition,
  filterText,
  isEmptyValue,
  isSameCondition,
  listOf,
  needsValue,
  placesOf,
  putCondition,
  withEdited,
  withEnd,
  withOperator,
  withOrder,
} from "../../lib/filter-bar-conditions.js";
import { findText } from "../../lib/find-text.js";
import {
  isConditionComplete,
  operatorsFor,
  type QueryCondition,
  type QueryField,
  type QueryOption,
  type QueryWords,
} from "../../lib/query-conditions.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { Button, type ButtonProps } from "./button.js";
import { Input } from "./input.js";
import { Listbox, ListboxEmpty, ListboxItem, ListboxSearch } from "./listbox.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { NumberField } from "./number-field.js";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  type PopoverProps,
  PopoverTitle,
  PopoverTrigger,
} from "./popover.js";
import { ScrollFade } from "./scroll-fade.js";

/** What the bar says by itself. The operators and sentences are in `words`. */
export interface FilterBarLabels {
  /** The name of the group. Default "Filters". */
  filters: string;
  /** Leads from a field back to the list of fields. Default "All fields". */
  back: string;
  /** The search over a long list: "Search Status", or "Search Filter" over the fields. */
  search: (name: string) => string;
  /** Said once typing in the search rests. Default "12 found". */
  found: (count: number) => string;
  /** Nothing has what was typed. Default "Nothing found". */
  noMatch: string;
  /** Not all options are drawn. Default "200 of 1,240 shown. Search for the others." */
  more: (shown: string, total: string) => string;
  /** The choice of an operator, before a field's name for screen readers. Default "Condition". */
  operator: string;
  /** The two ends of a range. Default "From" and "To". */
  from: string;
  to: string;
  /** What a yes-or-no field lets people choose. Default "Yes" and "No". */
  yes: string;
  no: string;
  /** In place of three values and more. Default "3 chosen". */
  chosen: (count: number) => string;
  /** The operators beside such a number, by their name: `{ is: "is any of" }`. */
  several: Readonly<Record<string, string>>;
  /** The button of a pinned field without a condition. Default "Filter by Status". */
  set: (field: string) => string;
  /** The button with the operator. Default "Change operator: is". */
  changeOperator: (operator: string) => string;
  /** The button with the value. Default "Change value: Open". */
  changeValue: (value: string) => string;
  /** The cross. Default "Remove filter: Status". */
  remove: (field: string) => string;
  /** Read with a condition that can't be tested, such as one on a field that is gone. */
  broken: string;
  /** Said aloud afterwards. Default "Filter added: Status is Open. 2 filters." */
  added: (filter: string, count: number) => string;
  changed: (filter: string, count: number) => string;
  removed: (filter: string, count: number) => string;
  /** Said after "Clear all". Default "All filters removed". */
  cleared: string;
}

const filters = (count: number) => (count === 1 ? "1 filter." : `${count} filters.`);

const english: FilterBarLabels = {
  filters: "Filters",
  back: "All fields",
  search: (name) => `Search ${name}`,
  found: (count) => `${count.toLocaleString("en-US")} found`,
  noMatch: "Nothing found",
  more: (shown, total) => `${shown} of ${total} shown. Search for the others.`,
  operator: "Condition",
  from: "From",
  to: "To",
  yes: "Yes",
  no: "No",
  chosen: (count) => `${count.toLocaleString("en-US")} chosen`,
  several: {},
  set: (field) => `Filter by ${field}`,
  changeOperator: (operator) => `Change operator: ${operator}`,
  changeValue: (value) => `Change value: ${value}`,
  remove: (field) => `Remove filter: ${field}`,
  broken: "Has no effect",
  added: (filter, count) => `Filter added: ${filter}. ${filters(count)}`,
  changed: (filter, count) => `Filter changed: ${filter}. ${filters(count)}`,
  removed: (filter, count) => `Filter removed: ${filter}. ${filters(count)}`,
  cleared: "All filters removed",
};

export interface FilterBarChange {
  reason: "add" | "change" | "remove" | "clear";
  /** The condition that was added, changed or removed. Not there for "clear". */
  condition?: QueryCondition | undefined;
}

export interface FilterBarOwnProps {
  /** What people can filter by. Its types and tests are those of `query-conditions`. */
  fields: readonly QueryField[];
  /** The conditions, when you keep them yourself. */
  value?: readonly QueryCondition[] | undefined;
  /** The conditions at the start, when you don't. Default none. */
  defaultValue?: readonly QueryCondition[] | undefined;
  /**
   * Runs with all conditions once one is whole, and never for half of one. What is typed waits for
   * Enter or a pause of 400 ms.
   */
  onValueChange?: ((value: QueryCondition[], change: FilterBarChange) => void) | undefined;
  /** Chips of 28 or 32px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Chips with a line around them, or with a fill. Default `"outline"`. */
  variant?: "outline" | "soft" | undefined;
  /** Whether chips without room go on in the next line, or the row scrolls. Default `"wrap"`. */
  overflow?: "wrap" | "scroll" | undefined;
  /** The ids of fields that always show a chip, before the others and in this order. */
  pinned?: readonly string[] | undefined;
  /** The button that adds a condition. Default `"Filter"`. */
  addLabel?: string | undefined;
  /** The button that removes all. Default `"Clear all"`. */
  clearLabel?: string | undefined;
  /** Puts all of it out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows the conditions only. Pinned fields without one don't show then. Default `false`. */
  readOnly?: boolean | undefined;
  /** Everything else that the bar says, for another language. */
  labels?: Partial<FilterBarLabels> | undefined;
  /** The operators and sentences, as `queryToText` takes them. */
  words?: QueryWords | undefined;
  /** For numbers, days and lists. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** An arrangement of your own, of FilterChip, FilterAdd and FilterClear. Default: all of them. */
  children?: ReactNode | undefined;
}

export type FilterBarProps = FilterBarOwnProps &
  Omit<PartProps<"div">, keyof FilterBarOwnProps | "onChange">;

interface Bar {
  fields: readonly QueryField[];
  conditions: readonly QueryCondition[];
  labels: FilterBarLabels;
  text: Parameters<typeof filterText>[2];
  addLabel: string;
  clearLabel: string;
  size: "sm" | "md";
  variant: "outline" | "soft";
  disabled: boolean;
  readOnly: boolean;
  remove: (condition: QueryCondition, event: MouseEvent<HTMLElement>) => void;
  clear: () => void;
}

const [BarProvider, useBar] = createPartContext<Bar>("FilterBar");

/** What the popup is for now. */
interface Edit {
  stage: "fields" | "operator" | "value";
  condition?: QueryCondition | undefined;
  /** The condition as it was when the popup opened. */
  before?: QueryCondition | undefined;
  /** It came from FilterAdd, whose list of fields it can go back to. */
  isAdding: boolean;
  /** Something was typed, which Escape takes back. A tick in a list stays. */
  isTyped: boolean;
}

/** How long typing has to pause, in milliseconds. */
const PAUSE = 400;
/** So many options are drawn at most, and from the second number on they can be searched. */
const MOST = 200;
const SEARCHED_FROM = 8;

const isList = ({ kind, editor }: QueryField) =>
  !editor && (kind === "choice" || kind === "boolean");

/**
 * The place of a button, kept while the popup is open. Chips that come and grow push the button on, and
 * the popup would run away under the finger that ticks.
 */
function placeOf(button: Element, bar: Element): PopoverContentProps["anchor"] {
  const { width, height, left, top } = button.getBoundingClientRect();
  const then = bar.getBoundingClientRect();
  return {
    contextElement: bar,
    getBoundingClientRect() {
      const now = bar.getBoundingClientRect();
      // Another width breaks the lines anew, and then the button knows better.
      if (now.width !== then.width && button.isConnected) return button.getBoundingClientRect();
      const x = left + now.left - then.left;
      const y = top + now.top - then.top;
      return {
        ...{ x, y, width, height },
        ...{ left: x, top: y, right: x + width, bottom: y + height },
      } as DOMRect;
    },
  };
}

/** Conditions as chips: add one, change its operator or value, take it away. */
export const FilterBar = forwardRef<HTMLElement, FilterBarProps>(function FilterBar(
  {
    fields,
    value,
    defaultValue = [],
    onValueChange,
    size = "md",
    variant = "outline",
    overflow = "wrap",
    pinned,
    addLabel = "Filter",
    clearLabel = "Clear all",
    disabled = false,
    readOnly = false,
    labels: ownLabels,
    words,
    locale: ownLocale,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const locale = useFormatLocale(ownLocale);
  const labels = useMemo(() => ({ ...english, ...ownLabels }), [ownLabels]);
  const { chosen, several } = labels;
  const text = useMemo(
    () => ({ locale, words, chosen, several }),
    [locale, words, chosen, several],
  );
  const { announce, region } = useAnnounce();
  const [conditions, setConditions] = useControllableState<
    readonly QueryCondition[],
    [FilterBarChange]
  >({
    value,
    defaultValue,
    onValueChange: (next, change) => onValueChange?.([...next], change),
  });

  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Edit>({ stage: "fields", isAdding: true, isTyped: false });
  const [anchor, setAnchor] = useState<PopoverContentProps["anchor"]>(undefined);
  /** The newest one at once: a press may choose a value and close the popup in one go. */
  const latest = useRef(edit);
  const update = (next: Edit) => {
    latest.current = next;
    setEdit(next);
  };

  // ---- Where the focus goes when its chip has gone.

  /** Which chip in the row is being taken away: its place, and its condition unless all of them go. */
  const leaving = useRef<{ at: number; id?: string | undefined } | null>(null);
  const hasMoved = useRef(false);
  const chips = () => [
    ...(root.current?.querySelectorAll<HTMLElement>("[data-slot=filter-chip]") ?? []),
  ];
  // Once the row has other chips.
  useIsomorphicLayoutEffect(() => {
    const gone = leaving.current;
    if (!gone || !root.current) return;
    // An owner may ask a server first, or keep it.
    if (conditions.some(({ id }) => gone.id === undefined || id === gone.id)) return;
    leaving.current = null;
    const active = root.current.ownerDocument.activeElement;
    const isHere = [root.current, popup.current].some((one) => one?.contains(active));
    // Whoever has gone elsewhere meanwhile stays there.
    if (!isHere && active && active !== root.current.ownerDocument.body) return;
    const next = chips()[gone.at];
    const target =
      next?.querySelector<HTMLElement>("[data-slot=filter-chip-remove]") ??
      (next && tabbableIn(next)[0]) ??
      root.current.querySelector<HTMLElement>("[data-slot=filter-add]") ??
      root.current;
    hasMoved.current = true;
    target.focus();
  }, [conditions]);

  // ---- The conditions. Each change is made to the newest ones, also twice in one event.

  const sentence = (condition: QueryCondition) => filterText(condition, fields, text).sentence;

  /** The one that was handed on last. */
  const handedOn = useRef<QueryCondition>(undefined);
  /** Hands on a whole condition, and says how many there are then. */
  const commit = (condition: QueryCondition) => {
    let count = 0;
    handedOn.current = condition;
    const isThere = conditions.some(({ id }) => id === condition.id);
    setConditions(
      (last) => {
        const same = last.find(({ id }) => id === condition.id);
        const next =
          same && isSameCondition(same, condition) ? last : putCondition(last, condition);
        count = next.length;
        return next;
      },
      { reason: isThere ? "change" : "add", condition },
    );
    return count;
  };
  const drop = (condition: QueryCondition) => {
    let count = 0;
    setConditions(
      (last) => {
        const next = last.filter(({ id }) => id !== condition.id);
        count = next.length;
        return count === last.length ? last : next;
      },
      { reason: "remove", condition },
    );
    return count;
  };
  const later = useDebouncedCallback(commit, PAUSE);

  const remove = useStableCallback((condition: QueryCondition, event: MouseEvent<HTMLElement>) => {
    const chip = event.currentTarget.closest<HTMLElement>("[data-slot=filter-chip]");
    leaving.current = chip && { at: chips().indexOf(chip), id: condition.id };
    announce(labels.removed(sentence(condition), drop(condition)));
  });
  const clear = useStableCallback(() => {
    leaving.current = { at: Number.POSITIVE_INFINITY };
    setConditions([], { reason: "clear" });
    announce(labels.cleared);
  });

  // ---- The popup.

  // An owner who keeps them as text, in an address, gives them other ids. The popup goes on with its own.
  useIsomorphicLayoutEffect(() => {
    const { condition, before } = latest.current;
    if (!open || !condition || conditions.some(({ id }) => id === condition.id)) return;
    const twin = conditions.filter(
      (one) => one.field === condition.field && isSameCondition(one, handedOn.current),
    );
    const id = twin.at(-1)?.id;
    if (id === undefined) return;
    update({
      ...latest.current,
      condition: { ...condition, id },
      before: before && { ...before, id },
    });
  }, [conditions]);

  /** The condition as it stands in the popup now. What is typed waits for a pause. */
  const put = (condition: QueryCondition, isTyped = false) => {
    update({ ...latest.current, condition, isTyped: isTyped || latest.current.isTyped });
    later.cancel();
    if (!isConditionComplete(condition, fields)) return;
    if (isTyped) later(condition);
    else commit(condition);
  };

  /** Puts in order what the popup leaves behind: a condition is whole, or as it was, or gone. */
  const finish = (isCanceled = false) => {
    later.cancel();
    const { before, isTyped } = latest.current;
    const condition = latest.current.condition && withOrder(latest.current.condition);
    if (!condition) return;
    let after: QueryCondition | undefined = before;
    if (isCanceled && isTyped) {
      if (before) commit(before);
      else drop(condition);
      return;
    }
    if (isConditionComplete(condition, fields)) after = condition;
    // Emptied, and not only halfway to another operator.
    else if (before?.operator === condition.operator && isEmptyValue(condition.value)) {
      after = undefined;
    }
    if (after) {
      const count = commit(after);
      if (!isSameCondition(before, after)) {
        announce(labels[before ? "changed" : "added"](sentence(after), count));
      }
    } else if (!before) {
      // Ticked, and all of it taken off again.
      if (isEmptyValue(condition.value)) drop(condition);
    } else {
      const at = chips().findIndex((chip) => chip.dataset.condition === before.id);
      leaving.current = at < 0 ? null : { at, id: before.id };
      announce(labels.removed(sentence(before), drop(before)));
    }
  };
  const close = () => {
    finish();
    setOpen(false);
  };

  const onOpenChange: PopoverProps["onOpenChange"] = (isOpen, { reason, trigger }) => {
    // Also when another chip is pressed while the popup is open.
    if (open) finish(reason === "escape-key");
    setOpen(isOpen);
    if (!isOpen || !trigger || !root.current) return;
    hasMoved.current = false;
    setAnchor(placeOf(trigger, root.current));
    const { condition: id, field: name } =
      trigger.closest<HTMLElement>("[data-slot=filter-chip]")?.dataset ?? {};
    const before = conditions.find((condition) => condition.id === id);
    const field = fields.find((one) => one.id === (before?.field ?? name));
    const isOperator = (trigger as HTMLElement).dataset.part === "operator";
    update({
      stage: !field ? "fields" : isOperator ? "operator" : "value",
      condition: before ?? (field && beginCondition(field, conditions)),
      before,
      isAdding: !field,
      isTyped: false,
    });
  };

  const { stage, condition, before, isAdding } = edit;
  const field = fields.find(({ id }) => id === condition?.field);
  /** What takes the focus. A text in it is selected, so that typing begins a new one. */
  const main = () => {
    const place = popup.current?.querySelector("[data-slot=filter-bar-value]");
    const [first] = place ? tabbableIn(place) : [];
    if (first instanceof HTMLInputElement) first.select();
    return first;
  };
  const place = `${stage} ${field?.id}`;
  const lastPlace = useRef(place);
  // What had the focus has gone with the step before. Opening is the popup's own affair.
  useIsomorphicLayoutEffect(() => {
    if (lastPlace.current === place) return;
    lastPlace.current = place;
    if (open && popup.current) (main() ?? popup.current).focus();
  });

  const lists = { size, labels, locale };
  let body: ReactNode;
  if (stage === "fields" || !field || !condition) {
    body = (
      <PickList
        {...lists}
        name={addLabel}
        options={fields.map(({ id, label }) => ({ value: id, label }))}
        onPick={([id]) => {
          const next = fields.find((one) => one.id === id);
          if (!next) return;
          const begun = beginCondition(next, conditions);
          update({
            ...latest.current,
            stage: "value",
            condition: begun,
            before: conditions.find((one) => one.id === begun.id),
          });
        }}
      />
    );
  } else if (stage === "operator") {
    body = (
      <PickList
        {...lists}
        name={`${field.label}: ${labels.operator}`}
        isShort
        options={operatorsFor(field, words)}
        chosen={[condition.operator]}
        onPick={([operator = ""]) => {
          const next = withOperator(condition, field, operator);
          put(next);
          if (isConditionComplete(next, fields)) close();
          else update({ ...latest.current, stage: "value" });
        }}
      />
    );
  } else {
    body = (
      <ValueEditor
        {...lists}
        key={field.id}
        field={field}
        condition={condition}
        onPut={put}
        close={close}
      />
    );
  }
  const operators = field ? operatorsFor(field, words) : [];

  // ---- The row.

  const drawn = useMemo(
    () => (
      <>
        {placesOf(conditions, pinned ?? []).map((one) => (
          <FilterChip key={one.key} field={one.field} condition={one.condition} />
        ))}
        <FilterAdd />
        <FilterClear />
      </>
    ),
    [conditions, pinned],
  );
  const row = cn(
    "flex min-w-0 items-center",
    size === "sm"
      ? "gap-(--glowyx-filter-bar-gap,--spacing(1.5))"
      : "gap-(--glowyx-filter-bar-gap,--spacing(2))",
    overflow === "scroll"
      ? // The room keeps the focus ring of a chip from being cut off.
        "-m-1.5 p-1.5 [scrollbar-width:none] *:shrink-0 [&::-webkit-scrollbar]:hidden"
      : "flex-wrap",
  );
  const content = children ?? drawn;
  const bar = usePart(
    "div",
    "filter-bar",
    "relative w-full min-w-0 outline-none",
    {
      ...props,
      children: (
        <>
          {overflow === "scroll" ? (
            <ScrollFade axis="x" size={6} data-slot="filter-bar-row" className={row}>
              {content}
            </ScrollFade>
          ) : (
            <div data-slot="filter-bar-row" className={row}>
              {content}
            </div>
          )}
          {region}
        </>
      ),
    },
    ref,
    {
      role: "group",
      "aria-label": labels.filters,
      // Takes the focus when the last button in it has gone.
      tabIndex: -1,
      "data-size": size,
      "data-variant": variant,
      "data-disabled": disabled ? "" : undefined,
      "data-readonly": readOnly ? "" : undefined,
    },
  );

  return (
    <BarProvider
      value={{
        fields,
        conditions,
        labels,
        text,
        addLabel,
        clearLabel,
        size,
        variant,
        disabled,
        readOnly,
        remove,
        clear,
      }}
    >
      <Popover open={open} onOpenChange={onOpenChange}>
        {bar}
        <PopoverContent
          ref={popup}
          size="sm"
          align="start"
          anchor={anchor}
          className="gap-2 p-2"
          // Under a finger the keyboard would cover half of the screen unasked.
          initialFocus={(type) => (type !== "touch" && main()) || popup.current}
          finalFocus={() => !hasMoved.current}
        >
          {stage === "value" && field ? (
            <div data-slot="filter-bar-heading" className="flex min-h-7 items-center gap-1 px-1">
              {isAdding && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={labels.back}
                  className="-ms-1"
                  onClick={() => {
                    finish();
                    update({ stage: "fields", isAdding, isTyped: false });
                  }}
                >
                  <ChevronLeftIcon
                    aria-hidden="true"
                    data-slot="filter-bar-back-icon"
                    className="rtl:-scale-x-100"
                  />
                </Button>
              )}
              <PopoverTitle className="wrap-anywhere min-w-0">{field.label}</PopoverTitle>
            </div>
          ) : (
            <PopoverTitle className="sr-only">
              {stage === "operator" && field ? `${field.label}: ${labels.operator}` : addLabel}
            </PopoverTitle>
          )}
          {stage === "value" &&
            field &&
            condition &&
            !before &&
            !isList(field) &&
            operators.length > 1 && (
              <NativeSelect
                size="sm"
                aria-label={`${field.label}: ${labels.operator}`}
                value={condition.operator}
                onValueChange={(operator) => put(withOperator(condition, field, operator))}
              >
                {operators.map((one) => (
                  <NativeSelectOption key={one.value} value={one.value}>
                    {one.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          {body}
        </PopoverContent>
      </Popover>
    </BarProvider>
  );
});

// ---- What stands in the popup.

interface ListLook {
  size: "sm" | "md";
  labels: FilterBarLabels;
  locale: Intl.LocalesArgument;
}

/** Fields, operators and options are all chosen from the same list, with a search once it is long. */
function PickList({
  name,
  options,
  chosen = [],
  multiple = false,
  isShort = false,
  onPick,
  size,
  labels,
  locale,
}: ListLook & {
  name: string;
  options: readonly QueryOption[];
  chosen?: readonly string[] | undefined;
  multiple?: boolean | undefined;
  /** Nobody has to search it. */
  isShort?: boolean | undefined;
  /** With one, or with all that are ticked now. */
  onPick: (values: readonly string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const asked = query.split(/\s+/).filter(Boolean);
  const found = options.filter(({ label }) =>
    asked.every((word) => findText(label, word, { terms: "phrase", limit: 1 }).length > 0),
  );
  const shown = found.slice(0, MOST);
  const write = (count: number) => new Intl.NumberFormat(locale).format(count);
  const pick = (value: string | string[] | null) => {
    if (value !== null) onPick(typeof value === "string" ? [value] : value);
  };
  return (
    <div data-slot="filter-bar-value" className="flex flex-col gap-1">
      <Listbox<string, boolean>
        aria-label={name}
        variant="plain"
        size={size}
        maxHeight="16rem"
        multiple={multiple}
        value={multiple ? [...chosen] : (chosen[0] ?? null)}
        onValueChange={pick}
        // The one that is chosen already is an answer too, and closes the popup.
        {...(!multiple && {
          onItemAction: pick,
          onClick: ({ target }) => {
            if ((target as Element).closest("[aria-selected=true]")) pick(chosen[0] ?? null);
          },
        })}
        filter={null}
        query={query}
        onQueryChange={setQuery}
        search={
          !isShort &&
          options.length >= SEARCHED_FROM && (
            <ListboxSearch
              aria-label={labels.search(name)}
              placeholder={labels.search(name)}
              resultsLabel={labels.found}
              className="mb-1"
            />
          )
        }
        empty={<ListboxEmpty>{labels.noMatch}</ListboxEmpty>}
      >
        {shown.map(({ value, label, icon }) => (
          <ListboxItem key={value} value={value} label={label} icon={icon}>
            {label}
          </ListboxItem>
        ))}
      </Listbox>
      {found.length > shown.length && (
        <p data-slot="filter-bar-more" className="px-2 text-muted-foreground text-xs">
          {labels.more(write(shown.length), write(found.length))}
        </p>
      )}
    </div>
  );
}

/** What an operator needs, by the kind of the field, or the field's own editor. */
function ValueEditor({
  field,
  condition,
  onPut,
  close,
  ...look
}: ListLook & {
  field: QueryField;
  condition: QueryCondition;
  onPut: (condition: QueryCondition, isTyped?: boolean) => void;
  close: () => void;
}) {
  const id = useId();
  const { labels, locale, size } = look;
  const { kind, label, options = [] } = field;
  const values = listOf(condition.value);
  const chosen = values.map(String);
  // Of a saved filter: options that are gone, which can only be taken off here.
  const [others] = useState(() =>
    chosen.filter((value) => !options.some((option) => option.value === value)),
  );
  if (!needsValue(field, condition.operator)) return null;

  if (field.editor) {
    const Editor = field.editor;
    return (
      <div data-slot="filter-bar-value" className="min-w-0 px-1 pb-1">
        <Editor
          field={field}
          value={condition.value}
          onValueChange={(value) => onPut(withEdited(condition, field, value))}
          close={close}
        />
      </div>
    );
  }
  if (kind === "boolean") {
    return (
      <PickList
        {...look}
        name={label}
        options={[
          { value: "true", label: labels.yes },
          { value: "false", label: labels.no },
        ]}
        chosen={chosen}
        onPick={([value]) => {
          onPut({ ...condition, value: value === "true" });
          close();
        }}
      />
    );
  }
  if (kind === "choice") {
    return (
      <PickList
        {...look}
        name={label}
        multiple
        options={[...options, ...others.map((value) => ({ value, label: value }))]}
        chosen={chosen}
        onPick={(value) => onPut({ ...condition, value })}
      />
    );
  }

  const isRange = condition.operator === "between";
  const type = (at: number, value: unknown) =>
    onPut({ ...condition, value: isRange ? withEnd(values, at, value) : value }, true);
  const input = (at: number) => {
    const shared = {
      size: "sm",
      "aria-label": isRange ? undefined : label,
      "aria-labelledby": isRange ? `${id}-${at}` : undefined,
      enterKeyHint: "done",
      className: "w-full",
    } as const;
    if (kind === "number") {
      const number =
        values[at] === undefined || values[at] === null ? Number.NaN : Number(values[at]);
      return (
        <NumberField
          {...shared}
          locale={locale}
          value={Number.isNaN(number) ? null : number}
          onValueChange={(next) => type(at, next)}
        />
      );
    }
    return (
      <Input
        {...shared}
        type={kind === "date" ? "date" : "text"}
        value={String(values[at] ?? "")}
        onChange={(event) => type(at, event.target.value)}
      />
    );
  };
  /** Enter is done, or goes on to the end that is still empty. */
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing || event.defaultPrevented) return;
    if (!(event.target instanceof HTMLInputElement)) return;
    // Never the form's around the bar.
    event.preventDefault();
    const inputs = [...event.currentTarget.querySelectorAll<HTMLInputElement>("input")];
    const empty = inputs.find((one) => one !== event.target && one.tabIndex >= 0 && !one.value);
    if (empty && event.target.value) empty.focus();
    else close();
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears the keys of what is in it
    <div
      data-slot="filter-bar-value"
      data-size={size}
      className="grid min-w-0 gap-2"
      onKeyDown={onKeyDown}
    >
      {isRange
        ? [labels.from, labels.to].map((end, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: there are always two
            <div key={at} data-slot="filter-bar-end" className="grid gap-1">
              <span
                id={`${id}-${at}`}
                data-slot="filter-bar-end-label"
                className="px-1 text-muted-foreground text-xs"
              >
                {end}
              </span>
              {input(at)}
            </div>
          ))
        : input(0)}
    </div>
  );
}

// ---- The parts in the row.

const heights = {
  sm: "h-7 text-xs",
  md: "h-(--glowyx-control-sm,--spacing(8)) text-[0.8125rem]",
};
/** The height of a line in a chip. */
const chipHeights = {
  sm: "text-xs [--filter-height:--spacing(7)]",
  md: "text-[0.8125rem] [--filter-height:var(--glowyx-control-sm,--spacing(8))]",
};

const chipClasses = [
  "inline-flex min-w-0 max-w-full items-stretch overflow-clip border-(length:--glowyx-line,1px) text-foreground",
  // With a second line the corners stay those of one.
  "rounded-[min(var(--glowyx-filter-bar-radius,var(--glowyx-radius-control,calc(var(--radius)*4))),calc(var(--filter-height)/2))]",
].join(" ");

const chipLooks = {
  // A card stands one step above the page in dark mode.
  outline: "border-input bg-card [--filter-line:var(--border)]",
  soft: "border-transparent bg-muted [--filter-line:var(--background)] forced-colors:border-[CanvasText]",
};

/** Each begins with a line, also the first of a row, whose line the chip cuts off. */
const partClasses =
  "relative flex min-h-[calc(var(--filter-height)-2*var(--glowyx-line,1px))] min-w-0 items-center gap-1.5 border-(color:--filter-line) border-s ps-2.5 pe-2";

const partButtonClasses = [
  "cursor-(--glowyx-cursor-action,pointer) bg-transparent transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none",
  "[:where(&:not(:disabled))]:hover:bg-foreground/6 aria-expanded:bg-foreground/8",
  // Inside, as the chip cuts off what stands out of it.
  "focus-visible:-outline-offset-2 focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed)",
].join(" ");

export interface FilterChipOwnProps {
  /** The condition it shows: one of the bar's. */
  condition?: QueryCondition | undefined;
  /** The id of a field that is always in sight. Without a `condition` the chip shows only its name. */
  field?: string | undefined;
}

export type FilterChipProps = FilterChipOwnProps &
  Omit<PartProps<"div">, keyof FilterChipOwnProps | "children">;

/** One condition: its field, operator and value, of which the last two can be pressed, and a cross. */
export const FilterChip = forwardRef<HTMLElement, FilterChipProps>(function FilterChip(
  { condition, field: name, ...props },
  ref,
) {
  const { fields, labels, text, size, variant, disabled, readOnly, remove } = useBar("FilterChip");
  const { ref: cutRef, cut } = useIsCut({ axis: "inline" });
  const field = fields.find(({ id }) => id === (condition?.field ?? name));
  const says = condition && filterText(condition, fields, text);
  const isBroken = condition !== undefined && !isConditionComplete(condition, fields);
  const isShown = condition ? true : field && !readOnly;

  const operators = field ? operatorsFor(field) : [];
  const canChange = field !== undefined && !readOnly;
  const hasChoice = operators.some(({ value }) => value !== condition?.operator);
  const icon =
    condition && listOf(condition.value).length === 1
      ? field?.options?.find(({ value }) => value === listOf(condition.value)[0])?.icon
      : undefined;

  /** A button, or the same words alone where nothing can be changed. */
  const part = (kind: "operator" | "value", label: string, classes: string, words: ReactNode) => {
    const slot = `filter-chip-${kind}`;
    const isButton = canChange && (kind === "value" || hasChoice);
    return isButton ? (
      <PopoverTrigger
        key={kind}
        data-slot={slot}
        data-part={kind}
        disabled={disabled}
        aria-label={label}
        className={cn(partClasses, partButtonClasses, classes)}
        suppressHydrationWarning
      >
        {words}
      </PopoverTrigger>
    ) : (
      <span key={kind} data-slot={slot} className={cn(partClasses, classes)}>
        {words}
      </span>
    );
  };

  const chip = usePart(
    "div",
    "filter-chip",
    cn(
      chipClasses,
      chipHeights[size],
      chipLooks[variant],
      isBroken && "border-destructive border-dashed forced-colors:border-[CanvasText]",
      disabled && "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
    ),
    {
      ...props,
      children: (
        <>
          {/* A chip as wide as the row goes on in a second line, and is only cut in the last resort. */}
          <span
            data-slot="filter-chip-words"
            className={cn(
              // The line before the first part of each row lies outside, where the chip cuts it off.
              "-ms-px flex min-w-0 flex-wrap rounded-s-[inherit]",
              (!condition || readOnly) && "*:last:rounded-e-[inherit] *:last:pe-3",
              !condition && "*:first:rounded-s-[inherit] *:first:ps-3",
            )}
          >
            {says && (
              <span
                key="field"
                data-slot="filter-chip-field"
                className={cn(partClasses, "text-muted-foreground")}
              >
                {isBroken && (
                  <TriangleAlertIcon
                    aria-hidden="true"
                    data-slot="filter-chip-warning"
                    className="size-3.5 shrink-0 text-destructive forced-colors:text-[CanvasText]"
                  />
                )}
                <span dir="auto" data-slot="filter-chip-name" className="truncate">
                  {says.field}
                </span>
              </span>
            )}
            {says?.operator &&
              part(
                "operator",
                labels.changeOperator(says.operator),
                "text-muted-foreground",
                <span dir="auto" data-slot="filter-chip-says" className="truncate">
                  {says.operator}
                </span>,
              )}
            {(!says || says.value) &&
              part(
                "value",
                says ? labels.changeValue(says.value) : labels.set(field?.label ?? ""),
                says ? "font-medium" : "text-muted-foreground",
                <>
                  {icon && (
                    <span
                      aria-hidden="true"
                      data-slot="filter-chip-icon"
                      className="flex shrink-0 text-muted-foreground [&_svg:not([class*='size-'])]:size-3.5"
                    >
                      {icon}
                    </span>
                  )}
                  <span
                    ref={cutRef}
                    dir="auto"
                    data-slot="filter-chip-text"
                    title={
                      says && (cut || !says.sentence.endsWith(says.value))
                        ? says.sentence
                        : undefined
                    }
                    className="max-w-64 truncate"
                    suppressHydrationWarning
                  >
                    {says ? says.value : field?.label}
                  </span>
                </>,
              )}
          </span>
          {condition && !readOnly && (
            <button
              key="remove"
              type="button"
              data-slot="filter-chip-remove"
              disabled={disabled}
              aria-label={labels.remove(says?.field ?? "")}
              className={cn(
                partClasses,
                partButtonClasses,
                "shrink-0 rounded-e-[inherit] px-1.5 pe-2 text-muted-foreground [:where(&:not(:disabled))]:hover:text-foreground",
              )}
              onClick={(event) => remove(condition, event)}
            >
              <XIcon aria-hidden="true" data-slot="filter-chip-remove-icon" className="size-3.5" />
            </button>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    {
      ...(says && {
        role: "group",
        "aria-label": isBroken ? `${says.sentence}. ${labels.broken}` : says.sentence,
        suppressHydrationWarning: true,
        "aria-disabled": disabled || undefined,
      }),
      "data-size": size,
      "data-variant": variant,
      "data-condition": condition?.id,
      "data-field": condition?.field ?? name,
      "data-invalid": isBroken ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
    },
  );
  return isShown ? chip : null;
});

export type FilterAddProps = Omit<ButtonProps, "loading">;

/** The button that adds a condition: first the field, then its value, in one popup. */
export const FilterAdd = forwardRef<HTMLButtonElement, FilterAddProps>(function FilterAdd(
  { className, children, disabled, ...props },
  ref,
) {
  const bar = useBar("FilterAdd");
  if (bar.readOnly) return null;
  return (
    <PopoverTrigger
      disabled={bar.disabled || disabled}
      render={
        <Button
          ref={ref}
          data-slot="filter-add"
          variant="outline"
          size="sm"
          className={cn(
            "gap-1 rounded-(--glowyx-filter-bar-radius,var(--glowyx-button-radius,var(--glowyx-radius-control,calc(var(--radius)*4)))) border-dashed bg-transparent ps-2.5 pe-3 font-normal text-muted-foreground",
            heights[bar.size],
            className,
          )}
          {...props}
        />
      }
    >
      {children ?? (
        <>
          <PlusIcon aria-hidden="true" data-slot="filter-add-icon" className="size-3.5" />
          {bar.addLabel}
        </>
      )}
    </PopoverTrigger>
  );
});

export type FilterClearProps = Omit<ButtonProps, "loading">;

/** The button that takes all conditions away. It shows while there is one. */
export const FilterClear = forwardRef<HTMLButtonElement, FilterClearProps>(function FilterClear(
  { className, children, disabled, onClick, ...props },
  ref,
) {
  const bar = useBar("FilterClear");
  if (bar.readOnly || bar.conditions.length === 0) return null;
  return (
    <Button
      ref={ref}
      data-slot="filter-clear"
      variant="ghost"
      size="sm"
      disabled={bar.disabled || disabled}
      className={cn("px-2.5 font-normal text-muted-foreground", heights[bar.size], className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) bar.clear();
      }}
      {...props}
    >
      {children ?? bar.clearLabel}
    </Button>
  );
});
