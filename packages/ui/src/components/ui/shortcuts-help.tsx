"use client";

import { cn } from "cn";
import {
  createContext,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { hotkeyAria, hotkeyParts, matchesHotkey } from "../../lib/hotkey.js";
import { type MatchRange, MatchText, matchScore } from "../../lib/match-score.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { listOf, stepsOf, wordsOf } from "../../lib/shortcut-words.js";
import {
  Dialog,
  DialogContent,
  type DialogContentProps,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type DialogTriggerProps,
} from "./dialog.js";
import { DialogBody } from "./dialog-layout.js";
import { SearchField } from "./search-field.js";
import { ShortcutKeys, type ShortcutKeysLabels } from "./shortcut-keys.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

export interface ShortcutsHelpItem {
  /** The shortcut, as ShortcutKeys takes it. */
  keys: string | readonly string[];
  /** What it does, in a few words. */
  label: string;
  /** More about it, in a smaller line below. */
  description?: string | undefined;
}

export interface ShortcutsHelpGroup {
  title: string;
  items: readonly ShortcutsHelpItem[];
}

/** The words that ShortcutsHelpContent writes itself. */
export interface ShortcutsHelpLabels extends ShortcutKeysLabels {
  /** The search field. Default `"Search shortcuts"`. */
  search: string;
  /** Said to screen readers after a search. Default `"3 shortcuts"`. */
  results: (count: number) => string;
  /** When a search finds nothing. Default `No shortcut matches “x”.` */
  empty: (query: string) => string;
}

export interface ShortcutsHelpOpenChangeDetails {
  /** What opened or closed it: `"hotkey"`, `"trigger-press"`, `"escape-key"`, `"outside-press"`, `"close-press"` and so on. */
  reason: string;
  event: Event;
  /** Leaves it as it is. */
  cancel: () => void;
  readonly isCanceled: boolean;
}

export interface ShortcutsHelpProps {
  /** Whether it is open, when you hold that yourself. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: ShortcutsHelpOpenChangeDetails) => void) | undefined;
  /**
   * The keys that open it from anywhere but a text field, and close it again. `null` for none.
   * Default `"?"`.
   */
  hotkey?: string | readonly string[] | null | undefined;
  children?: ReactNode | undefined;
}

interface Help {
  hotkey: string | readonly string[] | null;
  popup: RefObject<HTMLDivElement | null>;
  close: (event: globalThis.KeyboardEvent) => void;
}
const HelpContext = createContext<Help | null>(null);

function useHelp(): Help {
  const help = useContext(HelpContext);
  if (!help) throw new Error("The parts of a ShortcutsHelp go inside a <ShortcutsHelp>.");
  return help;
}

/** Holds the open state, and listens for the question mark. */
export function ShortcutsHelp({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  hotkey = "?",
  children,
}: ShortcutsHelpProps) {
  const popup = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    name: "open",
  });
  const change = (next: boolean, details: ShortcutsHelpOpenChangeDetails) => {
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOpen(next);
  };
  const press = useStableCallback((next: boolean, event: globalThis.KeyboardEvent) => {
    let canceled = false;
    change(next, {
      reason: "hotkey",
      event,
      cancel: () => {
        canceled = true;
      },
      get isCanceled() {
        return canceled;
      },
    });
  });
  useHotkey(open ? null : hotkey, (event) => press(true, event));
  // With the dialog as its target, or a modal dialog would keep it from being heard.
  useHotkey(open ? hotkey : null, (event) => press(false, event), { target: popup });

  const help = useMemo(
    () => ({
      hotkey,
      popup,
      close: (event: globalThis.KeyboardEvent) => press(false, event),
    }),
    [hotkey, press],
  );
  return (
    <HelpContext.Provider value={help}>
      <Dialog open={open} onOpenChange={change}>
        {children}
      </Dialog>
    </HelpContext.Provider>
  );
}

export interface ShortcutsHelpTriggerOwnProps {
  /** Shows it also where there is only a finger, and most likely no keyboard. Default `false`. */
  showOnTouch?: boolean | undefined;
}
export type ShortcutsHelpTriggerProps = ShortcutsHelpTriggerOwnProps & DialogTriggerProps;

/**
 * Opens the list, for those who don't know the question mark yet. It has no look of its own: render a
 * Button through `render`.
 */
