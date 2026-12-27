"use client";

import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import {
  PickerList,
  type PickerListLabels,
  type PickerListProps,
  type PickerRow,
  pickerListLabels,
} from "../../lib/people-picker-list.js";
import { safeUrl } from "../../lib/safe-url.js";

/** What the records are called, such as `{ one: "customer", other: "customers" }`. */
export interface RecordKind {
  one: string;
  other: string;
}

export interface RecordField<Item> {
  id: string;
  label: string;
  value: (item: Item) => ReactNode;
  /** Where the column's content stands. Default `"start"`. */
  align?: "start" | "end" | undefined;
}

export interface RecordPickerLabels extends PickerListLabels {
  /** The last row, which makes a record of what was typed. Default `"Create “Acme”"`. */
  create: (text: string) => string;
  /** That row while `onCreate` is at work. Default `"Creating “Acme”"`. */
  creating: (text: string) => string;
  /** Under that row when `onCreate` failed. Default `"“Acme” couldn't be created."`. */
  createFailed: (text: string) => string;
}

export interface RecordPickerDetails<Item = unknown> {
  /** The chosen records, as `load`, `knownRecords` or `onCreate` gave them. */
  records: Item[];
  reason: "choose" | "create" | "remove" | "clear";
  /** Refuses the change. */
  cancel: () => void;
}

type FromList = Pick<
  PickerListProps<unknown>,
  | "container"
  | "defaultOpen"
  | "delay"
  | "disabled"
  | "form"
  | "name"
  | "onError"
  | "onOpenChange"
  | "open"
  | "placeholder"
  | "readOnly"
  | "required"
  | "size"
>;

