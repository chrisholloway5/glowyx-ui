"use client";

import { cn } from "cn";
import { SearchIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { hotkeyParts, isApple } from "../../lib/hotkey.js";
import { MatchText, matchScore, rankItems } from "../../lib/match-score.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Kbd } from "./kbd.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

type Size = "sm" | "md" | "lg";

/** Items that stand together under a heading. */
export interface CommandItemGroup<Item> {
  /** The heading, which also names the group for screen readers. */
  label?: string | undefined;
  items: readonly Item[];
}

/** The words that Command writes itself. */
export interface CommandLabels {
  /** How many are shown, and how many matched. Default "12 results", or "20 of 1,340 shown". */
  results: (shown: number, matched: number) => string;
  /** Default "Loading…". */
  loading: string;
}

export interface CommandOwnProps<Item> {
  /** What the search field and the list are called. Default "Commands". */
  label?: string | undefined;
  /** The items, or groups of them: `{ label, items }`. */
  items: readonly Item[] | readonly CommandItemGroup<Item>[];
  /** The name of an item, which is searched. Default: a text itself, or the item's `label`. */
  itemToStringLabel?: ((item: Item) => string) | undefined;
  /** Other words that find an item. They aren't shown. */
  itemToKeywords?: ((item: Item) => readonly string[] | undefined) | undefined;
  /** Whether an item can't be used now. It is dimmed, and the arrow keys pass it. */
  isItemDisabled?: ((item: Item) => boolean) | undefined;
  /** Called when an item is clicked, or chosen with Enter. */
  onItemClick?: ((item: Item, event: MouseEvent<HTMLElement>) => void) | undefined;
  /** What is typed in the field. */
  query?: string | undefined;
  /** Default `""`. */
  defaultQuery?: string | undefined;
  onQueryChange?: ((query: string) => void) | undefined;
  /**
   * Which items show: `"rank"` finds them by their names and keywords and puts the best first, a
   * function answers for each item, and `null` shows all, for a server that searches. Default `"rank"`.
   */
  filter?: "rank" | null | ((item: Item, query: string) => boolean) | undefined;
  /** The most items to draw. Set it for lists of more than 200. */
  limit?: number | undefined;
  /** Whether results are on their way. What was found before stays until they are here. */
  loading?: boolean | undefined;
  /** What went wrong. It stands above the list, and is read out. */
  error?: ReactNode | undefined;
  /** Whether the first item is highlighted by itself, so that Enter takes it. Default `"first"`. */
  highlight?: "first" | "none" | undefined;
  /** The height of the field and the rows. Default `"md"`. */
  size?: Size | undefined;
  /** `"outline"` gives it a surface of its own. `"plain"` is for a popover or a dialog. */
  variant?: "plain" | "outline" | undefined;
  /** The words it writes itself, for another language. */
  labels?: Partial<CommandLabels> | undefined;
}
export type CommandProps<Item = unknown> = CommandOwnProps<Item> & Omit<PartProps<"div">, "render">;

const defaultLabels: CommandLabels = {
  results(shown, matched) {
    // The words are English, so the numbers are too. It is the same on every server and browser.
    const number = (value: number) => value.toLocaleString("en-US");
    if (matched === 0) return "No results";
    if (shown < matched) return `${number(shown)} of ${number(matched)} shown`;
    return matched === 1 ? "1 result" : `${number(matched)} results`;
  },
  loading: "Loading…",
};

const isGroup = (entry: unknown): entry is CommandItemGroup<unknown> =>
  Array.isArray((entry as { items?: unknown } | null | undefined)?.items);

function labelOf(item: unknown): string {
  if (typeof item !== "object" || item === null) return String(item);
  const { label, value } = item as { label?: unknown; value?: unknown };
  return String(label ?? value);
}

/** What tells an item from its neighbours, also when a server sends it a second time. */
function idOf(item: unknown, label: string): string {
  if (typeof item !== "object" || item === null) return label;
  const { id, value } = item as { id?: unknown; value?: unknown };
  const own = id ?? value;
  return typeof own === "string" || typeof own === "number" ? String(own) : label;
}

interface Row {
  key: string;
  /** Its id in the page. No spaces: `aria-describedby` would take them for the end of it. */
  id: string;
  item: unknown;
  label: string;
  disabled: boolean;
}

interface Section {
  key: string;
  group: CommandItemGroup<unknown>;
  rows: Row[];
}

/** Which row people have gone to. It holds until the query changes, also when that comes back. */
interface Choice {
  key: string;
  search: object;
}

/** Outside React's state, so that moving the pointer draws two rows again and not all of them. */
function makeChoiceStore() {
  let choice: Choice | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => choice,
    set(next: Choice) {
      if (choice?.key === next.key && choice.search === next.search) return;
      choice = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

interface CommandState {
  label: string;
  labels: CommandLabels;
  size: Size;
  listId: string;
  query: string;
  setQuery: (query: string) => void;
  /** Another object with every change of the query. */
  search: object;
  sections: Section[];
  /** The rows that can be chosen, by key and in the order they are drawn. */
  usable: ReadonlyMap<string, Row>;
  shown: number;
  matched: number;
  /** Loading, long enough to say so. */
  busy: boolean;
  finished: boolean;
  error: ReactNode;
  /** The row that is highlighted, for a choice. */
  activeKey: (choice: Choice | null) => string | undefined;
  /** Whether Enter may take the highlighted row. */
  ready: () => boolean;
  choice: ReturnType<typeof makeChoiceStore>;
  click: (item: unknown, event: MouseEvent<HTMLElement>) => void;
}
const CommandContext = createContext<CommandState | null>(null);
const SectionContext = createContext<Section | null>(null);
const RowContext = createContext<Row | null>(null);

function useCommand(): CommandState {
  const command = useContext(CommandContext);
  if (!command) throw new Error("The parts of a Command go inside a <Command>.");
  return command;
}

/** The highlighted row. */
function useActiveRow({ choice, activeKey, usable }: CommandState): Row | undefined {
  const get = () => activeKey(choice.get());
  const key = useSyncExternalStore(choice.subscribe, get, get);
  return key === undefined ? undefined : usable.get(key);
}

/** How long typing has to rest before the count is read out, and how long its text then stays. */
const SPEAK_AFTER = 500;
const CLEAR_AFTER = 5000;

/** Says what `text` returns once `about` has changed and come to rest. Nothing when the page starts. */
function Announcer({ about, text }: { about: string; text: () => string }) {
  const [message, setMessage] = useState("");
  const said = useRef(about);
  const latest = useRef(text);
  useEffect(() => {
    latest.current = text;
  });
  useEffect(() => {
    if (said.current === about) return;
    said.current = about;
    // Emptied in between, or a screen reader wouldn't say the same count twice.
    setMessage("");
    let timer = setTimeout(() => {
      setMessage(latest.current());
      timer = setTimeout(() => setMessage(""), CLEAR_AFTER);
    }, SPEAK_AFTER);
    return () => clearTimeout(timer);
  }, [about]);
  return (
    <span data-slot="command-announcement" role="status" className="sr-only">
      {message}
    </span>
  );
}

const count = (groups: readonly CommandItemGroup<unknown>[]) =>
  groups.reduce((sum, { items }) => sum + items.length, 0);

/** The groups with their first items, `limit` in all. */
function firstOf(groups: readonly CommandItemGroup<unknown>[], limit: number) {
  let room = limit;
  return groups.map((group) => {
    const items = group.items.slice(0, Math.max(0, room));
    room -= items.length;
    return { ...group, items };
  });
}

/** Says that a list needs a limit. */
function warnOfMany() {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.warn(
    "Command: it draws more than 200 items, which makes typing slow. Set `limit` on it, such as limit={50}: the best matches stay.",
  );
}

function CommandRoot(
  {
    label = "Commands",
    items,
    itemToStringLabel = labelOf,
    itemToKeywords,
    isItemDisabled,
    onItemClick,
    query: queryProp,
    defaultQuery = "",
    onQueryChange,
    filter = "rank",
    limit,
    loading = false,
    error,
    highlight = "first",
    size = "md",
    variant = "plain",
    labels,
    children,
    ...props
  }: CommandProps,
  ref: ForwardedRef<HTMLElement>,
) {
  const id = useId();
  const root = useRef<HTMLElement | null>(null);
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const [choice] = useState(makeChoiceStore);
  const query = queryProp ?? ownQuery;
  const search = useMemo(() => ({ query }), [query]);
  const busy = useSteadyPending(loading, { delay: 150, minimum: 300 });
  const failed = error !== undefined && error !== null && error !== false;

  const given = useMemo(
    () =>
      (isGroup(items[0]) ? items : [{ items }]) as unknown as readonly CommandItemGroup<unknown>[],
    [items],
  );
  // Many apps empty the list while they ask for the next one.
  const last = useRef(given);
  const waiting = loading && count(given) === 0;
  useEffect(() => {
    if (!waiting) last.current = given;
  });
  // eslint-disable-next-line -- it wants what an earlier render or an event left there
  const groups = waiting ? last.current : given;

  const found = useMemo(() => {
    const typed = query.trim();
    const naming = {
      itemToStringLabel,
      itemToKeywords: (item: unknown) => itemToKeywords?.(item) ?? [],
    };
    let matching = groups;
    if (typed && filter === "rank") {
      matching = rankItems(groups, typed, naming);
    } else if (typed && filter) {
      const fits = filter as (item: unknown, query: string) => boolean;
      matching = groups.map((group) => ({
        ...group,
        items: group.items.filter((item) => fits(item, typed)),
      }));
    }
    const matched = count(matching);
    if (limit !== undefined && matched > limit) {
      matching =
        typed && filter === "rank"
          ? // Over all groups: the best match of a later one is worth more than the tenth of the first.
            rankItems(matching, typed, { ...naming, limit })
          : firstOf(matching, limit);
    }

    const usable = new Map<string, Row>();
    const seen = new Set<string>();
    const unique = (wanted: string) => {
      let key = wanted;
      for (let n = 2; seen.has(key); n += 1) key = `${wanted}#${n}`;
      seen.add(key);
      return key;
    };
    const sections = matching
      .filter((group) => group.items.length > 0)
      .map((group): Section => {
        const key = unique(`${group.label ?? ""}/`);
        const rows = group.items.map((item) => {
          const label = itemToStringLabel(item);
          const row: Row = {
            key: unique(key + idOf(item, label)),
            id: "",
            item,
            label,
            disabled: isItemDisabled?.(item) ?? false,
          };
          row.id = `${id}-${row.key.replace(/[\s%]/g, (sign) => `%${sign.charCodeAt(0)}`)}`;
          if (!row.disabled) usable.set(row.key, row);
          return row;
        });
        return { key, group, rows };
      });
    return { sections, usable, matched };
  }, [groups, query, filter, limit, itemToStringLabel, itemToKeywords, isItemDisabled, id]);

  const shown = count(found.sections.map(({ rows }) => ({ items: rows })));
  const many = limit === undefined && shown > 200;
  useEffect(() => {
    if (many) warnOfMany();
  }, [many]);

  const goneTo = (made: Choice | null) =>
    made?.search === search && found.usable.has(made.key) ? made.key : undefined;
  const words = { ...defaultLabels, ...labels };
  const command: CommandState = {
    label,
    labels: words,
    size,
    listId: `${id}-list`,
    query,
    setQuery(next) {
      if (next === query) return;
      if (queryProp === undefined) setOwnQuery(next);
      onQueryChange?.(next);
    },
    search,
    ...found,
    shown,
    busy,
    finished: !loading && !busy && !failed,
    error: failed ? error : undefined,
    activeKey: (made) =>
      goneTo(made) ?? (highlight === "first" ? found.usable.keys().next().value : undefined),
    // Until a server has answered, and when it fails, the first row belongs to the query before.
    ready: () => filter !== null || (!loading && !failed) || goneTo(choice.get()) !== undefined,
    choice,
    click: (item, event) => onItemClick?.(item, event),
  };

  const drawn = (slot: string) =>
    root.current?.querySelector(`[data-slot=${slot}]`)?.textContent?.trim();
  return (
    <CommandContext.Provider value={command}>
      {usePart(
        "div",
        "command",
        cn(
          // The live region is hidden text, which must stay inside.
          "relative flex min-h-0 w-full min-w-0 flex-col text-foreground",
          variant === "outline" &&
            "overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-xs",
        ),
        {
          ...props,
          children: (
            <>
              {children}
              <Announcer
                about={[query, shown, found.matched, loading, failed].join("\n")}
                text={() => {
                  if (failed) return drawn("command-error") || "";
                  if (loading) return words.loading;
                  const none = shown === 0 ? drawn("command-empty") : undefined;
                  return none || words.results(shown, found.matched);
                }}
              />
            </>
          ),
        },
        useBoth(root, ref),
        { "data-variant": variant, "data-size": size },
      )}
    </CommandContext.Provider>
  );
}

/** One ref that fills two. */
function useBoth<E>(own: { current: E | null }, given: ForwardedRef<E>) {
  // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
  return useMemo(
    () => (element: E | null) => {
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      own.current = element;
      if (typeof given === "function") given(element);
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      else if (given) given.current = element;
    },
    [own, given],
  );
}

/** Groups come first: a list of them would fit the other one too, with the groups for items. */
interface CommandComponent {
  <Item>(
    props: Omit<CommandProps<Item>, "items"> & {
      items: readonly CommandItemGroup<Item>[];
    } & RefAttributes<HTMLDivElement>,
  ): ReactElement;
  <Item>(
    props: Omit<CommandProps<Item>, "items"> & {
      items: readonly Item[];
    } & RefAttributes<HTMLDivElement>,
  ): ReactElement;
}

/**
 * A search field over a list of commands or pages. The focus stays in the field: the arrow keys move
 * the highlight, and Enter clicks what is highlighted. The items are data, and CommandList draws them.
 */
export const Command = forwardRef(CommandRoot) as unknown as CommandComponent;

const inputSizes: Record<Size, string> = {
  sm: "h-10 gap-2 px-3 [&>svg]:size-4",
  md: "h-12 gap-2.5 px-3.5 [&>svg]:size-4",
  lg: "h-14 gap-3 px-4 [&>svg]:size-5",
};
// iOS zooms into a field whose text is under 16px.
const inputText: Record<Size, string> = {
  sm: "text-base sm:text-sm pointer-coarse:text-base",
  md: "text-base sm:text-sm pointer-coarse:text-base",
  lg: "text-base",
};

const loadingFrames =
  "@keyframes glowyx-command-loading{from{transform:translateX(calc(-100% * var(--glowyx-command-dir, 1)))}to{transform:translateX(calc(300% * var(--glowyx-command-dir, 1)))}}";

export interface CommandInputOwnProps {
  /** The picture before the text. `null` for none. Default a magnifying glass. */
  icon?: ReactNode | undefined;
}
export type CommandInputProps = CommandInputOwnProps &
  Omit<ComponentPropsWithoutRef<"input">, "value" | "defaultValue" | "size" | "type">;

/** The search field. `className` styles the row it stands in, every other prop goes to the input. */
export const CommandInput = forwardRef<HTMLInputElement, CommandInputProps>(function CommandInput(
  { icon = <SearchIcon />, className, onChange, onKeyDown, ...props },
  ref,
) {
  const command = useCommand();
  const { query, setQuery, search, usable, choice, size } = command;
  const active = useActiveRow(command);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    // The Enter that ends a Japanese or Chinese word is no choice. Safari tells only by 229.
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.altKey) return;
    const input = event.currentTarget;
    const page = input.getRootNode() as Document | ShadowRoot;
    const modified = event.ctrlKey || event.metaKey || event.shiftKey;

    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !modified) {
      const rows = [...usable.values()];
      if (rows.length === 0) return;
      event.preventDefault();
      const at = active ? rows.indexOf(active) : -1;
      const down = event.key === "ArrowDown";
      const next = rows.at(down ? (at + 1) % rows.length : at < 0 ? -1 : at - 1) as Row;
      choice.set({ key: next.key, search });
      if (next === rows[0]) {
        // Up to the heading, and not only to the row under it.
        const list = page.getElementById(command.listId);
        if (list) list.scrollTop = 0;
      }
      page.getElementById(next.id)?.scrollIntoView?.({ block: "nearest" });
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      // Held down it chooses once, and not at all when it began on the button that opened a popover.
      if (event.repeat || !command.ready()) return;
      // With the keys that are held, so that a link opens in a new tab as it does for the mouse.
      page.getElementById(active.id)?.dispatchEvent(
        new window.MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          composed: true,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          shiftKey: event.shiftKey,
        }),
      );
    } else if (event.key === "Escape" && query && !modified) {
      // In a popover or a dialog it closes that, as people expect.
      if (input.closest("[role=dialog],[role=alertdialog]")) return;
      event.preventDefault();
      event.stopPropagation();
      setQuery("");
    }
  };

  return (
    <div
      data-slot="command-input-frame"
      className={cn(
        "relative flex shrink-0 items-center border-border border-b text-foreground [&>svg]:shrink-0 [&>svg]:text-muted-foreground",
        // It has no box, so the line under it shows the focus.
        "has-[input:focus-visible]:border-ring has-[input:focus-visible]:shadow-[inset_0_-1px_0_var(--ring)] forced-colors:has-[input:focus-visible]:border-b-2 forced-colors:has-[input:focus-visible]:border-[Highlight]",
        inputSizes[size],
        className,
      )}
    >
      {icon}
      <input
        ref={ref}
        data-slot="command-input"
        type="text"
        role="combobox"
        aria-label={props["aria-labelledby"] ? undefined : command.label}
        aria-expanded="true"
        aria-controls={command.listId}
        aria-autocomplete="list"
        aria-activedescendant={active?.id}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="go"
        {...props}
        value={query}
        onChange={(event) => {
          onChange?.(event);
          setQuery(event.target.value);
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          "h-full min-w-0 flex-1 text-ellipsis bg-transparent outline-none placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
          inputText[size],
        )}
      />
      {command.busy ? (
        <span
          data-slot="command-loading"
          aria-hidden="true"
          // Its paler track covers the line of the focus, which has the same colour.
          className="absolute inset-x-0 -bottom-px h-0.5 overflow-hidden bg-[color-mix(in_oklch,var(--primary)_30%,var(--background))]"
        >
          <span
            data-slot="command-loading-line"
            className="block h-full w-1/3 animate-[glowyx-command-loading_1.2s_ease-in-out_infinite] bg-primary motion-reduce:w-full motion-reduce:animate-none rtl:[--glowyx-command-dir:-1] forced-colors:bg-[Highlight]"
          />
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-command", precedence: "default" }}>{loadingFrames}</style>
        </span>
      ) : null}
    </div>
  );
});

