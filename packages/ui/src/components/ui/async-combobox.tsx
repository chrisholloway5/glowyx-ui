"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { CircleAlertIcon } from "lucide-react";
import {
  forwardRef,
  type KeyboardEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type AsyncOptionsPage,
  type AsyncOptionsRequest,
  useAsyncOptions,
} from "../../hooks/use-async-options.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import { itemLabel } from "../../lib/multi-select-items.js";
import { Button } from "./button.js";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  type ComboboxInputProps,
  ComboboxItem,
  ComboboxList,
} from "./combobox.js";
import {
  MultiSelect,
  MultiSelectContent,
  MultiSelectField,
  MultiSelectItem,
  type MultiSelectLabels,
  MultiSelectList,
} from "./multi-select.js";
import { Skeleton } from "./skeleton.js";
import { Spinner } from "./spinner.js";

export interface AsyncComboboxLabels
  extends Pick<MultiSelectLabels, "open" | "clear" | "remove" | "chosen" | "added" | "removed"> {
  /** Read out while the list waits for an answer. Default `"Loading"`. */
  loading: string;
  /** Read out once an answer is there. Default `"20 results, more below"`, or `"8 results"`. */
  results: (count: number, hasMore: boolean) => string;
  /** Below the options while there are more of them. Default `"Showing 20"`. */
  showing: (count: number) => string;
  /** In that place while they are on their way. Default `"Loading more"`. */
  loadingMore: string;
  /** When nothing fits what was typed. Default `"No results"`. */
  empty: string;
  /** When `load` has failed. Default `"Could not load"`. */
  error: string;
  /** The button beside that. Default `"Try again"`. */
  retry: string;
  /** What the list says while the text is shorter than `minLength`. Default `"Type at least 3 letters"`. */
  tooShort: (minLength: number) => string;
}

const english = {
  loading: "Loading",
  results: (count: number, hasMore: boolean) =>
    `${count} ${count === 1 ? "result" : "results"}${hasMore ? ", more below" : ""}`,
  showing: (count: number) => `Showing ${count}`,
  loadingMore: "Loading more",
  empty: "No results",
  error: "Could not load",
  retry: "Try again",
  tooShort: (letters: number) => `Type at least ${letters} ${letters === 1 ? "letter" : "letters"}`,
};

/** Base UI's details: the reason, the event and `cancel()`. And the items themselves. */
export type AsyncComboboxDetails<Item = unknown> = BaseCombobox.Root.ChangeEventDetails & {
  /** What is chosen, as `load` or `loadItem` gave it. */
  items: Item[];
};

export interface AsyncComboboxOwnProps<
  Item = unknown,
  Multiple extends boolean | undefined = false,
