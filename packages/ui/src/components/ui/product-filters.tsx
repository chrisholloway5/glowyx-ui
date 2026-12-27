"use client";

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Badge } from "./badge.js";
import { Button, type ButtonProps } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { ChoiceChip, ChoiceChips } from "./choice-chips.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.js";
import { ColorSwatch } from "./color-swatch-picker.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";
import { SearchField } from "./search-field.js";

/** From and to, as Range Filter has them. `null` is an open end. */
export type ProductFilterRange = readonly [from: number | null, to: number | null];

/** What is chosen in each group, by its name: the values of its options, or a range. */
export type ProductFiltersValue = Readonly<
  Record<string, readonly string[] | ProductFilterRange | undefined>
>;

/** What has changed. */
export interface ProductFiltersChange {
  /** The group. `null` when it may be several: all were cleared, or a draft was applied. */
  name: string | null;
  /** The option that was put on or taken off. `null` for a range, and where all of a group goes. */
  option: string | null;
}

/** The words that the filters write themselves. */
export interface ProductFiltersLabels {
  /** What a screen reader reads for an option's count. Default "12 products". */
  count: (count: number) => string;
  /** The same for the number beside a group's name. Default "2 chosen". */
  chosen: (count: number) => string;
  /** The button that shows the rest of a group. Default "Show 14 more". */
  more: (count: number) => string;
  /** The button that folds it again. Default "Show fewer". */
  fewer: string;
  /** The name of the search in a group, and its placeholder. Default "Search in Brand". */
  search: (group: string) => string;
  /** The name of the button that empties that search. Default "Clear search". */
  clearSearch: string;
  /** Read after a search. Default "4 found". */
  found: (count: number) => string;
  /** Shown when a search finds nothing. Default "Nothing matches “oslo”." */
  noMatch: (query: string) => string;
  /** The name of the list of chips. Default "Filters in use". */
  applied: string;
  /** The name of a chip, which takes its filter off. Default "Remove filter: Linen". */
  remove: (option: string, group: string) => string;
  /** ProductFilterClear for all groups. Default "Clear all". */
  clearAll: string;
  /** ProductFilterClear for one group. Default "Clear". */
  clear: string;
  /** ProductFilterApply. Without a number `results` is undefined. Default "Show 48 products". */
  apply: (results: number | undefined) => string;
  /** Read when `results` changes. Default "48 products". */
  results: (results: number) => string;
}

// The numbers go with the words, and not with the visitor's language.
const products = (count: number) =>
  `${count.toLocaleString("en")} ${count === 1 ? "product" : "products"}`;

const english: ProductFiltersLabels = {
  count: products,
  chosen: (count) => `${count} chosen`,
  more: (count) => `Show ${count.toLocaleString("en")} more`,
  fewer: "Show fewer",
  search: (group) => `Search in ${group}`,
  clearSearch: "Clear search",
  found: (count) => `${count.toLocaleString("en")} found`,
  noMatch: (query) => `Nothing matches “${query}”.`,
  applied: "Filters in use",
  remove: (option) => `Remove filter: ${option}`,
  clearAll: "Clear all",
  clear: "Clear",
  apply: (results) =>
    results === undefined
      ? "Show products"
      : results === 0
        ? "Nothing matches"
        : `Show ${products(results)}`,
  results: (results) => (results === 0 ? "No products" : products(results)),
};

type Chosen = readonly string[] | ProductFilterRange;

const nothing: ProductFiltersValue = {};
const none: readonly string[] = [];

/** A range has two ends that are numbers or open. Options are always text. */
const isRange = (chosen: Chosen): chosen is ProductFilterRange =>
  chosen.length === 2 && chosen.every((one) => one === null || typeof one === "number");
const optionsOf = (chosen: Chosen | undefined) =>
  chosen && !isRange(chosen) ? (chosen as readonly string[]) : none;
const rangeOf = (chosen: Chosen | undefined): ProductFilterRange =>
  chosen && isRange(chosen) ? chosen : [null, null];
const isOn = (chosen: Chosen | undefined) => !!chosen?.some((one) => one !== null);
/** A range for a chip whose group has no `format`, in signs that need no words. */
function writeRange([from, to]: ProductFilterRange, locale: Intl.LocalesArgument): string {
  const { format } = new Intl.NumberFormat(locale);
  if (from === null) return to === null ? "" : `≤ ${format(to)}`;
  return to === null ? `≥ ${format(from)}` : `${format(from)} – ${format(to)}`;
}
const emptied = (chosen: Chosen | undefined): Chosen =>
  chosen && isRange(chosen) ? [null, null] : [];