export interface CommandListOwnProps<Item> {
  /** Draws one item, as a CommandItem. It needs no `key`. Default a CommandItem with its name. */
  children?: ((item: Item) => ReactNode) | undefined;
  /**
   * Draws a group your own way: put `rows` in a CommandGroup, after a CommandGroupLabel. Default the
   * heading with its rows below.
   */
  renderGroup?: ((group: CommandItemGroup<Item>, rows: ReactNode) => ReactNode) | undefined;
}
// biome-ignore lint/suspicious/noExplicitAny: the items are Command's, whose type no context carries here.
export type CommandListProps<Item = any> = CommandListOwnProps<Item> & // eslint-disable-line -- as said above
  Omit<PartProps<"div">, "children" | "id">;

/** The items that match. It scrolls when it is higher than 21.5rem, or what `max-h-*` you give it. */
export const CommandList = forwardRef<HTMLElement, CommandListProps>(function CommandList(
  { children, renderGroup, ...props },
  ref,
) {
  const { sections, label, listId, labels, query, busy, finished, error, shown } = useCommand();
  const list = useRef<HTMLElement | null>(null);

  // Another query is another list, and the best match is at its top.
  const before = useRef(query);
  useBrowserLayoutEffect(() => {
    if (before.current === query) return;
    before.current = query;
    if (list.current) list.current.scrollTop = 0;
  }, [query]);

  const draw = (section: Section) => {
    const rows = section.rows.map((row) => (
      <RowContext.Provider key={row.key} value={row}>
        {children ? (
          children(row.item)
        ) : (
          <CommandItem>
            <CommandItemText />
          </CommandItem>
        )}
      </RowContext.Provider>
    ));
    const plain = section.group.label === undefined;
    return (
      <SectionContext.Provider key={section.key} value={section}>
        {renderGroup ? (
          renderGroup(section.group, rows)
        ) : plain ? (
          rows
        ) : (
          <CommandGroup>
            <CommandGroupLabel />
            {rows}
          </CommandGroup>
        )}
      </SectionContext.Provider>
    );
  };

  return (
    <>
      {error === undefined ? null : (
        <div
          data-slot="command-error"
          className="wrap-break-word border-border border-b px-3.5 py-3 text-destructive text-sm"
        >
          {error}
        </div>
      )}
      {shown === 0 && !finished && error === undefined ? (
        <div
          data-slot="command-waiting"
          className="px-3.5 py-8 text-center text-muted-foreground text-sm"
        >
          {labels.loading}
        </div>
      ) : null}
      {usePart(
        "div",
        "command-list",
        cn(
          // Ends in the middle of a row, which shows that there are more.
          "max-h-86 min-h-0 flex-auto scroll-py-1 overflow-y-auto overscroll-contain p-1 empty:p-0",
          // Not faded: the smaller words of a row would be too faint to read.
          "data-loading:text-muted-foreground",
        ),
        { ...props, children: sections.map(draw) },
        useBoth(list, ref),
        {
          id: listId,
          role: "listbox",
          "aria-label": label,
          "data-loading": busy ? "" : undefined,
        },
      )}
    </>
  );
}) as <Item>(props: CommandListProps<Item> & RefAttributes<HTMLElement>) => ReactElement;

