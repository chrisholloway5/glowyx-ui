"use client";

import type { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { SearchField } from "./search-field.js";

/** One of the `options`. */
export interface CheckboxListOption {
  /** What is submitted when it is ticked. */
  value: string;
  /** Its text, which the search looks through. */
  label: string;
  /** A line below the text. */
  description?: ReactNode | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
}

/** The words that the list writes itself. */
export interface CheckboxListLabels {
  /**
   * The line below a list with a `min` or a `max`. Without them `min` is 0 and `max` is Infinity.
   * Default "Choose 2 to 4.", and "That's all 4. Take one off to choose another." at the most.
   */
  hint: (count: { chosen: number; min: number; max: number }) => string;
  /** The error when the form is sent with fewer than `min`. Default "Choose at least 2." */
  tooFew: (min: number) => string;
  /** The button that shows the rest. Default "Show 14 more". */
  more: (count: number) => string;
  /** What CheckboxListAll is called during a search. Default "All 4 shown". */
  allShown: (count: number) => string;
  /** Read after CheckboxListAll was used. Default "4 of 6 ticked". */
  ticked: (count: number, total: number) => string;
  /** The name of the search field, and its placeholder. Default "Search the list". */
  search: string;
  /** Read after a search. Default "4 found". */
  found: (count: number) => string;
  /** Shown when a search finds nothing. Default "Nothing matches “oslo”." */
  noMatch: (query: string) => string;
  /** Shown in place of `options` that are empty. Default "There is nothing to choose from." */
  empty: string;
}

/** Base UI's details: the event, and `cancel()`, which leaves everything as it was. */
export type CheckboxListChangeDetails = BaseCheckboxGroup.ChangeEventDetails;

export interface CheckboxListOwnProps {
  /** The options, for a list that the component writes. Without them, put CheckboxListItem inside. */
  options?: readonly CheckboxListOption[] | undefined;
  /** With `options`: the label of a checkbox on top that ticks all of them. Without it there is none. */
  all?: ReactNode | undefined;
  /** The ticked values, when you control them. */
  value?: readonly string[] | undefined;
  /** The values at the start, and after a form's reset. Default none. */
  defaultValue?: readonly string[] | undefined;
  /** Runs with all ticked values. */
  onValueChange?: ((value: string[], details: CheckboxListChangeDetails) => void) | undefined;
  /** The name in the form's data. A Field's name wins. */
  name?: string | undefined;
  /** The fewest to tick, checked when the form is sent. `CheckboxListNone` is an answer too. Default `0`. */
  min?: number | undefined;
  /** The most that can be ticked. The others are disabled then, and the line below says why. */
  max?: number | undefined;
  /** Holds the form back until something is ticked. Default `false`. */
  required?: boolean | undefined;
  /** The most columns. They fill downwards, and there are fewer where 10rem each don't fit. Default `1`. */
  columns?: 1 | 2 | 3 | undefined;
  /** Rows of 28, 32 or 40px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** With `options`: how many show at first. Ticked ones always do, and a button brings the rest. */
  limit?: number | undefined;
  /** With `options`: a field above the list to search it. Default: from 20 options on. */
  search?: boolean | undefined;
  /** Takes the whole list out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Shows what was ticked. It can be focused and is submitted, but not changed. Default `false`. */
  readOnly?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<CheckboxListLabels> | undefined;
  /** With `options`, what comes after them, such as CheckboxListNone. Without, the whole list. */
  children?: ReactNode | undefined;
}

export type CheckboxListProps = Omit<
  ComponentPropsWithoutRef<"div">,
  keyof CheckboxListOwnProps | "onChange"
> &
  CheckboxListOwnProps;

type Size = "sm" | "md" | "lg";

interface Entry {
  kind: "item" | "none" | "other";
  id: string;
  disabled: boolean;
}

interface List {
  size: Size;
  value: readonly string[];
  name?: string | undefined;
  required: boolean;
  readOnly: boolean;
  /** Also when the Field around the list is disabled. */
  disabled: boolean;
  invalid: boolean;
  /** Whether a search has left no option that could be ticked. */
  blind: boolean;
  /** Whether no other may be ticked. */
  full: boolean;
  /** The label of All during a search. */
  allLabel?: string | undefined;
  /** What All ticks. */
  reach: readonly (readonly [value: string, entry: Entry])[];
  setAll: (ticked: boolean, details: CheckboxListChangeDetails) => void;
  canTickAll: boolean;
  register: (value: string, entry: Entry) => () => void;
}

const nothing = () => {};
const ListContext = createContext<List>({
  size: "md",
  value: [],
  required: false,
  readOnly: false,
  disabled: false,
  invalid: false,
  blind: false,
  full: false,
  reach: [],
  setAll: nothing,
  canTickAll: false,
  register: () => nothing,
});

const defaultLabels: CheckboxListLabels = {
  hint: ({ chosen, min, max }) => {
    if (chosen >= max) return `That's all ${max}. Take one off to choose another.`;
    if (min === max) return `Choose ${max}.`;
    if (max === Number.POSITIVE_INFINITY) return `Choose at least ${min}.`;
    return min > 0 ? `Choose ${min} to ${max}.` : `Choose up to ${max}.`;
  },
  tooFew: (min) => `Choose at least ${min}.`,
  more: (count) => `Show ${count} more`,
  allShown: (count) => `All ${count} shown`,
  ticked: (count, total) => `${count} of ${total} ticked`,
  search: "Search the list",
  found: (count) => `${count} found`,
  noMatch: (query) => `Nothing matches “${query}”.`,
  empty: "There is nothing to choose from.",
};

const none: readonly string[] = [];
const sameItems = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item) => b.includes(item));
const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;
/** Without accents and capitals, so that "malmo" finds Malmö. */
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const sizes = {
  sm: {
    row: "text-[0.8125rem]/5 [--checkbox-list-pad:var(--glowyx-checkbox-list-pad,--spacing(1))]",
    box: "",
  },
  md: {
    row: "text-sm/5 [--checkbox-list-pad:var(--glowyx-checkbox-list-pad,--spacing(1.5))]",
    box: "",
  },
  lg: {
    row: "text-base/6 [--checkbox-list-pad:var(--glowyx-checkbox-list-pad,--spacing(2))]",
    box: "size-5 [--glowyx-checkbox-list-box:1.25rem]",
  },
};
const columnClasses = {
  1: "",
  2: "[columns:2_10rem] gap-x-6",
  3: "[columns:3_10rem] gap-x-6",
};
/** For what belongs to the whole list and not to one of its columns. */
const across = "[column-span:all]";