export const ShortcutsHelpTrigger = forwardRef<HTMLButtonElement, ShortcutsHelpTriggerProps>(
  function ShortcutsHelpTrigger(
    { showOnTouch = false, className, children = "Keyboard shortcuts", ...props },
    ref,
  ) {
    const { hotkey } = useHelp();
    return (
      <DialogTrigger
        ref={ref}
        data-slot="shortcuts-help-trigger"
        aria-keyshortcuts={hotkey ? listOf(hotkey).map(hotkeyAria).join(" ") : undefined}
        className={mergeClassName(showOnTouch ? "" : "not-any-pointer-fine:hidden", className)}
        {...props}
      >
        {children}
      </DialogTrigger>
    );
  },
);

export interface ShortcutsHelpContentOwnProps {
  /** The shortcuts, in groups with a title. */
  groups: readonly ShortcutsHelpGroup[];
  /** The heading, and the name of the dialog. Default `"Keyboard shortcuts"`. */
  title?: string | undefined;
  /** Whether there is a search field. `"auto"` shows one from 12 shortcuts on. Default `"auto"`. */
  search?: "auto" | boolean | undefined;
  /** How many groups stand beside each other where there is room. Default `2`. */
  columns?: 1 | 2 | undefined;
  /** How close the rows stand. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** What stands below the list, such as a switch that turns single letters off. */
  footer?: ReactNode | undefined;
  /** The words it writes itself, for another language. The close button has `closeLabel`. */
  labels?: Partial<ShortcutsHelpLabels> | undefined;
}
export type ShortcutsHelpContentProps = ShortcutsHelpContentOwnProps &
  Omit<DialogContentProps, keyof ShortcutsHelpContentOwnProps | "scroll" | "position" | "children">;

/** So many shortcuts are more than one glance. */
const MANY = 12;

const compact = (text: string) => text.toLowerCase().replace(/[\s+,]/g, "");

/**
 * Whether what is typed are keys of this shortcut: "ctrl k", "⌘k", "shift", "k". A part of the first
 * key isn't enough, or "c" would find everything with Ctrl.
 */
function matchesKeys({ keys }: ShortcutsHelpItem, query: string): boolean {
  const typed = compact(query.replace(/ then /gi, " "));
  if (!typed) return query.trim() === "+" && listOf(keys).some((each) => /\+$|plus$/i.test(each));
  return listOf(keys).some((shortcut) =>
    [true, false].some((apple) =>
      [
        (step: string) => hotkeyParts(step, apple ? "apple" : "other"),
        (step: string) => wordsOf(step, apple),
      ].some((read) => {
        const parts = stepsOf(shortcut).flatMap(read).map(compact);
        return parts.some(
          (part, i) => typed.length >= part.length && parts.slice(i).join("").startsWith(typed),
        );
      }),
    ),
  );
}

interface Found {
  item: ShortcutsHelpItem;
  ranges?: readonly MatchRange[] | undefined;
}

/** In the order they came: people remember where in the list something stood. */
function find(groups: readonly ShortcutsHelpGroup[], query: string) {
  return groups
    .map(({ title, items }) => ({
      title,
      found: items.flatMap((item): Found[] => {
        if (!query) return [{ item }];
        const match = matchScore(item.label, query, item.description ? [item.description] : []);
        if (match) return [{ item, ranges: match.ranges }];
        return matchesKeys(item, query) ? [{ item }] : [];
      }),
    }))
    .filter(({ found }) => found.length > 0);
}

function warnOfNone() {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  console.warn("ShortcutsHelpContent: `groups` has no shortcuts, so the dialog is empty.");
}

const sizeClasses = {
  sm: { group: "mb-4", title: "pb-1", row: "py-1 text-[0.8125rem]/5" },
  md: { group: "mb-6", title: "pb-1", row: "py-2 text-sm" },
};