export type CommandGroupProps = PartProps<"div">;

/** A group in the list, named by its label. Only for `renderGroup`: the list draws its groups itself. */
export const CommandGroup = forwardRef<HTMLElement, CommandGroupProps>(
  function CommandGroup(props, ref) {
    const section = useContext(SectionContext);
    return usePart(
      "div",
      "command-group",
      "[[data-slot=command-group]+&]:mt-1 [[data-slot=command-group]+&]:border-border [[data-slot=command-group]+&]:border-t [[data-slot=command-group]+&]:pt-1",
      props,
      ref,
      { role: "group", "aria-label": section?.group.label },
    );
  },
);

export type CommandGroupLabelProps = PartProps<"div">;

/** The heading of a group. Without children it is the group's `label`. */
export const CommandGroupLabel = forwardRef<HTMLElement, CommandGroupLabelProps>(
  function CommandGroupLabel({ children, ...props }, ref) {
    const section = useContext(SectionContext);
    return usePart(
      "div",
      "command-group-label",
      cn(popupClasses.groupLabel, "wrap-break-word px-2.5"),
      { ...props, children: children ?? section?.group.label },
      ref,
      // The group has the same name already.
      { "aria-hidden": true },
    );
  },
);

const itemSizes: Record<Size, string> = {
  sm: "min-h-9 text-[0.8125rem]/5",
  md: "min-h-10 text-sm",
  lg: "min-h-11 gap-3 text-base",
};