/** The words in some children. What a component draws can't be seen from here. */
function textOf(children: ReactNode): string {
  let text = "";
  Children.forEach(children, (child) => {
    if (typeof child === "string" || typeof child === "number") text += child;
    else if (isValidElement<{ children?: ReactNode }>(child)) text += textOf(child.props.children);
  });
  return text;
}

/** Without accents and capitals, so that "malmo" finds Malmö. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

type OptionElement = ReactElement<ProductFilterOptionProps>;

const wordsOf = ({ text, value, children }: ProductFilterOptionProps) =>
  text ?? (textOf(children).trim() || value);

/** The options among some children, in lists and fragments too, and the rest. */
function sort(children: ReactNode, options: OptionElement[] = [], rest: ReactNode[] = []) {
  for (const child of Children.toArray(children)) {
    const element = unwrapElement(child);
    const type = isValidElement(element) && typeOf(element);
    if (type === Fragment) {
      sort((element as ReactElement<{ children?: ReactNode }>).props.children, options, rest);
    } else if (type === ProductFilterOption) options.push(element as OptionElement);
    else rest.push(child);
  }
  return { options, rest };
}

/** What a chip has to know of a group, which may not be on the page itself. */
interface Known {
  label: string;
  words: ReadonlyMap<string, string>;
  format?: ((range: ProductFilterRange) => string) | undefined;
  /** What `format` made of the range that is chosen. It tells a new one from the same one written anew. */
  written?: string | undefined;
}

const describe = (
  { label, format }: Pick<ProductFilterGroupOwnProps, "label" | "format">,
  options: readonly OptionElement[],
): Known => ({
  label: textOf(label),
  words: new Map(options.map(({ props }) => [props.value, wordsOf(props)])),
  format,
});

/**
 * The groups in what stands inside the filters, however deep: also in a drawer that is closed, and
 * before anything is drawn, as on a server. Those that a component of the page's own draws can't be
 * seen from here, and tell of themselves.
 */
function findGroups(node: unknown, found = new Map<string, Known>()): Map<string, Known> {
  if (Array.isArray(node)) {
    for (const one of node) findGroups(one, found);
    return found;
  }
  try {
    const element = unwrapElement(node);
    if (!isValidElement<{ children?: ReactNode }>(element)) return found;
    if (typeOf(element) !== ProductFilterGroup) return findGroups(element.props.children, found);
    const props = element.props as ProductFilterGroupProps;
    const { options } = sort(typeof props.children === "function" ? null : props.children);
    found.set(props.name, describe(props, options));
  } catch {
    // React throws what is still on its way from a server. It isn't worth waiting for here.
  }
  return found;
}

/** Where the focus was when something was taken off. */
interface Left {
  name: string | null;
  list?: Element | null | undefined;
  place?: number | undefined;
}

interface Filters {
  value: ProductFiltersValue;
  results: number | undefined;
  words: ProductFiltersLabels;
  locale: Intl.LocalesArgument;
  change: (name: string, next: Chosen, option: string | null) => void;
  /** Takes away all of one group, or of all of them. */
  clear: (name?: string) => void;
  apply: () => void;
  register: (name: string, group: Known) => void;
  wordsFor: (name: string, option: string) => string;
  groupOf: (name: string) => Known | undefined;
  /** To be called before, or nobody knows where the focus was. */
  leave: (left: Left) => void;
}

const FiltersContext = createContext<Filters | null>(null);