/**
 * Tells the browser that too few are ticked, on the box where the focus should go then. It stands
 * inside the group, as its effect has to run before the group checks its new value.
 */
function Shortfall({ id, message, children }: { id: string; message: string; children: string }) {
  const { blind } = useContext(ListContext);
  const ref = useRef<HTMLParagraphElement>(null);
  // Each time: a search or a disabled option makes another box the first.
  useIsomorphicLayoutEffect(() => {
    const boxes =
      ref.current
        ?.closest("[role=group]")
        ?.querySelectorAll<HTMLInputElement>("input[type=checkbox]") ?? [];
    let isFirst = true;
    for (const box of boxes) {
      const row = box.closest("[data-counts]");
      const takes = isFirst && !box.disabled && !!row && (blind || !row.matches("[hidden]"));
      box.setCustomValidity(takes ? message : "");
      if (takes) isFirst = false;
    }
  });
  return (
    <p
      ref={ref}
      id={id}
      data-slot="checkbox-list-hint"
      className="text-muted-foreground text-xs wrap-break-word"
    >
      {children}
    </p>
  );
}

/**
 * A question with several answers: checkboxes with a limit, a search, and more on demand. Name it
 * with a FieldLabel or an `aria-label`.
 */
export const CheckboxList = forwardRef<HTMLDivElement, CheckboxListProps>(function CheckboxList(
  {
    options,
    all,
    value,
    defaultValue = none,
    onValueChange,
    name,
    min = 0,
    max = Number.POSITIVE_INFINITY,
    required = false,
    columns = 1,
    size = "md",
    limit = Number.POSITIVE_INFINITY,
    search = (options?.length ?? 0) >= 20,
    disabled = false,
    readOnly = false,
    labels,
    className,
    children,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalid,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwardedRef, () => root.current as HTMLDivElement, []);
  const { key, ref } = useFormReset(root);
  const [current, setCurrent] = useResetValue(key, value, defaultValue, sameItems);
  const hintId = useId();
  const { announce, region } = useAnnounce();

  // Every part says what it is, so that All and "none of these" know the others.
  // The options are known before they do, for the page that a server sends.
  const [entries, setEntries] = useState<ReadonlyMap<string, Entry>>(
    () =>
      new Map(
        options?.map(({ value, disabled = false }) => [value, { kind: "item", id: "", disabled }]),
      ),
  );
  const [register] = useState(() => (value: string, entry: Entry) => {
    setEntries((last) => new Map(last).set(value, entry));
    return () =>
      setEntries((last) => {
        const next = new Map(last);
        next.delete(value);
        return next;
      });
  });
  const isNone = (each: string) => entries.get(each)?.kind === "none";
  const count = (values: readonly string[]) => values.filter((each) => !isNone(each)).length;

  const change = (next: readonly string[], details: CheckboxListChangeDetails) => {
    const added = next.filter((each) => !current.includes(each));
    let ticked = [...next];
    if (added.some(isNone)) ticked = added.filter(isNone);
    else if (added.length > 0) ticked = ticked.filter((each) => !isNone(each));
    onValueChange?.(ticked, details);
    if (details.isCanceled) return;
    setCurrent(ticked);
    const chosen = count(ticked);
    if (chosen >= max && chosen > count(current)) announce(words.hint({ chosen, min, max }));
  };

  const [text, setText] = useState("");
  const query = search ? text.trim() : "";
  const parts = plain(query).split(/\s+/);
  const matches = (options ?? []).filter(
    ({ label }) => !query || parts.every((part) => plain(label).includes(part)),
  );

  // What has shown because it was ticked stays, or it would vanish under the finger.
  const [kept, setKept] = useState(current);
  if (current.some((each) => !kept.includes(each))) setKept([...new Set([...kept, ...current])]);
  const [open, setOpen] = useState(false);
  let late = matches.filter(
    ({ value }, index) => index >= limit && !kept.includes(value) && !current.includes(value),
  );
  // During a search all that was found shows. And a button in the place of one row saves nothing.
  if (open || query || late.length < 2) late = [];
  const shown = matches.filter((option) => !late.includes(option));

  /** The first of those that the button has brought. */
  const next = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!open || next.current === undefined) return;
    const rows = root.current?.querySelectorAll<HTMLElement>("[data-value]") ?? [];
    [...rows]
      .find((row) => row.dataset.value === next.current)
      ?.querySelector<HTMLElement>("[role=checkbox]")
      ?.focus();
    next.current = undefined;
  }, [open]);

  // Then no box could take the focus when the form is sent without an answer. The boxes hold it back
  // nevertheless, and the search is emptied, before the browser or the Form looks for the first one.
  const blind = query !== "" && matches.every((option) => option.disabled);
  useEffect(() => {
    if (!blind) return;
    const page = root.current?.getRootNode();
    const show = ({ target }: Event) => {
      const box = root.current?.querySelector<HTMLInputElement>("[data-counts] input:invalid");
      if (box && (target === box || target === box.form)) flushSync(() => setText(""));
    };
    // A form that checks itself is sent at once, and any other tells the box.
    page?.addEventListener("submit", show, true);
    page?.addEventListener("invalid", show, true);
    return () => {
      page?.removeEventListener("submit", show, true);
      page?.removeEventListener("invalid", show, true);
    };
  }, [blind]);

  // During a search All stands for what was found. In the order of the options, whenever they came.
  const own = new Set(options?.map(({ value }) => value));
  const reach = [
    ...matches.map(({ value }) => [value, entries.get(value)] as const),
    ...[...entries].filter(([value, { kind }]) => kind === "item" && !own.has(value)),
  ].filter((pair): pair is readonly [string, Entry] => pair[1] !== undefined);
  const enabled = reach.filter(([, entry]) => !entry.disabled).map(([value]) => value);
  const setAll = (ticked: boolean, details: CheckboxListChangeDetails) => {
    const others = current.filter((each) => !enabled.includes(each));
    change(ticked ? [...others, ...enabled] : others, details);
    if (details.isCanceled) return;
    const values = reach.map(([value]) => value);
    const left = values.filter((each) =>
      enabled.includes(each) ? ticked : current.includes(each),
    );
    announce(words.ticked(left.length, values.length));
  };

  const chosen = count(current);
  const hasHint = min > 0 || max !== Number.POSITIVE_INFINITY;
  const isAnswered = current.some(isNone);
  const list: List = {
    size,
    value: current,
    name,
    // The browser asks for each required checkbox by itself, and here one of them will do.
    required: required && current.length === 0,
    readOnly,
    disabled,
    invalid: ariaInvalid === true || ariaInvalid === "true",
    blind,
    full: chosen >= max,
    allLabel: query ? words.allShown(enabled.length) : undefined,
    reach,
    setAll,
    // None of these goes when others are ticked.
    canTickAll: count([...new Set([...current, ...enabled])]) <= max,
    register,
  };

  return (
    <BaseCheckboxGroup
      {...props}
      ref={ref}
      data-slot="checkbox-list"
      data-size={size}
      aria-invalid={ariaInvalid}
      aria-describedby={[describedBy, hasHint && hintId].filter(Boolean).join(" ") || undefined}
      className={cn("relative flex w-full min-w-0 flex-col gap-2", className)}
      disabled={disabled}
      value={current as string[]}
      onValueChange={change}
      render={(own, state) => (
        <ListContext.Provider value={{ ...list, disabled: state.disabled }}>
          <div {...own} />
        </ListContext.Provider>
      )}
    >
      {search && (
        // It is no answer: a Field around the list must not take it for its control.
        <BaseField.Root render={contentsOnly}>
          <SearchField
            size={size}
            aria-label={words.search}
            placeholder={words.search}
            disabled={disabled}
            value={text}
            onValueChange={setText}
            resultText={query ? words.found(matches.length) : ""}
            // Enter would send the form.
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
          />
        </BaseField.Root>
      )}
      <div data-slot="checkbox-list-body" className={columnClasses[columns]}>
        {all !== undefined && matches.length > 0 && <CheckboxListAll label={all} />}
        {options?.map((option) => (
          <CheckboxListItem
            key={option.value}
            {...option}
            // Still there, as what is ticked is submitted, found or not.
            hidden={!shown.includes(option)}
          />
        ))}
        {options && matches.length === 0 && (
          <p
            data-slot="checkbox-list-empty"
            className={cn("py-1.5 text-muted-foreground text-sm wrap-break-word", across)}
          >
            {query ? words.noMatch(query) : words.empty}
          </p>
        )}
        {late.length > 0 && (
          <div data-slot="checkbox-list-rest" className={cn("pt-1", across)}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-slot="checkbox-list-more"
              aria-expanded={false}
              // Its text stands below the labels.
              className={cn("-ms-3 text-muted-foreground", size === "lg" ? "ps-10" : "ps-9")}
              onClick={() => {
                next.current = late[0]?.value;
                setOpen(true);
              }}
            >
              {words.more(late.length)}
            </Button>
          </div>
        )}
        {children}
      </div>
      {hasHint && (
        <Shortfall id={hintId} message={chosen < min && !isAnswered ? words.tooFew(min) : ""}>
          {words.hint({ chosen, min, max })}
        </Shortfall>
      )}
      {region}
    </BaseCheckboxGroup>
  );
});