/** Tells the item that there is a shortcut, which then describes it. */
const ShortcutContext = createContext<{ id: string; tell: (there: boolean) => void } | null>(null);

/** Where the pointer was last, over any Command: a list that scrolls under it moves nothing. */
let lastPoint = "";

/** Without an `id`: it has one, by which the field names the highlighted item. */
export type CommandItemProps = Omit<PartProps<"div">, "id">;

/**
 * One item. Give it an `onClick`, or `onItemClick` to Command. For a page, draw it as a link:
 * `render={<a href="…" />}`.
 */
export const CommandItem = forwardRef<HTMLElement, CommandItemProps>(
  function CommandItem(props, ref) {
    const command = useCommand();
    const row = useContext(RowContext);
    if (!row) throw new Error("A CommandItem goes in the function that CommandList takes.");
    const { choice, activeKey, size, search } = command;
    const isActive = () => activeKey(choice.get()) === row.key;
    const active = useSyncExternalStore(choice.subscribe, isActive, isActive);
    const [hasShortcut, setHasShortcut] = useState(false);
    const shortcut = useMemo(() => ({ id: `${row.id}-keys`, tell: setHasShortcut }), [row.id]);
    const { disabled } = row;

    return (
      <ShortcutContext.Provider value={shortcut}>
        {usePart(
          "div",
          "command-item",
          cn(
            popupClasses.item,
            "px-2.5 pointer-coarse:min-h-11",
            // Keys that don't fit beside the name go below it, at the end.
            "has-[>[data-slot=command-shortcut]]:flex-wrap has-[>[data-slot=command-shortcut]]:gap-y-1",
            itemSizes[size],
          ),
          disabled ? { ...props, onClick: (event) => event.preventDefault() } : props,
          ref,
          {
            id: row.id,
            role: "option",
            // Safari's VoiceOver says which row is meant only when it is the selected one.
            "aria-selected": active,
            "aria-disabled": disabled || undefined,
            "aria-describedby": hasShortcut ? shortcut.id : undefined,
            "data-highlighted": active ? "" : undefined,
            "data-disabled": disabled ? "" : undefined,
            // For a link. The focus stays in the field.
            tabIndex: -1,
            onMouseDown: (event: MouseEvent) => event.preventDefault(),
            onPointerMove: (event: PointerEvent) => {
              const point = `${event.screenX} ${event.screenY}`;
              if (disabled || event.pointerType === "touch" || point === lastPoint) return;
              lastPoint = point;
              choice.set({ key: row.key, search });
            },
            onClick: disabled
              ? undefined
              : (event: MouseEvent<HTMLElement>) => command.click(row.item, event),
          },
        )}
      </ShortcutContext.Provider>
    );
  },
);