function useFilters(part: string): Filters {
  const context = useContext(FiltersContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must stand inside ProductFilters.`);
  return context;
}

const shows = (element: Element) => element.checkVisibility?.() ?? true;

export interface ProductFiltersOwnProps<Value extends ProductFiltersValue = ProductFiltersValue> {
  /** What is chosen in each group, when you control it: `{ brand: ["fernhill"], price: [null, 50] }`. */
  value?: Value | undefined;
  /** What is chosen at the start. Default `{}`. */
  defaultValue?: Value | undefined;
  /** Runs with all groups when the list should change: at each choice, or once a draft is applied. */
  onValueChange?: ((value: Value, change: ProductFiltersChange) => void) | undefined;
  /**
   * `"apply"` keeps what is chosen as a draft until ProductFilterApply is pressed, as in a drawer that
   * covers the products. Default `"instant"`.
   */
  mode?: "instant" | "apply" | undefined;
  /** Runs at each choice with `mode="apply"`, to ask how many products there would be. */
  onDraftChange?: ((draft: Value, change: ProductFiltersChange) => void) | undefined;
  /** How many products there are with what is chosen. ProductFilterApply shows it, and it is read to screen readers when it changes. */
  results?: number | undefined;
  /** The language of the counts. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<ProductFiltersLabels> | undefined;
  /** The groups, and whatever else they are to be known in, such as the list of products. */
  children?: ReactNode | undefined;
}

export type ProductFiltersProps<Value extends ProductFiltersValue = ProductFiltersValue> =
  ProductFiltersOwnProps<Value> & Omit<PartProps<"div">, keyof ProductFiltersOwnProps>;

const Root = forwardRef<HTMLElement, ProductFiltersProps>(function ProductFilters(
  {
    value: valueProp,
    defaultValue = nothing,
    onValueChange,
    mode = "instant",
    onDraftChange,
    results,
    locale: localeProp,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const locale = useFormatLocale(localeProp);
  const words = useMemo(() => ({ ...english, ...labels }), [labels]);
  const [applied, setApplied] = useControllableState<ProductFiltersValue, [ProductFiltersChange]>({
    value: valueProp,
    defaultValue,
    onValueChange,
  });
  // A draft is one of what applies. When that changes from elsewhere, it has had its day.
  const base = JSON.stringify(applied);
  const [draft, setDraft] = useState({ base, value: applied });
  const isDraft = mode === "apply" && draft.base === base;
  const value = isDraft ? draft.value : applied;

  const put = (next: ProductFiltersValue, change: ProductFiltersChange) => {
    if (mode === "instant") {
      setApplied(next, change);
      return;
    }
    setDraft({ base, value: next });
    onDraftChange?.(next, change);
  };
  const change = useStableCallback((name: string, next: Chosen, option: string | null) =>
    put({ ...value, [name]: next }, { name, option }),
  );
  const clear = useStableCallback((name?: string) => {
    const cleared = Object.entries(value).map(([each, chosen]) => [
      each,
      name === undefined || name === each ? emptied(chosen) : chosen,
    ]);
    put(Object.fromEntries(cleared), { name: name ?? null, option: null });
  });
  const apply = useStableCallback(() => {
    if (JSON.stringify(value) !== base) setApplied(value, { name: null, option: null });
  });

  const seen = useMemo(() => findGroups(children), [children]);
  // What was there once keeps its words: a filter that has left the data can still be on.
  const [known, setKnown] = useState<ReadonlyMap<string, Known>>(seen);
  const [register] = useState(() => (name: string, group: Known) => {
    setKnown((last) => {
      const old = last.get(name);
      const isSame =
        old?.label === group.label &&
        old.written === group.written &&
        [...group.words].every(([option, text]) => old.words.get(option) === text);
      if (isSame) return last;
      const words = new Map([...(old?.words ?? []), ...group.words]);
      return new Map(last).set(name, { ...group, words });
    });
  });

  const left = useRef<Left>({ name: null });
  const leave = useStableCallback((next: Left) => {
    left.current = next;
  });
  const context = useMemo<Filters>(
    () => ({
      value,
      results,
      words,
      locale,
      change,
      clear,
      apply,
      register,
      wordsFor: (name, option) =>
        seen.get(name)?.words.get(option) ?? known.get(name)?.words.get(option) ?? option,
      groupOf: (name) => seen.get(name) ?? known.get(name),
      leave,
    }),
    [value, results, words, locale, change, clear, apply, register, seen, known, leave],
  );

  // To the next chip, the one before, what clears the rest, and then to the groups.
  useFocusHandover(root, value, () => {
    const { name, list: last, place = 0 } = left.current;
    left.current = { name: null };
    const list = last?.isConnected ? last : undefined;
    const chips = list?.querySelectorAll<HTMLElement>("[data-slot=product-filter-chip]") ?? [];
    const groups = [
      ...(root.current?.querySelectorAll<HTMLElement>("[data-slot=product-filter-group]") ?? []),
    ].filter(shows);
    const group = groups.find((each) => each.dataset.name === name) ?? groups[0];
    const target =
      chips[place] ??
      chips[chips.length - 1] ??
      list?.querySelector<HTMLElement>("[data-slot=product-filter-clear]") ??
      group?.querySelector<HTMLElement>("[data-slot=product-filter-trigger]") ??
      group ??
      root.current;
    if (target) focusTarget(target);
    return null;
  });

  const { announce, region } = useAnnounce();
  const read = useRef(results);
  useEffect(() => {
    if (results !== undefined && results !== read.current) announce(words.results(results));
    read.current = results;
  }, [results, words, announce]);

  const element = usePart(
    "div",
    "product-filters",
    "relative min-w-0",
    {
      ...props,
      children: (
        <>
          {children}
          {region}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-mode": mode },
  );
  return <FiltersContext.Provider value={context}>{element}</FiltersContext.Provider>;
});

/**
 * The filters of a shop's list, by groups. What is chosen in one group adds up, and each group narrows
 * the list. It holds what is chosen and draws nothing itself, so chips and groups may stand far apart.
 */
export const ProductFilters = Root as <Value extends ProductFiltersValue = ProductFiltersValue>(
  props: ProductFiltersProps<Value> & RefAttributes<HTMLElement>,
) => ReactElement;

type Look = "list" | "chips" | "swatches";

/** What an option has to know of its group. It stays the same when another option is chosen. */
interface Group {
  look: Look;
  single: boolean;
  words: ProductFiltersLabels;
  locale: Intl.LocalesArgument;
  set: (option: string, isOn: boolean) => void;
}

const GroupContext = createContext<Group | null>(null);
const ChosenContext = createContext<readonly string[]>(none);

/** What a group with `type="range"` hands to Range Filter. */
export interface ProductFilterRangeControl {
  value: ProductFilterRange;
  /** While a thumb is dragged. The list doesn't change yet. */
  onValueChange: (value: ProductFilterRange) => void;
  /** At the end of it. */
  onValueCommitted: (value: ProductFilterRange) => void;
  /** The group's label. */
  "aria-labelledby": string;
}

export interface ProductFilterGroupOwnProps {
  /** Its key in the `value`, and in an address. */
  name: string;
  /** What people call it, such as "Brand". */
  label: ReactNode;
  /**
   * Several options, which add up, one of them, or a range from and to. An option with the value `""`
   * is for none in a group of one. Default `"multiple"`.
   */
  type?: "multiple" | "single" | "range" | undefined;
  /** Rows with a box, chips for short words such as sizes, or swatches for colours. Default `"list"`. */
  look?: Look | undefined;
  /** Writes a range for its chip: `([from, to]) => …`. An open end is `null`. Without it the chip says `≤ 1,200`. */
  format?: ((range: ProductFilterRange) => string) | undefined;
  /** Whether its label opens and closes it. Default `true`. */
  collapsible?: boolean | undefined;
  /** Whether it is open, when you control it. */
  open?: boolean | undefined;
  /** Whether it is open at the start. Default `true`. */
  defaultOpen?: boolean | undefined;
  /** Runs when it is opened or closed. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** How many options show at first. Chosen ones always do, and a button brings the rest. Default `8`. */
  maxVisible?: number | undefined;
  /** Adds a search to its options. Default: from 15 on. */
  searchable?: boolean | undefined;
  /**
   * ProductFilterOptions, as direct children or in a list, and what is to stand below them. With
   * `type="range"` a function: `(range) => <RangeFilter {...range}>…</RangeFilter>`.
   */
  children?: ReactNode | ((range: ProductFilterRangeControl) => ReactNode) | undefined;
}

export type ProductFilterGroupProps = ProductFilterGroupOwnProps &
  Omit<PartProps<"fieldset">, keyof ProductFilterGroupOwnProps>;

const bodies: Record<Look, string> = {
  list: "flex min-w-0 flex-col gap-0",
  chips: "",
  swatches: "grid grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-x-1 gap-y-3",
};

/** The options of one kind, such as brands. It draws nothing without any. */
export const ProductFilterGroup = forwardRef<HTMLElement, ProductFilterGroupProps>(
  function ProductFilterGroup(
    {
      name,
      label,
      type = "multiple",
      look = "list",
      format,
      collapsible = true,
      open,
      defaultOpen = true,
      onOpenChange,
      maxVisible = 8,
      searchable,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const { value, words, locale, change, register, wordsFor } = useFilters("ProductFilterGroup");
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const labelId = useId();
    const draw = typeof children === "function" ? children : undefined;
    const { options, rest } = useMemo(
      () => sort(typeof children === "function" ? null : children),
      [children],
    );
    const isSingle = type === "single";
    const chosen = optionsOf(value[name]);
    const range = rangeOf(value[name]);
    const written = isOn(range) ? format?.(range) : undefined;
    useIsomorphicLayoutEffect(() => {
      register(name, { ...describe({ label, format }, options), written });
    }, [register, name, label, format, options, written]);

    /** A range while a thumb is dragged. */
    const [dragged, setDragged] = useState<ProductFilterRange | null>(null);

    const set = useStableCallback((option: string, isPutOn: boolean) => {
      const place = (one: string) => options.findIndex(({ props }) => props.value === one);
      // Nothing would be left. It can only be taken off.
      if (isPutOn && options[place(option)]?.props.count === 0) return;
      let next = chosen.filter((one) => one !== option);
      if (isSingle) next = isPutOn && option ? [option] : [];
      // In the order of the options, so that one choice has one address, however people got there.
      else if (isPutOn) next = [...next, option].sort((a, b) => place(a) - place(b));
      change(name, next, option || null);
    });

    const [isUnfolded, setUnfolded] = useState(false);
    const isSearchable = searchable ?? options.length >= 15;
    const [text, setText] = useState("");
    // Without its field, as when the data has fewer options now, nobody could take it back.
    const query = isSearchable ? text.trim() : "";
    // What has shown because it was chosen stays, or it would vanish under the finger.
    const [kept, setKept] = useState(chosen);
    if (chosen.some((one) => !kept.includes(one))) setKept([...new Set([...kept, ...chosen])]);
    const parts = plain(query).split(/\s+/);
    const matches = query
      ? options.filter(({ props }) => parts.every((part) => plain(wordsOf(props)).includes(part)))
      : options;
    const isLate = ({ props }: OptionElement, index: number) =>
      index >= maxVisible && !kept.includes(props.value) && !chosen.includes(props.value);
    let late = query ? [] : options.filter(isLate);
    // A button in the place of one row saves nothing.
    if (late.length < 2) late = [];
    const shown = isUnfolded ? matches : matches.filter((option) => !late.includes(option));
    // Without an option of its own, a component of the page's may draw them.
    const isOwn = options.length > 0;
    // On, but no longer among the options.
    const lost =
      isOwn || rest.length === 0
        ? chosen.filter((one) => !options.some(({ props }) => props.value === one))
        : none;

    const more = useRef<HTMLButtonElement>(null);
    /** The first of those that the button has brought, or `null` when it has folded them. */
    const next = useRef<string | null | undefined>(undefined);
    // biome-ignore lint/correctness/useExhaustiveDependencies: once the options are there, or gone
    useEffect(() => {
      if (next.current === undefined) return;
      const controls = root.current?.querySelectorAll<HTMLElement>("[role=checkbox],[role=radio]");
      if (next.current === null) more.current?.scrollIntoView({ block: "nearest" });
      else
        [...(controls ?? [])]
          .find((each) => each.closest<HTMLElement>("[data-value]")?.dataset.value === next.current)
          ?.focus();
      next.current = undefined;
    }, [isUnfolded]);

    const group = useMemo<Group>(
      () => ({ look, single: isSingle, words, locale, set }),
      [look, isSingle, words, locale, set],
    );

    const count = isOn(value[name]) ? Math.max(chosen.length, 1) : 0;
    const title = (
      <span data-slot="product-filter-title" className="flex min-w-0 flex-1 items-center gap-2">
        <span id={labelId} data-slot="product-filter-label" className="min-w-0 wrap-anywhere">
          {label}
        </span>
        {count > 0 && (
          <Badge variant="secondary" data-slot="product-filter-chosen" className="px-1.5">
            <span aria-hidden="true" suppressHydrationWarning>
              {new Intl.NumberFormat(locale).format(count)}
            </span>
            <span data-slot="product-filter-chosen-text" className="sr-only">
              {`, ${words.chosen(count)}`}
            </span>
          </Badge>
        )}
      </span>
    );

    const list = (
      <>
        {lost.map((one) => (
          <ProductFilterOption key={one} value={one}>
            {wordsFor(name, one)}
          </ProductFilterOption>
        ))}
        {shown.map((option) => (
          <Fragment key={option.props.value}>{option}</Fragment>
        ))}
        {!isOwn && rest}
      </>
    );
    const pick = (now: readonly string[]) => {
      const added = now.find((one) => !chosen.includes(one));
      const gone = chosen.find((one) => !now.includes(one));
      set(added ?? gone ?? "", added !== undefined);
    };

    const body = (
      <div data-slot="product-filter-body" className="relative flex min-w-0 flex-col gap-2 pb-4">
        {isSearchable && (
          <SearchField
            size="sm"
            aria-label={words.search(textOf(label))}
            placeholder={words.search(textOf(label))}
            clearLabel={words.clearSearch}
            value={text}
            onValueChange={setText}
            resultText={query ? words.found(matches.length) : ""}
            // Enter would send a form around it.
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
          />
        )}
        {look === "chips" ? (
          isSingle ? (
            <ChoiceChips
              clearable
              value={chosen[0] ?? null}
              onValueChange={(now) => pick(now === null ? [] : [now])}
              locale={locale}
            >
              {list}
            </ChoiceChips>
          ) : (
            <ChoiceChips multiple value={chosen} onValueChange={pick} locale={locale}>
              {list}
            </ChoiceChips>
          )
        ) : isSingle ? (
          <RadioGroup
            aria-labelledby={labelId}
            value={chosen[0] ?? ""}
            onValueChange={(now) => set(now, true)}
            className={bodies[look]}
          >
            {list}
          </RadioGroup>
        ) : (
          options.length + lost.length + rest.length > 0 && (
            <div data-slot="product-filter-options" className={bodies[look]}>
              {list}
            </div>
          )
        )}
        {query && matches.length === 0 && (
          <p
            data-slot="product-filter-no-match"
            className="text-muted-foreground text-sm wrap-anywhere"
          >
            {words.noMatch(query)}
          </p>
        )}
        {late.length > 0 && (
          <Button
            ref={more}
            type="button"
            variant="ghost"
            size="sm"
            data-slot="product-filter-more"
            aria-expanded={isUnfolded}
            className="-ms-3 self-start text-muted-foreground"
            onClick={() => {
              next.current = isUnfolded ? null : (late[0]?.props.value ?? null);
              if (isUnfolded) setKept(chosen);
              setUnfolded(!isUnfolded);
            }}
            suppressHydrationWarning
          >
            {isUnfolded ? words.fewer : words.more(late.length)}
          </Button>
        )}
        {isOwn && rest}
        {draw?.({
          value: dragged ?? range,
          onValueChange: setDragged,
          onValueCommitted: (now) => {
            setDragged(null);
            change(name, now, null);
          },
          "aria-labelledby": labelId,
        })}
      </div>
    );

    const isEmpty = !draw && options.length === 0 && lost.length === 0 && rest.length === 0;
    const isField = type !== "range";
    const element = usePart(
      // Range Filter is a fieldset itself, and has the group's name.
      (isField ? "fieldset" : "div") as "fieldset",
      "product-filter-group",
      "min-w-0 border-border text-foreground [[data-slot=product-filter-group]+&]:border-t",
      {
        ...props,
        children: collapsible ? (
          <Collapsible open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
            <CollapsibleTrigger
              data-slot="product-filter-trigger"
              className="group/trigger flex w-full cursor-(--glowyx-cursor-action,pointer) items-center gap-2 rounded-sm py-3 text-start font-medium text-sm"
            >
              {title}
              <ChevronDownIcon
                aria-hidden="true"
                data-slot="product-filter-chevron"
                className="size-4 shrink-0 text-muted-foreground transition-[rotate] duration-150 group-data-panel-open/trigger:rotate-180 motion-reduce:transition-none"
              />
            </CollapsibleTrigger>
            <CollapsibleContent>{body}</CollapsibleContent>
          </Collapsible>
        ) : (
          <>
            <div data-slot="product-filter-header" className="flex py-3 font-medium text-sm">
              {title}
            </div>
            {body}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-name": name, "data-variant": look, "aria-labelledby": isField ? labelId : undefined },
    );
    if (isEmpty) return null;
    return (
      <GroupContext.Provider value={group}>
        <ChosenContext.Provider value={chosen}>{element}</ChosenContext.Provider>
      </GroupContext.Provider>
    );
  },
);

export interface ProductFilterOptionOwnProps {
  /** What it is in the `value`, and in an address. */
  value: string;
  /**
   * How many products there would be with it, given what is chosen in the other groups. With `0` it is
   * muted and can only be taken off. It never leaves its place.
   */
  count?: number | undefined;
  /** A colour, in any form CSS knows, or several for something in more than one. */
  color?: string | readonly string[] | undefined;
  /** Sets it in below the one before, for a category within a category. Default `0`. */
  indent?: 0 | 1 | 2 | undefined;
  /** Its words for the chip and the search, where the children are more than text. */
  text?: string | undefined;
  /** Its name. */
  children?: ReactNode | undefined;
}

export type ProductFilterOptionProps = ProductFilterOptionOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof ProductFilterOptionOwnProps>;

const swatchOf = (color: string | readonly string[]) =>
  typeof color === "string" ? { color } : { split: color };

const indents = ["", "ps-6", "ps-12"];

type OptionProps = Omit<ProductFilterOptionProps, "text"> & { group: Group; isChosen: boolean };

/** Drawn again only when something in it changes: a group may show a thousand of them. */
const Option = memo(
  forwardRef<HTMLElement, OptionProps>(function ProductFilterOption(
    { value, count, color, indent = 0, className, children, group, isChosen, ...props },
    ref,
  ) {
    const id = useId();
    const { look, single, words, locale, set } = group;
    const isDead = count === 0 && !isChosen;
    // Not disabled: somebody who has just taken it off with the keyboard would lose their place.
    const dead = isDead ? { "aria-disabled": true } : {};

    if (look === "chips") {
      return (
        <ChoiceChip
          {...props}
          {...dead}
          ref={ref}
          value={value}
          count={count}
          className={cn(
            isDead && "cursor-(--glowyx-cursor-disabled,not-allowed) border-dashed",
            className,
          )}
        >
          <bdi>{children}</bdi>
        </ChoiceChip>
      );
    }

    const isSwatch = look === "swatches";
    const written = count !== undefined && (
      <span
        id={`${id}-count`}
        data-slot="product-filter-count"
        className="shrink-0 text-muted-foreground tabular-nums"
      >
        <span aria-hidden="true" suppressHydrationWarning>
          {new Intl.NumberFormat(locale).format(count)}
        </span>
        <span data-slot="product-filter-count-text" className="sr-only" suppressHydrationWarning>
          {words.count(count)}
        </span>
      </span>
    );
    const control = {
      ...dead,
      "aria-labelledby": count === undefined ? `${id}-name` : `${id}-name ${id}-count`,
    };
    const checked = {
      ...control,
      checked: isChosen,
      onCheckedChange: (isPutOn: boolean) => set(value, isPutOn),
    };
    const swatchClasses =
      "relative flex cursor-[inherit] rounded-full border-2 border-transparent p-0.5 transition-[border-color] duration-150 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background aria-disabled:opacity-50 data-checked:border-primary motion-reduce:transition-none forced-colors:data-checked:border-[Highlight]";
    const face = isSwatch && (
      <ColorSwatch
        {...swatchOf(color ?? "transparent")}
        name=""
        className="size-7"
        render={
          <span>
            {isChosen && (
              <CheckIcon
                aria-hidden="true"
                data-slot="product-filter-tick"
                strokeWidth={3}
                className="size-4 text-(--swatch-ink) [filter:drop-shadow(0_0_1px_var(--swatch-halo))]"
              />
            )}
          </span>
        }
      />
    );

    return (
      // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's controls have their input inside
      <label
        {...props}
        ref={ref as ForwardedRef<HTMLLabelElement>}
        data-slot="product-filter-option"
        data-value={value}
        data-disabled={isDead ? "" : undefined}
        className={cn(
          "relative flex min-w-0 cursor-(--glowyx-cursor-action,pointer) select-none data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) data-disabled:text-muted-foreground",
          isSwatch
            ? "flex-col items-center gap-1 text-center text-xs"
            : "min-h-(--glowyx-product-filters-height,--spacing(9)) items-center gap-2.5 py-1.5 text-sm pointer-coarse:min-h-[max(2.75rem,var(--glowyx-product-filters-height,--spacing(9)))]",
          !isSwatch && indents[indent],
          className,
        )}
      >
        {isSwatch ? (
          single ? (
            <BaseRadio.Root
              {...control}
              value={value}
              data-slot="product-filter-swatch"
              className={swatchClasses}
            >
              {face}
            </BaseRadio.Root>
          ) : (
            <BaseCheckbox.Root
              {...checked}
              data-slot="product-filter-swatch"
              className={swatchClasses}
            >
              {face}
            </BaseCheckbox.Root>
          )
        ) : single ? (
          <RadioGroupItem {...control} value={value} className="aria-disabled:opacity-50" />
        ) : (
          <Checkbox {...checked} className="aria-disabled:opacity-50" />
        )}
        {!isSwatch && color !== undefined && (
          <ColorSwatch {...swatchOf(color)} name="" className="size-4" />
        )}
        <span
          id={`${id}-name`}
          data-slot="product-filter-name"
          className={cn("min-w-0 wrap-anywhere", !isSwatch && "flex-1")}
        >
          <bdi>{children}</bdi>
        </span>
        {written}
      </label>
    );
  }),
);

/** One option of a group. */
export const ProductFilterOption = forwardRef<HTMLElement, ProductFilterOptionProps>(
  // eslint-disable-next-line -- the text is only kept out of the rest
  function ProductFilterOption({ text: _, ...props }, ref) {
    const group = useContext(GroupContext);
    const chosen = useContext(ChosenContext);
    if (!group) {
      throw new Error("Glowyx UI: ProductFilterOption must stand inside a ProductFilterGroup.");
    }
    const { value } = props;
    const isChosen = value === "" ? chosen.length === 0 : chosen.includes(value);
    return <Option {...props} ref={ref} group={group} isChosen={isChosen} />;
  },
);

export interface ProductFilterAppliedOwnProps {
  /**
   * Names what the groups don't: the range of a group without `format`, or an option that a component
   * of your own draws, while that isn't on the page. `undefined` leaves the words as they are.
   */
  format?: ((name: string, value: string | ProductFilterRange) => string | undefined) | undefined;
  /** What stands behind the chips, such as a ProductFilterClear. */
  children?: ReactNode | undefined;
}

/** One chip, and what is left without it. */
interface Chip {
  name: string;
  option: string | null;
  text: string;
  next: Chosen;
}

export type ProductFilterAppliedProps = ProductFilterAppliedOwnProps &
  Omit<ComponentPropsWithoutRef<"ul">, keyof ProductFilterAppliedOwnProps>;

/** What is chosen, as chips that take it off. Without a filter it draws nothing. */
export const ProductFilterApplied = forwardRef<HTMLUListElement, ProductFilterAppliedProps>(
  function ProductFilterApplied({ format, className, children, ...props }, ref) {
    const { value, words, locale, change, wordsFor, groupOf, leave } =
      useFilters("ProductFilterApplied");
    const chips = Object.entries(value).flatMap(([name, chosen]): Chip[] => {
      if (!chosen || !isOn(chosen)) return [];
      if (!isRange(chosen)) {
        return (chosen as readonly string[]).map((option) => ({
          name,
          option,
          text: format?.(name, option) ?? wordsFor(name, option),
          next: (chosen as readonly string[]).filter((one) => one !== option) as Chosen,
        }));
      }
      const text =
        format?.(name, chosen) ?? groupOf(name)?.format?.(chosen) ?? writeRange(chosen, locale);
      return [{ name, option: null, text, next: emptied(chosen) }];
    });
    if (chips.length === 0) return null;
    return (
      <ul
        ref={ref}
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
        role="list"
        aria-label={words.applied}
        {...props}
        data-slot="product-filter-applied"
        className={cn("flex min-w-0 flex-wrap items-center gap-2", className)}
      >
        {chips.map(({ name, option, text, next }, place) => (
          <li
            key={`${name} ${option}`}
            data-slot="product-filter-applied-item"
            className="flex min-w-0 max-w-full"
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-slot="product-filter-chip"
              aria-label={words.remove(text, groupOf(name)?.label ?? name)}
              className="h-auto min-h-8 min-w-0 max-w-full gap-1.5 whitespace-normal rounded-2xl py-1 text-start font-normal"
              onClick={(event) => {
                leave({ name, list: event.currentTarget.closest("ul"), place });
                change(name, next, option);
              }}
            >
              <span data-slot="product-filter-chip-text" className="min-w-0 wrap-anywhere">
                <bdi>{text}</bdi>
              </span>
              <XIcon
                aria-hidden="true"
                data-slot="product-filter-chip-cross"
                className="size-3.5 text-muted-foreground"
              />
            </Button>
          </li>
        ))}
        {children != null && children !== false && (
          <li data-slot="product-filter-applied-item" className="flex min-w-0 max-w-full">
            {children}
          </li>
        )}
      </ul>
    );
  },
);

export interface ProductFilterClearOwnProps {
  /** The group to clear. Without it all are. */
  name?: string | undefined;
}

export type ProductFilterClearProps = ProductFilterClearOwnProps &
  Omit<ButtonProps, keyof ProductFilterClearOwnProps>;

/** Takes all filters off, or those of one group. It is only there while there are any. */
export const ProductFilterClear = forwardRef<HTMLButtonElement, ProductFilterClearProps>(
  function ProductFilterClear({ name, onClick, children, ...props }, ref) {
    const { value, words, clear, leave } = useFilters("ProductFilterClear");
    const isUsed =
      name === undefined ? Object.values(value).some((chosen) => isOn(chosen)) : isOn(value[name]);
    if (!isUsed) return null;
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-slot="product-filter-clear"
        {...props}
        ref={ref}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          leave({ name: name ?? null });
          clear(name);
        }}
      >
        {children ?? (name === undefined ? words.clearAll : words.clear)}
      </Button>
    );
  },
);

export type ProductFilterApplyProps = ButtonProps;

/**
 * Hands the draft over with `mode="apply"`, and says how many products there will be. In a drawer it
 * closes too: `<DrawerClose render={<ProductFilterApply />} />`.
 */
export const ProductFilterApply = forwardRef<HTMLButtonElement, ProductFilterApplyProps>(
  function ProductFilterApply({ onClick, children, ...props }, ref) {
    const { results, words, apply } = useFilters("ProductFilterApply");
    return (
      <Button
        type="button"
        data-slot="product-filter-apply"
        {...props}
        ref={ref}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) apply();
        }}
      >
        {children ?? words.apply(results)}
      </Button>
    );
  },
);