> {
  /**
   * Asks your server for the options that fit `query`, a page at a time. Give back `cursor` as long as
   * there are more: it comes with the request for the next page.
   */
  load: (request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<Item>>;
  /** Loads the option of a value that no page has brought yet. Without it, the field shows the value. */
  loadItem?:
    | ((
        value: string,
        options: { signal: AbortSignal },
      ) => Item | null | undefined | Promise<Item | null | undefined>)
    | undefined;
  /** Options that the page has already, such as the chosen one: their names are there at once. */
  knownItems?: readonly Item[] | undefined;
  /** Whether several can be chosen. The field shows them as chips. Default `false`. */
  multiple?: Multiple | undefined;
  /** The value of what is chosen, `null` for nothing. A list with `multiple`. */
  value?: (Multiple extends true ? readonly string[] : string | null) | undefined;
  /** What is chosen to begin with, and after a reset of the form. */
  defaultValue?: (Multiple extends true ? readonly string[] : string | null) | undefined;
  /** Called with the new value. The options themselves are in `details.items`, and `details.cancel()` refuses the change. */
  onValueChange?:
    | ((
        value: Multiple extends true ? string[] : string | null,
        details: AsyncComboboxDetails<Item>,
      ) => void)
    | undefined;
  /** The text of an option. Not needed for texts and for `{ value, label }`. */
  itemToStringLabel?: ((item: Item) => string) | undefined;
  /** The value of an option, which has to be its own, such as its id. Not needed for texts and for `{ value, label }`. */
  itemToStringValue?: ((item: Item) => string) | undefined;
  /** Which options can't be chosen. Default: those with `disabled: true`. */
  isItemDisabled?: ((item: Item) => boolean) | undefined;
  /** Draws what stands in an option's row. Default: its text. */
  renderItem?: ((item: Item) => ReactNode) | undefined;
  /** How many letters it takes to search. Default `0`, which loads a first page when the list opens. */
  minLength?: number | undefined;
  /** How long the typing has to pause before a request goes out, in milliseconds. Default `250`. */
  delay?: number | undefined;
  /** Keeps the answers, by text, for as long as the field is there. Default `true`. */
  cache?: boolean | undefined;
  /** Called with what `load` or `loadItem` threw. Without it, that goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** The height, as Button's: `sm` is 32px, `md` 40px and `lg` 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** What shows while nothing is chosen. */
  placeholder?: string | undefined;
  /** Shows a button that clears the choice. Default `false`. */
  showClear?: boolean | undefined;
  /** The words, in English unless you give others. */
  labels?: Partial<AsyncComboboxLabels> | undefined;
  /** The name in a form, which gets the value, or one entry for each with `multiple`. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** Whether something must be chosen before the form is submitted. Default `false`. */
  required?: boolean | undefined;
  /** Whether the choice is fixed. The list still opens, and a form submits it. Default `false`. */
  readOnly?: boolean | undefined;
  /** Whether it is out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** Whether the list is open. Use with `onOpenChange`. */
  open?: boolean | undefined;
  /** Whether the list is open at the start. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when the list opens or closes. */
  onOpenChange?:
    | ((open: boolean, details: BaseCombobox.Root.ChangeEventDetails) => void)
    | undefined;
  /** Where the list is put. Default: the end of the page. */
  container?:
    | HTMLElement
    | ShadowRoot
    | null
    | RefObject<HTMLElement | ShadowRoot | null>
    | undefined;
}

export type AsyncComboboxProps<
  Item = unknown,
  Multiple extends boolean | undefined = false,
> = AsyncComboboxOwnProps<Item, Multiple> &
  Omit<
    ComboboxInputProps,
    keyof AsyncComboboxOwnProps | "children" | "clearLabel" | "triggerLabel"
  >;

type Keys = readonly string[];
type Chosen = string | null | Keys;

/** The same props as they are in here, where nobody knows the kind of the items. */
interface LooseProps
  extends Omit<AsyncComboboxProps, "multiple" | "value" | "defaultValue" | "onValueChange"> {
  multiple?: boolean | undefined;
  value?: Chosen | undefined;
  defaultValue?: Chosen | undefined;
  onValueChange?: ((value: Chosen, details: AsyncComboboxDetails) => void) | undefined;
}

const none: Keys = [];
const keysOf = (value: Chosen): Keys => (typeof value === "string" ? [value] : (value ?? none));
const isSame = (a: Chosen, b: Chosen) => JSON.stringify(a) === JSON.stringify(b);
const isMarkedDisabled = (item: unknown) =>
  (item as { disabled?: unknown } | null | undefined)?.disabled === true;

/** So close to the end of the list, in rows and in pixels, the next page is asked for. */
const NEAR = { rows: 3, room: "96px" };

/** Asks for the item of a value for as long as it is missing. */
function MissingItem({
  id,
  load,
}: {
  id: string;
  load: (id: string, signal: AbortSignal) => void;
}): null {
  useEffect(() => {
    const controller = new AbortController();
    load(id, controller.signal);
    return () => controller.abort();
  }, [id, load]);
  return null;
}

interface RowProps {
  id: string;
  item: unknown;
  label: string;
  renderItem: ((item: unknown) => ReactNode) | undefined;
  /** Its place, while nobody knows how long the list is. */
  place: number | undefined;
  disabled: boolean;
  multiple: boolean;
}

// Drawn again only when its own option changes: neither a letter that is typed nor a further page
// touches those that are there.
const Row = memo(function Row({
  id,
  item,
  label,
  renderItem,
  place,
  disabled,
  multiple,
}: RowProps): ReactElement {
  const shared = { value: id, "aria-setsize": place && -1, "aria-posinset": place };
  // Which ones are out of use, a Multi Select knows from its root.
  if (multiple) return <MultiSelectItem {...shared}>{renderItem?.(item)}</MultiSelectItem>;
  return (
    <ComboboxItem {...shared} disabled={disabled}>
      {renderItem ? renderItem(item) : label}
    </ComboboxItem>
  );
});

const lineFrames =
  "@keyframes glowyx-async-combobox-line{from{transform:translateX(calc(-100% * var(--glowyx-async-combobox-dir, 1)))}to{transform:translateX(calc(250% * var(--glowyx-async-combobox-dir, 1)))}}";

/** The thin line that says that other options are coming. */
function Line(): ReactElement {
  return (
    <div
      aria-hidden="true"
      data-slot="async-combobox-line"
      // As large as the popup, whose round corners cut it off.
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[inherit]"
    >
      <div
        data-slot="async-combobox-line-light"
        className="h-0.5 w-2/5 animate-[glowyx-async-combobox-line_1.4s_ease-in-out_infinite] bg-primary motion-reduce:w-full motion-reduce:animate-none motion-reduce:opacity-60 rtl:[--glowyx-async-combobox-dir:-1] forced-colors:bg-[Highlight]"
      />
      {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
      <style {...{ href: "glowyx-async-combobox", precedence: "default" }}>{lineFrames}</style>
    </div>
  );
}

const widths = ["w-3/5", "w-2/5", "w-1/2"];

/** Three rows as high as those that will come. */
function Waiting({ multiple }: { multiple: boolean }): ReactElement {
  return (
    <div aria-hidden="true" data-slot="async-combobox-waiting">
      {widths.map((width) => (
        <div
          key={width}
          data-slot="async-combobox-waiting-row"
          className="flex h-8 items-center gap-2 px-2"
        >
          {multiple && (
            <Skeleton className="size-4 shrink-0 rounded-(--glowyx-radius-mark,min(calc(var(--radius)/3),0.375rem))" />
          )}
          <Skeleton className={cn("h-3.5", width)} />
        </div>
      ))}
    </div>
  );
}

type BaseKeyboardEvent = KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler: () => void };

const hasModifier = (event: KeyboardEvent) =>
  event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;

const Root = forwardRef<HTMLInputElement, LooseProps>(function AsyncCombobox(
  {
    load,
    loadItem,
    knownItems = [],
    multiple = false,
    value: valueProp,
    defaultValue = multiple ? none : null,
    onValueChange,
    itemToStringLabel,
    itemToStringValue,
    isItemDisabled = isMarkedDisabled,
    renderItem,
    minLength = 0,
    delay,
    cache,
    onError,
    size,
    variant,
    placeholder,
    showClear,
    labels,
    name,
    form,
    required,
    readOnly,
    disabled,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    container,
    onKeyDown,
    ...props
  },
  forwardedRef,
) {
  const words = { ...english, ...labels };
  const input = useRef<HTMLInputElement>(null);
  const { key, ref } = useFormReset(useMergedRefs(forwardedRef, input));
  const [value, setValue] = useResetValue<Chosen>(key, valueProp, defaultValue, isSame);
  const chosen = keysOf(value);

  // ---- The items by their values: whatever has come, so that a chosen one keeps its name.

  const keyOf = (item: unknown) =>
    itemToStringValue?.(item) ?? String((item as { value?: unknown } | null)?.value ?? item);
  /** `undefined` stands for one that `loadItem` hasn't found. */
  const [known, setKnown] = useState<ReadonlyMap<string, unknown>>(
    () => new Map(knownItems.map((item) => [keyOf(item), item])),
  );
  const learn = (entries: readonly (readonly [string, unknown])[]) =>
    setKnown((before) => new Map([...before, ...entries]));
  // A form that loads what it edits hands them on later, together with the value.
  const late = knownItems.filter((item) => known.get(keyOf(item)) === undefined);
  if (late.length > 0) learn(late.map((item) => [keyOf(item), item]));
  const report = (error: unknown) => (onError ?? console.error)(error);

  const missing = loadItem ? chosen.filter((id) => !known.has(id)) : none;
  const loadMissing = useStableCallback((id: string, signal: AbortSignal) => {
    // In a promise's function, so that a `loadItem` that throws at once counts as a failure too.
    new Promise<unknown>((resolve) => resolve(loadItem?.(id, { signal }))).then(
      (item) => signal.aborted || learn([[id, item ?? undefined]]),
      (error: unknown) => {
        if (signal.aborted) return;
        learn([[id, undefined]]);
        report(error);
      },
    );
  });

  const waitsForNames = Boolean(loadItem);
  const labelOf = useCallback(
    (id: string) => {
      const item = known.get(id);
      if (item !== undefined) return itemLabel(item, itemToStringLabel);
      if (!waitsForNames || known.has(id)) return id;
      // An input would hold the word as if somebody had typed it: there the placeholder says it.
      return multiple ? words.loading : "";
    },
    [known, itemToStringLabel, waitsForNames, multiple, words.loading],
  );

  // ---- The answers.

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
        learn(page.items.map((item) => [keyOf(item), item]));
        return page;
      } catch (error) {
        if (!request.signal.aborted) report(error);
        throw error;
      }
    },
    delay,
    minLength,
    cache,
    labels: { loading: words.loading, error: words.error },
  });

  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = openProp ?? ownOpen;
  useEffect(() => tell(isOpen), [tell, isOpen]);

  // What was chosen when the list opened stands first, also when it is on none of the pages that are
  // there. Otherwise it would jump to the top later on, with the page that brings it.
  const [seenOpen, setSeenOpen] = useState(isOpen);
  const [atOpening, setAtOpening] = useState(isOpen ? chosen : none);
  if (seenOpen !== isOpen) {
    setSeenOpen(isOpen);
    if (isOpen) setAtOpening(chosen);
  }

  const isSearch = query.trim() !== "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: keyOf may be written in the render, and gives the same for an item each time
  const answer = useMemo(() => {
    const first =
      multiple && !isSearch ? atOpening.filter((id) => known.get(id) !== undefined) : [];
    // A page may repeat what an earlier one had, when something was added in the meantime.
    return { rows: [...new Set([...first, ...items.map(keyOf)])], hasMore };
    // eslint-disable-next-line -- what it depends on is chosen on purpose
  }, [items, hasMore, multiple, isSearch, atOpening, known]);

  // The old options stay until the new ones are there, and so does what stands below them.
  const isOutdated = status === "waiting" || status === "loading";
  const [kept, setKept] = useState(answer);
  if (!isOutdated && kept !== answer) setKept(answer);
  const { rows, hasMore: goesOn } = isOutdated ? kept : answer;

  // ---- What the list says.

  const isTooShort = status === "idle" && query.trim().length < minLength;
  const isLoading = isOutdated || status === "loading-more" || (status === "idle" && !isTooShort);
  const isBare = rows.length === 0;
  const isWaiting = isBare && (isLoading || (status === "ready" && goesOn));
  const hasFailed = status === "error";
  const isAdding = status === "loading-more" && !isBare;
  let message = "";
  if (hasFailed) message = words.error;
  else if (isTooShort) message = words.tooShort(minLength);
  else if (isAdding) message = words.loadingMore;
  else if (goesOn && !isBare) message = words.showing(rows.length);
  else if (isBare && !isWaiting) message = words.empty;
  let said = message;
  if (isLoading) said = statusText;
  else if (status === "ready" && !isBare) said = words.results(rows.length, goesOn);

  // ---- Further pages.

  const [list, setList] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!isOpen || !hasMore) return;
    if (rows.length === 0) {
      loadMore();
      return;
    }
    const last = list?.lastElementChild;
    if (!last || typeof IntersectionObserver === "undefined") return;
    // A new one looks at once: a page that doesn't fill the list is followed by the next.
    const observer = new IntersectionObserver(
      (entries) => entries.some(({ isIntersecting }) => isIntersecting) && loadMore(),
      { root: list, rootMargin: NEAR.room },
    );
    observer.observe(last);
    return () => observer.disconnect();
  }, [isOpen, hasMore, rows, list, loadMore]);

  /** The place of the highlighted option. */
  const highlighted = useRef(-1);
  const retryButton = useRef<HTMLButtonElement>(null);

  const onInputKeyDown = (event: BaseKeyboardEvent) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing || hasModifier(event)) return;
    if (!isOpen) return;
    const isLeaving =
      event.key === "Tab" || (event.key === "ArrowDown" && highlighted.current === rows.length - 1);
    if (event.key === "Enter" && isOutdated) {
      // The options are still those of the text before.
      event.preventDefault();
      event.preventBaseUIHandler();
    } else if (isLeaving && retryButton.current) {
      event.preventDefault();
      event.preventBaseUIHandler();
      retryButton.current.focus();
    }
  };

  const change = (next: Chosen, details: BaseCombobox.Root.ChangeEventDetails) => {
    const found = keysOf(next).flatMap((id) => known.get(id) ?? []);
    onValueChange?.(next, Object.assign(details, { items: found }));
    if (!details.isCanceled) setValue(next);
  };

  const root = {
    items: rows,
    filter: null,
    itemToStringLabel: labelOf,
    // Two may have the same name, and the chips are told apart by this.
    itemToStringValue: String,
    open: isOpen,
    onOpenChange: (open: boolean, details: BaseCombobox.Root.ChangeEventDetails) => {
      onOpenChange?.(open, details);
      if (details.isCanceled) return;
      setOwnOpen(open);
      // What stands in the field then is the name of the chosen one, which nobody is looking for.
      if (open && details.reason !== "input-change") setQuery("", { reason: "none" });
    },
    onOpenChangeComplete: (open: boolean) => {
      if (!open) setQuery("", { reason: "none" });
    },
    onInputValueChange: (text: string, details: BaseCombobox.Root.ChangeEventDetails) => {
      const { reason } = details;
      if (reason === "input-change" || reason === "clear-press") setQuery(text, details);
    },
    onItemHighlighted: (_: unknown, { index, reason }: { index: number; reason: string }) => {
      highlighted.current = index;
      if (reason === "keyboard" && index >= rows.length - NEAR.rows) loadMore();
    },
    // The last one isn't the end while there are more.
    loopFocus: !goesOn,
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
    variant,
    placeholder: missing.length > 0 ? words.loading : placeholder,
    showClear,
    onKeyDown: onInputKeyDown,
  };
  const draw = (id: string, index: number) => {
    const item = known.get(id);
    return (
      <Row
        key={id}
        id={id}
        item={item}
        label={labelOf(id)}
        renderItem={renderItem}
        place={goesOn ? index + 1 : undefined}
        disabled={isItemDisabled(item)}
        multiple={multiple}
      />
    );
  };
  const listProps = { ref: setList, "aria-busy": isLoading || undefined, children: draw };
  const popup = { container, className: "relative" };
  const line = isOutdated && !isBare && <Line />;
  const rest = (
    <>
      {isWaiting && <Waiting multiple={multiple} />}
      {/* Never drawn. Without one, Base UI has the Escape that closes an empty list close the dialog around it too. */}
      <ComboboxEmpty className="hidden" />
      <div
        data-slot="async-combobox-footer"
        className={cn(
          "relative flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-sm",
          message &&
            (isBare
              ? "px-2 py-1.5"
              : "-mx-1 mt-1 -mb-1 border-border border-t px-3 py-1.5 text-xs"),
        )}
      >
        {/* Where both have no room beside each other, the button goes below the words. */}
        <div
          data-slot="async-combobox-state"
          className="flex min-w-0 flex-1 basis-28 items-center gap-2"
        >
          {hasFailed && (
            <CircleAlertIcon
              aria-hidden="true"
              data-slot="async-combobox-error-icon"
              className="size-4 shrink-0 text-destructive"
            />
          )}
          {isAdding && <Spinner decorative size="xs" />}
          <BaseCombobox.Status data-slot="async-combobox-status" className="min-w-0 flex-1">
            <span
              aria-hidden={said === message ? undefined : "true"}
              data-slot="async-combobox-message"
            >
              {message}
            </span>
            {said !== message && (
              <span data-slot="async-combobox-said" className="sr-only">
                {said}
              </span>
            )}
          </BaseCombobox.Status>
        </div>
        {hasFailed && (
          <RetryButton buttonRef={retryButton} input={input} onRetry={retry}>
            {words.retry}
          </RetryButton>
        )}
      </div>
    </>
  );

  return (
    <>
      {multiple ? (
        <MultiSelect<string>
          {...root}
          value={chosen}
          onValueChange={change}
          labels={labels}
          isItemDisabled={(id) => isItemDisabled(known.get(id))}
        >
          <MultiSelectField {...field} />
          <MultiSelectContent {...popup}>
            {line}
            <MultiSelectList {...listProps} />
            {rest}
          </MultiSelectContent>
        </MultiSelect>
      ) : (
        <Combobox<string> {...root} value={chosen[0] ?? null} onValueChange={change}>
          <ComboboxInput {...field} clearLabel={labels?.clear} triggerLabel={labels?.open} />
          <ComboboxContent {...popup}>
            {line}
            <ComboboxList {...listProps} />
            {rest}
          </ComboboxContent>
        </Combobox>
      )}
      {missing.map((id) => (
        <MissingItem key={id} id={id} load={loadMissing} />
      ))}
    </>
  );
});