export interface CommandItemTextOwnProps {
  /** The text. Default the item's name. */
  children?: string | undefined;
}
export type CommandItemTextProps = CommandItemTextOwnProps & Omit<PartProps<"span">, "children">;

/** The name of the item, with the letters that match in heavier type. */
export const CommandItemText = forwardRef<HTMLElement, CommandItemTextProps>(
  function CommandItemText({ children, ...props }, ref) {
    const { query } = useCommand();
    const row = useContext(RowContext);
    const text = children ?? row?.label ?? "";
    const ranges = useMemo(
      () => (query.trim() ? matchScore(text, query)?.ranges : undefined),
      [text, query],
    );
    return usePart(
      "span",
      "command-item-text",
      "min-w-0 wrap-break-word has-[+[data-slot=command-shortcut]]:max-w-[calc(100%-1.75rem)] **:data-[slot=match-text-mark]:bg-transparent **:data-[slot=match-text-mark]:font-semibold",
      {
        ...props,
        children: (
          <>
            <MatchText text={text} ranges={ranges} />
            {/* Seen by nobody: it keeps the name apart from what follows when a screen reader says both. */}{" "}
          </>
        ),
      },
      ref,
    );
  },
);

const never = () => () => {};
const notApple = () => false;

export interface CommandShortcutOwnProps {
  /** The shortcut, such as `"mod+k"`: ⌘K on Apple's systems, Ctrl K elsewhere. Or write children. */
  hotkey?: string | undefined;
}
export type CommandShortcutProps = CommandShortcutOwnProps & PartProps<"span">;