interface RowProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  slot: string;
  label: ReactNode;
  description?: ReactNode | undefined;
  /** For a checkbox that isn't one of the values. */
  box?: BaseCheckbox.Root.Props | undefined;
  /** What it submits, and the kind of value that is. */
  value?: string | undefined;
  kind?: Entry["kind"] | undefined;
  disabled?: boolean | undefined;
  onTick?: ((ticked: boolean) => void) | undefined;
  rowRef: ForwardedRef<HTMLDivElement>;
}

/** A checkbox and its label, all of which can be pressed. */
function Row({
  slot,
  label,
  description,
  box,
  value,
  kind = "item",
  disabled = false,
  onTick,
  className,
  hidden,
  rowRef,
  ...props
}: RowProps) {
  const list = useContext(ListContext);
  const { register, size } = list;
  const id = useId();
  useIsomorphicLayoutEffect(
    () => (value === undefined ? undefined : register(value, { kind, id, disabled })),
    [register, value, kind, id, disabled],
  );
  const isShut = disabled || (kind !== "none" && list.full && !list.value.includes(value ?? ""));
  const hasDescription = description !== undefined && description !== null;
  // In a Field, Base UI gives every checkbox the Field's own label and hint. Those stay with the group.
  const names = {
    id,
    "aria-labelledby": `${id}-label`,
    "aria-describedby": hasDescription ? `${id}-description` : undefined,
  };
  return (
    <div
      {...props}
      ref={rowRef}
      hidden={hidden}
      data-slot={slot}
      data-value={value}
      data-counts={value === undefined ? undefined : ""}
      className={cn(
        "relative break-inside-avoid items-start text-foreground",
        hidden ? "hidden" : "flex",
        sizes[size].row,
        className,
      )}
    >
      <Checkbox
        disabled={value === undefined ? disabled : isShut}
        value={value}
        name={list.name}
        required={list.required && (list.blind || !hidden) && value !== undefined}
        readOnly={list.readOnly}
        aria-invalid={list.invalid || undefined}
        onCheckedChange={onTick}
        {...box}
        id={`${id}-input`}
        className={cn(
          "mt-[calc((1lh-var(--glowyx-checkbox-list-box,1rem))/2+var(--checkbox-list-pad))]",
          sizes[size].box,
        )}
        render={(own) => <span {...own} {...names} />}
      />
      <div data-slot="checkbox-list-text" className="min-w-0 flex-1">
        <label
          id={`${id}-label`}
          htmlFor={`${id}-input`}
          data-slot="checkbox-list-label"
          className={cn(
            "block cursor-(--glowyx-cursor-action,pointer) select-none py-(--checkbox-list-pad) ps-2 wrap-anywhere",
            // Not the description, which may be what says why.
            "[:has([data-disabled])>*>&]:cursor-(--glowyx-cursor-disabled,not-allowed) [:has([data-disabled])>*>&]:opacity-50",
            "forced-colors:[:has([data-disabled])>*>&]:text-[GrayText] forced-colors:[:has([data-disabled])>*>&]:opacity-100",
            "[:has([data-readonly])>*>&]:cursor-default",
          )}
        >
          {label}
        </label>
        {hasDescription && (
          <div
            id={`${id}-description`}
            data-slot="checkbox-list-description"
            className="-mt-1 ps-2 pb-(--checkbox-list-pad) text-muted-foreground text-[0.875em]/[1.45] wrap-anywhere"
          >
            {description}
          </div>
        )}
      </div>
    </div>
  );
}