/** The dialog with the list. */
export const ShortcutsHelpContent = forwardRef<HTMLDivElement, ShortcutsHelpContentProps>(
  function ShortcutsHelpContent(
    {
      groups,
      title = "Keyboard shortcuts",
      search = "auto",
      columns = 2,
      size = "md",
      footer,
      labels,
      className,
      ...props
    },
    ref,
  ) {
    const { popup } = useHelp();
    const merged = useMergedRefs<HTMLDivElement>(ref, popup as RefObject<HTMLDivElement>);
    const count = groups.reduce((sum, { items }) => sum + items.length, 0);
    const searches = search === "auto" ? count >= MANY : search;
    useEffect(() => {
      if (count === 0) warnOfNone();
    }, [count]);
    return (
      <DialogContent
        ref={merged}
        scroll="body"
        // Its edge stays where it is while the list gets shorter.
        position={searches ? "top" : "center"}
        className={mergeClassName(columns === 2 ? "max-w-[44rem]" : "max-w-lg", className)}
        {...props}
        data-slot="shortcuts-help-content"
        data-size={size}
      >
        <List {...{ groups, title, columns, size, footer, labels }} searches={searches} />
      </DialogContent>
    );
  },
);

type ListProps = Pick<ShortcutsHelpContentOwnProps, "groups" | "title" | "footer" | "labels"> & {
  columns: 1 | 2;
  size: "sm" | "md";
  searches: boolean;
};

/** Of its own, so that a search begins anew with each opening. */
function List({ groups, title, columns, size, footer, labels, searches }: ListProps) {
  const { hotkey, close } = useHelp();
  const [query, setQuery] = useState("");
  const typed = searches ? query.trim() : "";
  const found = useMemo(() => find(groups, typed), [groups, typed]);
  const {
    search = "Search shortcuts",
    results = (count: number) => (count === 1 ? "1 shortcut" : `${count} shortcuts`),
    empty = (query: string) => `No shortcut matches “${query}”.`,
  } = labels ?? {};
  const none = found.length === 0;
  const classes = sizeClasses[size];

  // The same keys close it, also from the empty field, where the focus is at first.
  const handleKeyDown = (event: KeyboardEvent) => {
    if (query || !hotkey) return;
    if (!listOf(hotkey).some((keys) => !/ then /i.test(keys) && matchesHotkey(event, keys))) return;
    event.preventDefault();
    close(event.nativeEvent);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {searches && (
          <SearchField
            aria-label={search}
            placeholder={search}
            value={query}
            onValueChange={setQuery}
            onKeyDown={handleKeyDown}
            resultText={
              none
                ? empty(typed)
                : results(found.reduce((sum, group) => sum + group.found.length, 0))
            }
            // Below the close button there is room for it.
            className="-me-10 mt-2.5 w-auto"
          />
        )}
      </DialogHeader>
      <DialogBody>
        <div data-slot="shortcuts-help-list" className="@container">
          {none && typed ? (
            <p
              data-slot="shortcuts-help-empty"
              className="wrap-anywhere py-10 text-center text-muted-foreground text-sm"
            >
              {empty(typed)}
            </p>
          ) : (
            <div
              data-slot="shortcuts-help-groups"
              className={cn("-mb-2 pt-1", columns === 2 && "gap-x-10 @xl:columns-2")}
            >
              {found.map((group) => (
                <div
                  key={group.title}
                  data-slot="shortcuts-help-group"
                  className={cn("break-inside-avoid", classes.group)}
                >
                  <h3
                    data-slot="shortcuts-help-group-title"
                    className={cn(
                      "wrap-break-word font-medium text-muted-foreground text-xs",
                      classes.title,
                    )}
                  >
                    {group.title}
                  </h3>
                  <dl data-slot="shortcuts-help-items">
                    {group.found.map(({ item, ranges }) => (
                      <div
                        key={`${item.label} ${item.keys}`}
                        data-slot="shortcuts-help-item"
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-border not-first:border-t",
                          classes.row,
                        )}
                      >
                        <dt
                          data-slot="shortcuts-help-item-label"
                          className="wrap-anywhere min-w-0 max-w-full flex-1 basis-24 **:data-[slot=match-text-mark]:bg-transparent **:data-[slot=match-text-mark]:font-semibold"
                        >
                          <MatchText text={item.label} ranges={ranges} />
                          {item.description && (
                            <span
                              data-slot="shortcuts-help-item-description"
                              className="block text-muted-foreground text-xs/5"
                            >
                              {item.description}
                            </span>
                          )}
                        </dt>
                        <dd data-slot="shortcuts-help-item-keys" className="ms-auto text-end">
                          <ShortcutKeys keys={item.keys} labels={labels} className="justify-end" />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogBody>
      {footer && <DialogFooter divided>{footer}</DialogFooter>}
    </>
  );
}