/** The keys that do the same from anywhere, at the end of an item. It shows them and binds nothing. */
export const CommandShortcut = forwardRef<HTMLElement, CommandShortcutProps>(
  function CommandShortcut({ hotkey, children, ...props }, ref) {
    const item = useContext(ShortcutContext);
    const apple = useSyncExternalStore(never, isApple, notApple);
    useBrowserLayoutEffect(() => {
      item?.tell(true);
      return () => item?.tell(false);
    }, [item]);
    const keys = hotkey
      ? hotkeyParts(hotkey, apple ? "apple" : "other").map((key) => (
          <Fragment key={key}>
            <Kbd>{key}</Kbd>{" "}
          </Fragment>
        ))
      : Children.map(children, (child) =>
          typeof child === "string" || typeof child === "number" ? <Kbd>{child}</Kbd> : child,
        );
    return usePart(
      "span",
      "command-shortcut",
      "ms-auto flex shrink-0 items-center gap-1 ps-3",
      { ...props, children: keys },
      ref,
      // Not in the item's name, but its description.
      { id: item?.id, "aria-hidden": true },
    );
  },
);

export interface CommandEmptyOwnProps {
  /** What to say, or a function of the query. Default "No results". */
  children?: (ReactNode | ((query: string) => ReactNode)) | undefined;
}
export type CommandEmptyProps = CommandEmptyOwnProps & Omit<PartProps<"div">, "children">;