export interface CheckboxListItemOwnProps {
  /** What is submitted when it is ticked. */
  value: string;
  /** Its text. */
  label: ReactNode;
  /** A line below the text. */
  description?: ReactNode | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
}

export type CheckboxListItemProps = CheckboxListItemOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof CheckboxListItemOwnProps | "children">;

/** One option, in a list that you write yourself. */
export const CheckboxListItem = forwardRef<HTMLDivElement, CheckboxListItemProps>(
  function CheckboxListItem(props, ref) {
    return <Row {...props} rowRef={ref} slot="checkbox-list-item" />;
  },
);

export interface CheckboxListAllOwnProps {
  /** What it ticks, such as "All branches". */
  label: ReactNode;
}

export type CheckboxListAllProps = CheckboxListAllOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof CheckboxListAllOwnProps | "children">;

/**
 * Ticks and clears every option that isn't disabled, and shows a dash while only some are ticked. It
 * stands first in a list that you write yourself; with `options`, give the list `all` instead.
 */
export const CheckboxListAll = forwardRef<HTMLDivElement, CheckboxListAllProps>(
  function CheckboxListAll({ label, className, ...props }, ref) {
    const { allLabel, reach, value, setAll, canTickAll } = useContext(ListContext);
    const ticked = reach.filter(([each]) => value.includes(each)).length;
    const open = reach.filter(([, { disabled }]) => !disabled);
    const isDone = open.every(([each]) => value.includes(each));
    return (
      <Row
        {...props}
        rowRef={ref}
        slot="checkbox-list-all"
        label={allLabel ?? label}
        disabled={open.length === 0 || !(isDone || canTickAll)}
        box={{
          parent: true,
          checked: ticked > 0 && ticked === reach.length,
          indeterminate: ticked > 0 && ticked < reach.length,
          "aria-controls": reach.flatMap(([, { id }]) => id || []).join(" ") || undefined,
          onCheckedChange: (_, details) => setAll(!isDone, details),
        }}
        className={cn("mb-1 border-border border-b pb-1 font-medium", across, className)}
      />
    );
  },
);