/** Tab and the arrow keys lead from the field to it, and back again. */
function RetryButton({
  buttonRef,
  input,
  onRetry,
  children,
}: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  input: RefObject<HTMLInputElement | null>;
  onRetry: () => void;
  children: ReactNode;
}): ReactElement {
  return (
    <Button
      ref={buttonRef as RefObject<HTMLButtonElement>}
      data-slot="async-combobox-retry"
      variant="ghost"
      size="sm"
      className="-my-1 ms-auto"
      // With a mouse or a finger the focus stays where it is: on a phone, the keyboard would open else.
      onMouseDown={(event) => event.preventDefault()}
      onClick={({ currentTarget }) => {
        // The button goes, and would take the focus along.
        if (currentTarget.matches(":focus")) input.current?.focus();
        onRetry();
      }}
      onKeyDown={(event) => {
        const { key, shiftKey } = event;
        if (key !== "Tab" && key !== "Escape" && key !== "ArrowUp") return;
        // It stands at the end of the page, though people came to it from the field: from there the
        // browser goes on with Tab, and Escape closes the list.
        input.current?.focus();
        if (key === "ArrowUp" || shiftKey) event.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}

/**
 * Finds one option or several on a server while somebody types: a Combobox or a Multi Select with the
 * loading, the pages, the errors and all that is said of them. Its value is the text by which your
 * server knows the option. `className` styles the frame; `ref` and every other prop go to the input.
 */
// The cast gives it the kind of the items and of the value, which a component would lose.
export const AsyncCombobox = Root as unknown as <
  Item = unknown,
  Multiple extends boolean | undefined = false,
>(
  props: AsyncComboboxProps<Item, Multiple> & RefAttributes<HTMLInputElement>,
) => ReactElement;