/** What shows when a search has ended and found nothing. Put it after the list. */
export const CommandEmpty = forwardRef<HTMLElement, CommandEmptyProps>(function CommandEmpty(
  { children, ...props },
  ref,
) {
  const { shown, finished, query, labels } = useCommand();
  const said = typeof children === "function" ? children(query.trim()) : children;
  const part = usePart(
    "div",
    "command-empty",
    "wrap-anywhere px-3.5 py-8 text-center text-muted-foreground text-sm",
    { ...props, children: said ?? labels.results(0, 0) },
    ref,
  );
  return shown === 0 && finished ? part : null;
});

export type CommandStatusProps = Omit<PartProps<"span">, "children">;

/** How many results there are, or that they are loading. Screen readers hear it without this part too. */
export const CommandStatus = forwardRef<HTMLElement, CommandStatusProps>(
  function CommandStatus(props, ref) {
    const { shown, matched, busy, error, labels } = useCommand();
    const part = usePart(
      "span",
      "command-status",
      "text-muted-foreground text-xs tabular-nums",
      {
        suppressHydrationWarning: true,
        ...props,
        children: busy ? labels.loading : labels.results(shown, matched),
      },
      ref,
    );
    // After an error nobody knows whether there are results.
    return !busy && shown === 0 && error !== undefined ? null : part;
  },
);

export type CommandFooterProps = PartProps<"div">;

/** A line under the list, for the count and for hints on keys. */
export const CommandFooter = forwardRef<HTMLElement, CommandFooterProps>(
  function CommandFooter(props, ref) {
    return usePart(
      "div",
      "command-footer",
      "flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1.5 empty:hidden border-border border-t px-3.5 py-2 text-muted-foreground text-xs",
      props,
      ref,
    );
  },
);