export interface CheckboxListNoneOwnProps {
  /** What is submitted when it is ticked. Default `"none"`. */
  value?: string | undefined;
  /** Its text. Default `"None of these"`. */
  label?: ReactNode | undefined;
  /** The word above it. `null` leaves it out. Default `"or"`. */
  separator?: ReactNode | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
}

export type CheckboxListNoneProps = CheckboxListNoneOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof CheckboxListNoneOwnProps | "children">;

/** The answer that rules out the others: it clears them, and any of them clears it. */
export const CheckboxListNone = forwardRef<HTMLDivElement, CheckboxListNoneProps>(
  function CheckboxListNone(
    { value = "none", label = "None of these", separator = "or", className, ...props },
    ref,
  ) {
    const { size } = useContext(ListContext);
    return (
      <div data-slot="checkbox-list-last" className={cn("pt-1", across)}>
        {separator !== null && (
          <p
            data-slot="checkbox-list-separator"
            className={cn(
              "py-0.5 text-muted-foreground text-xs",
              // Below the labels.
              size === "lg" ? "ps-7" : "ps-6",
            )}
          >
            {separator}
          </p>
        )}
        <Row
          {...props}
          rowRef={ref}
          slot="checkbox-list-none"
          kind="none"
          value={value}
          label={label}
          className={className}
        />
      </div>
    );
  },
);

