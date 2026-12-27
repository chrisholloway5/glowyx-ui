import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxInput,
  type ComboboxInputProps,
  ComboboxItem,
  ComboboxList,
} from "../components/ui/combobox.js";
import {
  MultiSelect,
  MultiSelectChip,
  MultiSelectContent,
  MultiSelectField,
  MultiSelectGroup,
  MultiSelectGroupLabel,
  MultiSelectItem,
  MultiSelectList,
} from "../components/ui/multi-select.js";
import {
  type AsyncOptionsPage,
  type AsyncOptionsRequest,
  useAsyncOptions,
} from "../hooks/use-async-options.js";
import { useMergedRefs } from "../hooks/use-merged-refs.js";
import type { FieldSize } from "./field-styles.js";
import {
  PickerAddText,
  type PickerListLabels,
  PickerRowText,
  PickerStatus,
  useFurtherPages,
  useLastAnswer,
} from "./people-picker-status.js";

export { type PickerListLabels, pickerListLabels } from "./people-picker-status.js";

/** Stands between a team and somebody in it, in the id of that row. */
export const WITHIN = "\n";

/**
 * One option of the list. `id` is the row's own: somebody who stands there by themselves and in a
 * team too has two rows and one value. A row in another has that one's id, `WITHIN` and its own.
 */
export interface PickerRow<Item> {
  id: string;
  item: Item;
  /** How far it stands in, such as a member below its team. Default `0`. */
  level?: number | undefined;
}

export interface PickerGroup<Item> {
  /** A heading above the rows. */
  label?: string | undefined;
  rows: readonly PickerRow<Item>[];
}

/** The last row, which makes a new record. */
export interface PickerAdd {
  label: string;
  busy: boolean;
  /** Why it failed, shown in the row. */
  error?: string | undefined;
  run: () => void;
}

export type PickerReason = "choose" | "remove" | "clear" | "create";

type InputProps = Omit<
  ComboboxInputProps,
  | "children"
  | "clearLabel"
  | "defaultValue"
  | "form"
  | "name"
  | "onChange"
  | "size"
  | "triggerLabel"
  | "value"
>;

export interface PickerListProps<Item> extends InputProps {
  load: (request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<Item>>;
  getId: (item: Item) => string;
  /** The name of an item: what the field and the chip say. */
  getText: (item: Item) => string;
  /** Items the page has already, so that chosen ids have their names. */
  knownItems?: readonly Item[] | undefined;
  /**
   * Puts what `load` gave into groups. `query` is empty before anybody types, and `atOpening` are
   * the ids that were chosen when the list opened: a row that goes for one of them goes only then,
   * and not from under the pointer.
   */
  arrange: (
    items: readonly Item[],
    query: string,
    atOpening: readonly string[],
  ) => readonly PickerGroup<Item>[];
  /** What a row shows. */
  renderRow: (row: PickerRow<Item>) => ReactNode;
  /** What a row is called, for a screen reader. Default: what it shows. */
  rowName?: ((row: PickerRow<Item>) => string) | undefined;
  /** Why a row can't be chosen. It stays within reach of the keys. */
  reasonOf?: ((item: Item) => string | undefined) | undefined;
  /** A key on the highlighted row. `true` when it was taken. */
  onRowKey?: ((key: string, row: PickerRow<Item>) => boolean) | undefined;
  /** A row was taken. `true` when that did something else than choosing it. */
  onRowPress?: ((row: PickerRow<Item>) => boolean) | undefined;
  /** The last row, if there is to be one. `rows` are the others in the list. */
  add?: ((query: string, rows: readonly PickerRow<Item>[]) => PickerAdd | undefined) | undefined;
  /** A chip of its own: what stands before the name, and in place of it. */
  chip?:
    | ((id: string, item: Item | undefined) => { media?: ReactNode; text?: ReactNode })
    | undefined;
  multiple: boolean;
  /** The chosen ids. The picker holds them. */
  value: readonly string[];
  onChange: (ids: string[], items: Item[], reason: PickerReason, cancel: () => void) => void;
  max?: number | undefined;
  labels: PickerListLabels;
  size?: FieldSize | undefined;
  required?: boolean | undefined;
  readOnly?: boolean | undefined;
  disabled?: boolean | undefined;
  delay?: number | undefined;
  name?: string | undefined;
  form?: string | undefined;
  onError?: ((error: unknown) => void) | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  container?:
    | HTMLElement
    | ShadowRoot
    | null
    | RefObject<HTMLElement | ShadowRoot | null>
    | undefined;
  /** Says what has to be said below the field. */
  below?: ReactNode | undefined;
}

const ADD = "+add";
const none: readonly string[] = [];
/** A field may be narrower than what can be read, as in a card on a phone with large text. */
const popupWidth = "min-w-[min(12rem,var(--available-width))]";
type BaseKeyboardEvent = KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void };