export interface RecordPickerOwnProps<Item = unknown, Multiple extends boolean | undefined = false>
  extends FromList {
  /** Asks your server for the records that fit `query`, a page at a time. */
  load: (request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<Item>>;
  /** The id of a record, which is its value. */
  getId: (item: Item) => string;
  /** The title of a record. */
  getTitle: (item: Item) => string;
  /** What the records are called. */
  kindLabel: RecordKind;
  /** Where a chip leads. Addresses that run a script are left out. Default none. */
  getHref?: ((item: Item) => string | undefined) | undefined;
  /** An icon of the record's kind, before its title. Default none. */
  getIcon?: ((item: Item) => ReactNode) | undefined;
  /** Up to three facts of a record, shown in columns. Default none. */
  fields?: readonly RecordField<Item>[] | undefined;
  /** `true`, or why this one can't be chosen. Default all can. */
  canChoose?: ((item: Item) => true | string) | undefined;
  /** Makes a record of what was typed: the new record, or `null` when the person gave up. */
  onCreate?: ((query: string) => Promise<Item | null>) | undefined;
  /** Records whose ids stand in `value` already. Default none. */
  knownRecords?: readonly Item[] | undefined;
  /** Whether several can be chosen. Default `false`. */
  multiple?: Multiple | undefined;
  /** The id of what is chosen, `null` for nothing. A list with `multiple`. Default none. */
  value?: (Multiple extends true ? readonly string[] : string | null) | undefined;
  /** What is chosen to begin with, and after a reset of the form. Default nothing. */
  defaultValue?: (Multiple extends true ? readonly string[] : string | null) | undefined;
  /** Called with the new ids, and with the records in `details`. */
  onValueChange?:
    | ((
        value: Multiple extends true ? string[] : string | null,
        details: RecordPickerDetails<Item>,
      ) => void)
    | undefined;
  /** How many can be joined at most. Default no limit. */
  max?: number | undefined;
  /** The words, in English unless you give others. Default English. */
  labels?: Partial<RecordPickerLabels> | undefined;
}

type InternalProps =
  | "add"
  | "arrange"
  | "below"
  | "chip"
  | "getText"
  | "knownItems"
  | "onChange"
  | "onRowKey"
  | "onRowPress"
  | "reasonOf"
  | "renderRow"
  | "rowName";

export type RecordPickerProps<
  Item = unknown,
  Multiple extends boolean | undefined = false,
> = RecordPickerOwnProps<Item, Multiple> &
  Omit<PickerListProps<Item>, keyof RecordPickerOwnProps | InternalProps>;

type Chosen = string | null | readonly string[];

interface LooseProps
  extends Omit<RecordPickerProps, "multiple" | "value" | "defaultValue" | "onValueChange"> {
  multiple?: boolean | undefined;
  value?: Chosen | undefined;
  defaultValue?: Chosen | undefined;
  onValueChange?: ((value: Chosen, details: RecordPickerDetails) => void) | undefined;
}

const none: readonly unknown[] = [];
const listOf = (value: Chosen): readonly string[] =>
  typeof value === "string" ? [value] : (value ?? []);
const isSame = (a: Chosen, b: Chosen) => JSON.stringify(a) === JSON.stringify(b);

const Root = forwardRef(function RecordPicker(
  {
    multiple = false,
    value: valueProp,
    defaultValue,
    onValueChange,
    getId,
    getTitle,
    getHref,
    getIcon,
    fields = [],
    canChoose,
    onCreate,
    kindLabel,
    knownRecords = none,
    max,
    labels,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    ...props
  }: LooseProps,
  forwardedRef: ForwardedRef<HTMLInputElement>,
): ReactElement {
  const words: RecordPickerLabels = {
    ...pickerListLabels,
    empty: `No ${kindLabel.other} found`,
    results: (count, hasMore) =>
      `${count} ${count === 1 ? kindLabel.one : kindLabel.other}${hasMore ? ", more below" : ""}`,
    create: (text) => `Create “${text}”`,
    creating: (text) => `Creating “${text}”`,
    createFailed: (text) => `“${text}” couldn't be created.`,
    ...labels,
  };
  const input = useRef<HTMLInputElement>(null);
  const { key, ref } = useFormReset(useMergedRefs(forwardedRef, input));
  const [chosen, setChosen] = useResetValue<Chosen>(key, valueProp, defaultValue ?? null, isSame);
  const value = listOf(chosen);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [made, setMade] = useState(none);
  const [creating, setCreating] = useState<string>();
  const [failed, setFailed] = useState<string>();
  const busy = useRef(false);
  const { announce, region } = useAnnounce();
  // Not a ref: it is filled and read while drawing, and nothing is drawn again for it.
  const [known] = useState(() => new Map<string, unknown>());
  for (const item of [...knownRecords, ...made]) known.set(getId(item), item);

  /** `false` when the app said no. */
  const change = (
    ids: string[],
    records: unknown[],
    reason: RecordPickerDetails["reason"],
    cancel?: () => void,
  ): boolean => {
    const next: Chosen = multiple ? ids : (ids[0] ?? null);
    let isCancelled = false;
    onValueChange?.(next, {
      records,
      reason,
      cancel: () => {
        isCancelled = true;
        cancel?.();
      },
    });
    if (!isCancelled) setChosen(next);
    return !isCancelled;
  };

  // The newest ones, for a record that takes its time to be made.
  const latest = useRef({ value, change, key, chosen });
  useIsomorphicLayoutEffect(() => {
    latest.current = { value, change, key, chosen };
  });

  const isGone = useRef(false);
  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
    };
  }, []);

  // How often the list was closed: an answer closes only the one it was asked from.
  const openings = useRef(0);

  const create = (text: string) => {
    if (busy.current || !onCreate) return;
    const asked = { opening: openings.current, key, chosen: JSON.stringify(chosen) };
    busy.current = true;
    setCreating(text);
    setFailed(undefined);
    new Promise<unknown>((resolve) => resolve(onCreate(text))).then(
      (item) => {
        if (isGone.current) return;
        busy.current = false;
        setCreating(undefined);
        // Back to the field, unless somebody has gone on to something else.
        if (document.activeElement === document.body) input.current?.focus();
        if (item == null) return;
        const id = getId(item);
        known.set(id, item);
        setMade((before) => [...before, item]);
        const now = latest.current;
        // The form was reset, or another one was chosen in the meantime: that stands.
        if (asked.key !== now.key) return;
        if (!multiple && asked.chosen !== JSON.stringify(now.chosen)) return;
        const ids = multiple ? [...new Set([...now.value, id])] : [id];
        if (max !== undefined && ids.length > max) {
          announce(words.full(max));
          return;
        }
        const records = ids.flatMap((one) => known.get(one) ?? []);
        const chose = now.change(ids, records, "create");
        if (chose && !multiple && asked.opening === openings.current) {
          setOwnOpen(false);
          onOpenChange?.(false);
        }
      },
      (error: unknown) => {
        (props.onError ?? console.error)(error);
        if (isGone.current) return;
        busy.current = false;
        setCreating(undefined);
        setFailed(text);
        announce(words.createFailed(text));
      },
    );
  };

  const hasRoom = max === undefined || !multiple || value.length < max;
  /** Whether one of them, or a chosen one, is called that already. */
  const isNamed = (text: string, rows: readonly PickerRow<unknown>[]) => {
    const { compare } = new Intl.Collator(undefined, { sensitivity: "accent" });
    const chosenOnes = value.flatMap((id) => known.get(id) ?? []);
    return [...rows.map(({ item }) => item), ...chosenOnes].some(
      (item) => compare(getTitle(item).trim(), text) === 0,
    );
  };

  const renderRow = ({ item }: { item: unknown }) => (
    <span data-slot="record-picker-option" className="@container block">
      <span
        data-slot="record-picker-row"
        className="flex min-w-0 @sm:flex-row flex-col @sm:items-baseline @sm:gap-3 wrap-anywhere"
      >
        <span
          data-slot="record-picker-title"
          className="flex min-w-0 @sm:flex-1 items-center gap-2 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          {getIcon && (
            <span data-slot="record-picker-icon" aria-hidden="true" className="shrink-0">
              {getIcon(item)}
            </span>
          )}
          <bdi data-slot="record-picker-name" className="min-w-0">
            {getTitle(item)}
          </bdi>
        </span>
        {fields.map((field) => (
          <span
            key={field.id}
            data-slot="record-picker-field"
            className={cn(
              "min-w-0 @sm:w-24 @sm:shrink-0 text-muted-foreground text-xs",
              field.align === "end" && "@sm:text-end",
            )}
          >
            <span
              data-slot="record-picker-label"
              className="@sm:sr-only"
            >{`, ${field.label}: `}</span>
            <bdi>{field.value(item)}</bdi>
          </span>
        ))}
      </span>
    </span>
  );

  return (
    <PickerList<unknown>
      {...props}
      ref={ref}
      labels={{ ...words, full: () => words.full(max ?? 0) }}
      getId={getId}
      getText={getTitle}
      knownItems={[...knownRecords, ...made]}
      // Those made here come after: your server may not find them yet, or has answered before.
      arrange={(items, query) => {
        const wanted = query.toLowerCase();
        const mine = made.filter((item) => getTitle(item).toLowerCase().includes(wanted));
        return [{ rows: [...items, ...mine].map((item) => ({ id: getId(item), item })) }];
      }}
      renderRow={renderRow}
      reasonOf={
        canChoose &&
        ((item) => {
          const answer = canChoose(item);
          return answer === true ? undefined : answer;
        })
      }
      add={
        onCreate &&
        ((query, rows) => {
          const text = creating ?? query;
          if (text === "" || !hasRoom) return undefined;
          if (creating === undefined && isNamed(text, rows)) return undefined;
          return {
            label: creating === undefined ? words.create(text) : words.creating(text),
            busy: creating !== undefined,
            error: failed === text ? words.createFailed(text) : undefined,
            run: () => create(text),
          };
        })
      }
      chip={(id) => {
        const item = known.get(id);
        if (item === undefined) return {};
        const link = safeUrl(getHref?.(item));
        return {
          media: getIcon?.(item),
          text: link ? (
            <a
              data-slot="record-picker-link"
              href={link.href}
              className="inline-block min-h-6 content-center rounded-sm underline underline-offset-2 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
            >
              <bdi>{getTitle(item)}</bdi>
            </a>
          ) : undefined,
        };
      }}
      // The ring of the frame stands there for a chip's link too: the box shows its own.
      className={cn(
        getHref &&
          "[&_[data-slot=multi-select-input]:focus-visible]:underline [&_[data-slot=multi-select-input]:focus-visible]:outline-2 [&_[data-slot=multi-select-input]:focus-visible]:outline-ring",
        props.className,
      )}
      multiple={multiple}
      value={value}
      max={max}
      open={openProp ?? ownOpen}
      onOpenChange={(open) => {
        if (!open) openings.current += 1;
        setOwnOpen(open);
        onOpenChange?.(open);
      }}
      onChange={(ids, records, reason, cancel) => {
        setFailed(undefined);
        change(ids, records, reason, cancel);
      }}
      below={region}
    />
  );
});

/**
 * Joins a record to others from a list of your own: search, choose, see them as chips, or make a new
 * one at once. Its value is ids. `className` styles the field; `ref` and other props go to the input.
 */
export const RecordPicker = Root as unknown as <
  Item = unknown,
  Multiple extends boolean | undefined = false,
>(
  props: RecordPickerProps<Item, Multiple> & RefAttributes<HTMLInputElement>,
) => ReactElement;