export interface CheckboxListOtherOwnProps {
  /** What is submitted when it is ticked. Default `"other"`. */
  value?: string | undefined;
  /** Its text. Default `"Other"`. */
  label?: ReactNode | undefined;
  /** The label of the text field that opens below it. Default `"Please say which"`. */
  inputLabel?: ReactNode | undefined;
  /** The name of the text in the form's data. It is sent only while Other is ticked. */
  inputName?: string | undefined;
  /** Holds the form back until something is written, while Other is ticked. Default `false`. */
  inputRequired?: boolean | undefined;
  /** The text, when you control it. */
  text?: string | undefined;
  /** The text at the start, and after a form's reset. Default `""`. */
  defaultText?: string | undefined;
  /** Runs at each change of the text. */
  onTextChange?: ((text: string) => void) | undefined;
  /** Takes it out of use. Default `false`. */
  disabled?: boolean | undefined;
}

export type CheckboxListOtherProps = CheckboxListOtherOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof CheckboxListOtherOwnProps | "children">;

/** An answer that isn't in the list: ticking it opens a text field right below. */
export const CheckboxListOther = forwardRef<HTMLDivElement, CheckboxListOtherProps>(
  function CheckboxListOther(
    {
      value = "other",
      label = "Other",
      inputLabel = "Please say which",
      inputName,
      inputRequired = false,
      text,
      defaultText = "",
      onTextChange,
      disabled = false,
      className,
      ...props
    },
    ref,
  ) {
    const { size, value: ticked, readOnly, disabled: isShut } = useContext(ListContext);
    const isTicked = ticked.includes(value);
    const own = useRef<HTMLDivElement>(null);
    const { key, ref: resetRef } = useFormReset(own);
    // Kept here while the field is away: people untick by mistake too.
    const [written, setWritten] = useResetValue(key, text, defaultText);
    const input = useRef<HTMLInputElement>(null);
    /** Whether a person has just ticked it, rather than the page. */
    const isPressed = useRef(false);
    useEffect(() => {
      if (isTicked && isPressed.current) input.current?.focus();
      isPressed.current = false;
    });
    return (
      <div ref={resetRef} data-slot="checkbox-list-extra" className={across}>
        <Row
          {...props}
          rowRef={ref}
          slot="checkbox-list-other"
          kind="other"
          value={value}
          label={label}
          disabled={disabled}
          onTick={(next) => {
            isPressed.current = next;
          }}
          className={className}
        />
        {isTicked && (
          // A Field of its own, so that the text has its own name, label and error.
          <Field
            name={inputName}
            disabled={disabled || isShut}
            className={cn("pt-0.5 pb-1", size === "lg" ? "ps-7" : "ps-6")}
          >
            <FieldLabel className="font-normal text-muted-foreground">{inputLabel}</FieldLabel>
            <Input
              ref={input}
              size={size}
              required={inputRequired}
              readOnly={readOnly}
              value={written}
              onValueChange={(next) => {
                setWritten(next);
                onTextChange?.(next);
              }}
            />
            <FieldError />
          </Field>
        )}
      </div>
    );
  },
);