function PickerListInner(
  {
    load,
    getId,
    getText,
    knownItems,
    arrange,
    renderRow,
    rowName,
    reasonOf,
    onRowKey,
    onRowPress,
    add,
    chip,
    multiple,
    value,
    onChange,
    max,
    labels: words,
    size,
    delay,
    name,
    form,
    onError,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    container,
    below,
    placeholder,
    required,
    readOnly,
    disabled,
    onKeyDown,
    ...props
  }: PickerListProps<unknown>,
  forwardedRef: ForwardedRef<HTMLInputElement>,
): ReactElement {
  const input = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs(forwardedRef, input);

  // Whatever has come, so that a chosen one keeps its name.
  const [known] = useState(() => new Map<string, unknown>());
  for (const item of knownItems ?? []) known.set(getId(item), item);

  const {
    items,
    status,
    hasMore,
    loadMore,
    retry,
    query,
    setQuery,
    onOpenChange: tell,
    statusText,
  } = useAsyncOptions<unknown>({
    load: async (request) => {
      try {
        const page = await load(request);
        for (const item of page.items) known.set(getId(item), item);
        return page;
      } catch (error) {
        if (!request.signal.aborted) (onError ?? console.error)(error);
        throw error;
      }
    },
    delay,
    labels: { loading: words.loading, error: words.error },
  });

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = openProp ?? ownOpen;
  useEffect(() => tell(isOpen), [tell, isOpen]);
  const [seenOpen, setSeenOpen] = useState(false);
  const [atOpening, setAtOpening] = useState(none);
  if (seenOpen !== isOpen) {
    setSeenOpen(isOpen);
    if (isOpen) setAtOpening(value);
  }

  // ---- The rows. While the next answer is on its way, the old ones stay.

  const isOutdated = status === "waiting" || status === "loading";
  const shown = useLastAnswer(items, query.trim(), isOutdated);
  // Before the first answer there is nothing to arrange.
  const isUnasked = status === "idle" || (isOutdated && shown.items.length === 0);
  const groups: readonly PickerGroup<unknown>[] = isUnasked
    ? []
    : arrange(shown.items, shown.query, atOpening);
  const rows = new Map<string, PickerRow<unknown>>();
  const listed: { label?: string | undefined; items: string[] }[] = [];
  for (const group of groups) {
    const ids: string[] = [];
    for (const row of group.rows) {
      const own = getId(row.item);
      known.set(own, row.item);
      // Multi Select puts first what was chosen at the opening. It has left its team then.
      const isFirst = multiple && atOpening.includes(own);
      const id = isFirst ? own : row.id;
      // The first one counts, so that "Me" or "lately" isn't there again among the results.
      if (rows.has(id)) continue;
      rows.set(id, isFirst ? { ...row, id, level: 0 } : row);
      ids.push(id);
    }
    if (ids.length > 0) listed.push({ label: group.label, items: ids });
  }
  const extra = add?.(query.trim(), [...rows.values()]);
  if (extra) listed.push({ items: [ADD] });
  const isGrouped = listed.some((group) => group.label !== undefined);
  const entries: unknown[] = isGrouped ? listed : listed.flatMap((group) => group.items);

  const idOf = (id: string) => {
    const row = rows.get(id);
    return row ? getId(row.item) : id;
  };
  const isSame = (row: string, id: string) =>
    rows.has(id) || !id.includes(WITHIN)
      ? idOf(row) === idOf(id)
      : // The highlighted one has gone with its team, which takes the highlight.
        id.startsWith(row + WITHIN);
  const textOf = (id: string) => {
    const item = known.get(idOf(id));
    return item === undefined ? id : getText(item);
  };

  // ---- Further pages.

  const [list, setList] = useState<HTMLDivElement | null>(null);
  useFurtherPages({ list, isOn: isOpen && hasMore, items, count: rows.size, loadMore });

  // ---- Keys and presses.

  const highlighted = useRef<string>(undefined);
  const highlightedAt = useRef(-1);
  const retryButton = useRef<HTMLButtonElement>(null);

  const onInputKeyDown = (event: BaseKeyboardEvent) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !isOpen) return;
    const { key: pressed, currentTarget: field } = event;
    const stop = () => {
      event.preventDefault();
      event.preventBaseUIHandler();
    };
    // The options are still those of the text before.
    if (pressed === "Enter" && isOutdated) return stop();
    const isLast = highlightedAt.current === rows.size + (extra ? 1 : 0) - 1;
    if ((pressed === "Tab" || (pressed === "ArrowDown" && isLast)) && retryButton.current) {
      stop();
      retryButton.current.focus();
      return;
    }
    if (pressed !== "ArrowLeft" && pressed !== "ArrowRight") return;
    const row = highlighted.current === undefined ? undefined : rows.get(highlighted.current);
    if (!row || !onRowKey) return;
    // Right to left, the arrow that opens points the other way.
    const isRtl = getComputedStyle(field).direction === "rtl";
    const forward = pressed === (isRtl ? "ArrowLeft" : "ArrowRight");
    if (onRowKey(forward ? "open" : "close", row)) stop();
  };

  const press = (next: readonly string[], cancel: () => void): void => {
    // Emptying a text that nobody chose is no change.
    if (next.length + value.length === 0) return;
    const added = next.find((id) => !value.includes(id));
    if (added === ADD) {
      cancel();
      if (!extra?.busy) extra?.run();
      return;
    }
    const row = added === undefined ? undefined : rows.get(added);
    if (row && (reasonOf?.(row.item) !== undefined || onRowPress?.(row))) {
      cancel();
      return;
    }
    const ids = next.map(idOf);
    const found = ids.flatMap((id) => known.get(id) ?? []);
    let reason: PickerReason = "choose";
    if (next.length === 0) reason = "clear";
    else if (added === undefined) reason = "remove";
    onChange(ids, found, reason, cancel);
  };

  const changeOpen = (open: boolean, reason: string) => {
    onOpenChange?.(open);
    setOwnOpen(open);
    if (open && reason !== "input-change") setQuery("", { reason: "none" });
  };

  const shared = {
    filter: null,
    itemToStringLabel: textOf,
    itemToStringValue: String,
    isItemEqualToValue: isSame,
    // The last one isn't the end while there are more.
    loopFocus: !hasMore,
    open: isOpen,
    onInputValueChange: (text: string, details: { reason: string }) => {
      if (details.reason === "input-change" || details.reason === "clear-press") {
        setQuery(text, details);
      }
    },
    onItemHighlighted: (id: string | undefined, { index }: { index: number }) => {
      highlighted.current = id;
      highlightedAt.current = index;
    },
    onOpenChangeComplete: (open: boolean) => {
      if (!open) setQuery("", { reason: "none" });
    },
    name,
    form,
    required,
    readOnly,
    disabled,
  };
  const field = {
    ...props,
    ref,
    size,
    placeholder,
    onKeyDown: onInputKeyDown,
  };

  const Item = multiple ? MultiSelectItem : ComboboxItem;
  const Group = multiple ? MultiSelectGroup : ComboboxGroup;
  const GroupLabel = multiple ? MultiSelectGroupLabel : ComboboxGroupLabel;

  const drawRow = (id: string): ReactNode => {
    if (id === ADD && extra) {
      return (
        <Item key={ADD} value={ADD} data-slot="picker-add" aria-busy={extra.busy || undefined}>
          <PickerAddText {...extra} />
        </Item>
      );
    }
    const row = rows.get(id);
    if (!row) return null;
    const reason = reasonOf?.(row.item);
    return (
      <Item
        key={id}
        value={id}
        aria-label={rowName && [rowName(row), reason].filter(Boolean).join(", ")}
        // Base UI says it of its own for one that is out of use.
        {...(reason !== undefined && { "aria-disabled": true })}
        className={cn(
          row.level && (row.level > 1 ? "ps-12" : "ps-7"),
          reason !== undefined && "text-muted-foreground",
        )}
      >
        <PickerRowText reason={reason}>{renderRow(row)}</PickerRowText>
      </Item>
    );
  };
  const draw = (entry: unknown, index: number): ReactNode => {
    if (typeof entry === "string") return drawRow(entry);
    const group = entry as (typeof listed)[number];
    return (
      <Group key={group.label ?? `group:${index}`}>
        {group.label !== undefined && <GroupLabel>{group.label}</GroupLabel>}
        {group.items.map(drawRow)}
      </Group>
    );
  };
  const listProps = {
    ref: setList,
    "aria-busy": isOutdated || status === "loading-more" || undefined,
    className: cn(isOutdated && "opacity-60"),
    children: draw,
  };

  const rest = (
    <>
      {/* Never drawn. Without one, Base UI has the Escape that closes an empty list close the dialog around it too. */}
      <ComboboxEmpty className="hidden" />
      <PickerStatus
        status={status}
        isOutdated={isOutdated}
        count={rows.size}
        isBare={entries.length === 0}
        hasMore={hasMore}
        statusText={statusText}
        labels={words}
        input={input}
        retryButton={retryButton}
        onRetry={retry}
      />
    </>
  );

  return (
    <>
      {multiple ? (
        <MultiSelect<string>
          {...shared}
          items={entries}
          value={value}
          max={max}
          labels={words}
          onValueChange={(next, details) => press(next, () => details.cancel())}
          onOpenChange={(open, details) => changeOpen(open, details.reason)}
        >
          <MultiSelectField {...field}>
            {(id: string) => {
              const own = chip?.(id, known.get(id));
              return <MultiSelectChip media={own?.media}>{own?.text}</MultiSelectChip>;
            }}
          </MultiSelectField>
          <MultiSelectContent container={container} className={popupWidth}>
            <MultiSelectList {...listProps} />
            {rest}
          </MultiSelectContent>
        </MultiSelect>
      ) : (
        <Combobox<string>
          {...shared}
          items={entries as string[]}
          value={value[0] ?? null}
          onValueChange={(next, details) =>
            press(next === null ? [] : [next], () => details.cancel())
          }
          onOpenChange={(open, details) => changeOpen(open, details.reason)}
        >
          <ComboboxInput {...field} clearLabel={words.clear} triggerLabel={words.open} />
          <ComboboxContent container={container} className={popupWidth}>
            <ComboboxList {...listProps} />
            {rest}
          </ComboboxContent>
        </Combobox>
      )}
      {below}
    </>
  );
}

/**
 * The field and the list that the pickers share: it loads, arranges rows into groups and holds the
 * ids that are chosen.
 */
export const PickerList = forwardRef(PickerListInner) as <Item>(
  props: PickerListProps<Item> & { ref?: ForwardedRef<HTMLInputElement> },
) => ReactElement;
