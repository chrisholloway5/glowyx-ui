"use client";

import { cn } from "cn";
import { ChevronDownIcon, PlusIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FormEvent,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOptimisticValue } from "../../hooks/use-optimistic-value.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { IconButton } from "./icon-button.js";
import { InlineMessage } from "./inline-message.js";
import { Input } from "./input.js";
import { LikeButton, type LikeButtonProps } from "./like-button.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";

export interface WishlistButtonLabels {
  /** The word on the button with `shape="label"`. Default "Save". */
  save: string;
  /** The same once it is saved. Default "Saved". */
  saved: string;
  /** The button's name. It begins with the word that is seen. Default "Save Linen shirt". */
  saveName: (item: string) => string;
  /** The name while the button shows the word `saved`. Default "Saved Linen shirt". */
  savedName: (item: string) => string;
  /** Shown when saving has failed. A function gets what was thrown. Default "Not saved. Try again." */
  saveError: string | ((error: unknown) => string);
  /** Shown when taking it off has failed. Default "Still saved. Try again." */
  removeError: string | ((error: unknown) => string);
}

interface Look {
  /** What is saved: "Linen shirt". It is part of the button's name, which is the same for no two. */
  itemName: string;
  /**
   * `"outline"` has a border and a background, `"overlay"` a solid round one with a shadow, for a
   * button on a picture. Default `"ghost"`.
   */
  variant?: "ghost" | "outline" | "overlay" | undefined;
  /** A heart alone, or with the word beside it. Default `"icon"`. */
  shape?: "icon" | "label" | undefined;
  /** The height: 32, 40 or 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

export interface WishlistButtonOwnProps extends Look {
  /** Whether it is saved, when you hold that. */
  saved?: boolean | undefined;
  /** Whether it is saved at the start. Default `false`. */
  defaultSaved?: boolean | undefined;
  /**
   * Saves it, or takes it off. Return a promise: the heart changes at once, and goes back with a
   * message when the promise is rejected. While one is on its way only the last press is kept.
   */
  onSavedChange?: ((saved: boolean) => unknown) | undefined;
  /** The words, for another language. */
  labels?: Partial<WishlistButtonLabels> | undefined;
}

export type WishlistButtonProps = Omit<
  LikeButtonProps,
  | keyof WishlistButtonOwnProps
  | "icon"
  | "label"
  | "pressed"
  | "defaultPressed"
  | "onPressedChange"
  | "render"
> &
  WishlistButtonOwnProps;

const english: WishlistButtonLabels = {
  save: "Save",
  saved: "Saved",
  saveName: (item) => `Save ${item}`,
  savedName: (item) => `Saved ${item}`,
  saveError: "Not saved. Try again.",
  removeError: "Still saved. Try again.",
};

// Solid, so that the heart has its contrast on any picture.
const overlayClasses = "border-border bg-card shadow-md";

const labelClasses = {
  sm: "ps-2.5 pe-3",
  md: "ps-3 pe-4",
  lg: "ps-3.5 pe-5",
};

const isPromise = (answer: unknown): answer is PromiseLike<unknown> =>
  typeof (answer as PromiseLike<unknown> | null)?.then === "function";

type HeartProps = Omit<WishlistButtonProps, "saved" | "defaultSaved" | "onSavedChange" | "labels"> &
  Pick<LikeButtonProps, "pressed" | "onPressedChange"> & {
    words: Omit<WishlistButtonLabels, "saveError" | "removeError">;
  };

/** Like Button with the words and the looks of a wishlist. It holds nothing. */
const Heart = forwardRef<HTMLButtonElement, HeartProps>(function Heart(
  { itemName, variant = "ghost", shape = "icon", size = "md", words, className, ...props },
  ref,
) {
  const wide = shape === "label";
  const word = props.pressed ? words.saved : words.save;
  return (
    <LikeButton
      ref={ref}
      data-slot="wishlist-button"
      data-shape={shape}
      {...props}
      size={size}
      variant={variant === "ghost" ? "ghost" : "outline"}
      data-variant={variant}
      // A heart keeps its name, and aria-pressed tells the state. With a word on it the name has to
      // begin with that word, or nobody could press it by saying what they see.
      label={(wide && props.pressed ? words.savedName : words.saveName)(itemName)}
      className={mergeClassName(
        cn(
          variant === "overlay" && overlayClasses,
          wide && ["text-foreground [&>[data-slot=like-button-count]]:order-1", labelClasses[size]],
        ),
        className,
      )}
      render={
        wide
          ? ({ children, ...button }) => (
              <button type="button" {...button}>
                {children}
                {/* Both words in one place, so that the button is as wide as the longer one. */}
                <span
                  data-slot="wishlist-button-words"
                  aria-hidden="true"
                  className="grid text-start"
                >
                  {[...new Set([words.save, words.saved])].map((each) => (
                    <span
                      key={each}
                      data-slot="wishlist-button-word"
                      className={cn("[grid-area:1/1]", each !== word && "invisible")}
                    >
                      {each}
                    </span>
                  ))}
                </span>
              </button>
            )
          : undefined
      }
    />
  );
});

/**
 * What an owner who holds the value and returns no promise has made of a change. Such an owner may
 * refuse, and open a sign-in dialog instead: a moment later the props tell.
 */
const ownersAnswer = <T,>(read: () => T) =>
  new Promise<{ value: T }>((resolve) => {
    setTimeout(() => resolve({ value: read() }));
  });

/** The last value of something, for what comes back later. */
function useLatest<T>(value: T) {
  const latest = useRef(value);
  useIsomorphicLayoutEffect(() => {
    latest.current = value;
  });
  return latest;
}

/** Beside the button, and out of the row it stands in. */
const Aside = ({ children }: { children: ReactNode }) => (
  <span data-slot="wishlist-button-status" style={{ position: "fixed" }}>
    {children}
  </span>
);

const noteClasses =
  "flex w-max max-w-[min(20rem,var(--available-width))] flex-row flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2";

/** Saves a thing for later with one press, and takes it off again with another. */
export const WishlistButton = forwardRef<HTMLButtonElement, WishlistButtonProps>(
  function WishlistButton(
    { saved, defaultSaved = false, onSavedChange, labels, ...props },
    forwardedRef,
  ) {
    const words = { ...english, ...labels };
    const button = useRef<HTMLButtonElement>(null);
    const ref = useMergedRefs(button, forwardedRef);
    const [atStart] = useState(defaultSaved);
    const latest = useLatest(saved ?? atStart);
    const { announce, region } = useAnnounce({ delay: 100 });

    const choice = useOptimisticValue<boolean>({
      value: saved ?? atStart,
      onCommit: (next) => {
        const answer = onSavedChange?.(next);
        if (isPromise(answer)) return Promise.resolve(answer).then(() => undefined);
        return saved === undefined ? undefined : ownersAnswer(() => latest.current);
      },
    });

    const [wanted, setWanted] = useState(false);
    // It may have become what was wanted in another way, and then there is nothing to say.
    const failed = choice.error !== null && choice.value !== wanted;
    const text = wanted ? words.saveError : words.removeError;
    const message = failed ? (typeof text === "function" ? text(choice.error) : text) : "";
    const [closed, setClosed] = useState<unknown>(null);
    useEffect(() => {
      if (message) announce(message);
    }, [message, announce]);

    return (
      <>
        <Heart
          ref={ref}
          {...props}
          words={words}
          pressed={choice.value}
          onPressedChange={(next) => {
            setWanted(next);
            choice.set(next);
          }}
        />
        {/* Only then: a shop's page has a hundred hearts. */}
        {failed && (
          <Popover
            open={closed !== choice.error}
            onOpenChange={(open) => !open && setClosed(choice.error)}
          >
            <PopoverContent
              data-slot="wishlist-button-note"
              anchor={button}
              initialFocus={false}
              finalFocus={false}
              className={noteClasses}
            >
              <PopoverTitle render={<p />} className="font-normal">
                <InlineMessage tone="error" size="md" toneLabel={null}>
                  {message}
                </InlineMessage>
              </PopoverTitle>
            </PopoverContent>
          </Popover>
        )}
        <Aside>{region}</Aside>
      </>
    );
  },
);

export interface WishlistMenuLabels
  extends Omit<WishlistButtonLabels, "saveError" | "removeError"> {
  /** The name of the button that opens the lists. Default "Choose lists for Linen shirt". */
  chooseLists: (item: string) => string;
  /** What stands above the lists. Default "Save Linen shirt to". */
  listsTitle: (item: string) => string;
  /** Shown after a press. Default "Saved to Kitchen". */
  savedTo: (list: string) => string;
  /** Shown after it was taken off. Default "Taken off Kitchen and Living room". */
  removedFrom: (lists: readonly string[]) => string;
  /** The button that opens the lists after a press. Default "Change". */
  change: string;
  /** The button that puts it back. Default "Undo". */
  undo: string;
  /** Shown when a change has failed. Default "Not changed. Try again." */
  changeError: string;
  /** How much is in a list. Default "3 items". */
  count: (count: number) => string;
  /** The name of the search field, and the words in it. Default "Find a list". */
  search: string;
  /** Default "No list with that name". */
  noMatch: string;
  /** Default "New list". */
  newList: string;
  /** The name of the field for a new list. Default "Name of the list". */
  newListName: string;
  /** Default "Create". */
  create: string;
  /** Default "You already have a list called Kitchen." */
  nameTaken: (name: string) => string;
  /** Default "Not created. Try again." */
  createError: string;
}

export interface WishlistMenuOwnProps extends Look {
  /**
   * All lists, with whether the thing is in each: `{ id, name, has, count, image }`. `count` is how
   * much the list has in it, this thing included, and `image` the address of a small picture.
   */
  lists: readonly {
    id: string;
    name: string;
    has: boolean;
    count?: number | undefined;
    image?: string | undefined;
  }[];
  /** The id of the list a press saves to. Default: the first. */
  defaultList?: string | undefined;
  /**
   * Puts the thing in a list or takes it out. Your `lists` have to follow. Return a promise, and a
   * rejected one takes the change back with a message.
   */
  onListChange?: ((id: string, has: boolean) => unknown) | undefined;
  /**
   * Makes a list and returns it, or a promise of it. The thing is then put in it through
   * `onListChange`. Without it no list can be made here.
   */
  onCreate?:
    | ((
        name: string,
      ) =>
        | { id: string; has?: boolean | undefined }
        | Promise<{ id: string; has?: boolean | undefined }>)
    | undefined;
  /** Takes both buttons out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<WishlistMenuLabels> | undefined;
}

export interface WishlistMenuProps
  extends WishlistMenuOwnProps,
    Omit<ComponentPropsWithoutRef<"div">, keyof WishlistMenuOwnProps | "children"> {}

const englishMenu: WishlistMenuLabels = {
  ...english,
  chooseLists: (item) => `Choose lists for ${item}`,
  listsTitle: (item) => `Save ${item} to`,
  savedTo: (list) => `Saved to ${list}`,
  removedFrom: (lists) =>
    `Taken off ${lists.length > 1 ? `${lists.slice(0, -1).join(", ")} and ` : ""}${lists.at(-1)}`,
  change: "Change",
  undo: "Undo",
  changeError: "Not changed. Try again.",
  count: (count) => `${count} ${count === 1 ? "item" : "items"}`,
  search: "Find a list",
  noMatch: "No list with that name",
  newList: "New list",
  newListName: "Name of the list",
  create: "Create",
  nameTaken: (name) => `You already have a list called ${name}.`,
  createError: "Not created. Try again.",
};

/** So many lists are read faster than a search is typed. */
const FEW = 8;
/** Milliseconds that a note stays while nobody is in it. The lists can be reached without it. */
const NOTE_STAYS = 6000;

type Ids = readonly string[];
const sameIds = (a: Ids, b: Ids) => a.length === b.length && a.every((id) => b.includes(id));
const plainName = (name: string) => name.normalize("NFKC").trim().toLocaleLowerCase();

// One frame around both buttons, by an outline: a border would make them higher than their size.
const frames = {
  ghost: "",
  outline: "bg-background shadow-xs outline-1 outline-input",
  overlay: "bg-card shadow-md outline-1 outline-border",
};
// A finger needs 24px of it that the heart doesn't cover.
const chevronSizes = { sm: "w-6", md: "-ms-1 w-7", lg: "-ms-1.5 w-8" };

/**
 * Saves a thing to one of several lists. A press takes the default list at once and then offers the
 * others, so nobody has to choose before they save.
 */
export const WishlistMenu = forwardRef<HTMLDivElement, WishlistMenuProps>(function WishlistMenu(
  {
    itemName,
    lists,
    defaultList,
    onListChange,
    onCreate,
    variant = "ghost",
    shape,
    size = "md",
    disabled = false,
    labels,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...englishMenu, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const titleId = useId();
  const { announce, region } = useAnnounce({ delay: 100 });

  const saved = lists.filter(({ has }) => has).map(({ id }) => id);
  // What is saved as far as we know: the props, or a change that was taken before they follow.
  const known = useRef<Ids>(saved);
  // Only when the lists have changed, not at every render.
  useIsomorphicLayoutEffect(() => {
    known.current = saved;
  }, [saved.join("\n")]);
  const choice = useOptimisticValue<Ids>({
    value: saved,
    isEqual: sameIds,
    onCommit: (next) => {
      const before = known.current;
      const answers = [
        ...before.filter((id) => !next.includes(id)).map((id) => onListChange?.(id, false)),
        ...next.filter((id) => !before.includes(id)).map((id) => onListChange?.(id, true)),
      ];
      if (!answers.some(isPromise)) return ownersAnswer(() => known.current);
      return Promise.all(answers).then(() => {
        if (known.current === before) known.current = next;
      });
    },
  });
  const inside = choice.value;

  const [open, setOpen] = useState(false);
  // Kept while it closes, or the lists would turn into the note on their way out.
  const [view, setView] = useState<"note" | "lists">("note");
  const [note, setNote] = useState<{ text: string; undo?: Ids }>({ text: "" });
  const [busyWith, setBusyWith] = useState(false);
  const failed = choice.error !== null;

  const latestOpen = useLatest(open);

  function show(next: typeof view) {
    setView(next);
    setOpen(true);
  }

  function showNote(next: typeof note) {
    setNote(next);
    // What went from under the pointer never told that the pointer has left.
    setBusyWith(false);
    show("note");
    announce(next.text);
  }

  function press(next: boolean) {
    if (next) {
      const list = lists.find(({ id }) => id === defaultList) ?? lists[0];
      // Nothing to save it to yet.
      if (!list) return show("lists");
      choice.set([list.id]);
      showNote({ text: words.savedTo(list.name) });
    } else {
      const names = lists.filter(({ id }) => inside.includes(id)).map(({ name }) => name);
      choice.set([]);
      showNote({ text: words.removedFrom(names), undo: inside });
    }
  }

  // An answer may come long after the note has gone.
  useEffect(() => {
    if (!failed) return;
    // Lists that somebody has closed stay closed: they would take the focus.
    // eslint-disable-next-line -- only an effect knows it
    if (!latestOpen.current) setView("note");
    setOpen(true);
    announce(words.changeError);
  }, [failed, words.changeError, announce, latestOpen]);

  // The owner has refused, or changed it since.
  const untrue = !failed && inside.length > 0 === Boolean(note.undo);
  useEffect(() => {
    if (!untrue || view !== "note") return;
    // eslint-disable-next-line -- only an effect knows it
    setOpen(false);
    announce("");
  }, [untrue, view, announce]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another note begins anew
  useEffect(() => {
    if (!open || view !== "note" || busyWith || failed) return;
    const timer = setTimeout(() => setOpen(false), NOTE_STAYS);
    return () => clearTimeout(timer);
  }, [open, view, note, busyWith, failed]);

  /** From the note to the lists. The button that was pressed goes, so the focus has to as well. */
  function openLists() {
    setView("lists");
    popup.current?.focus();
  }

  const showsLists = view === "lists";
  return (
    <div
      ref={ref}
      data-slot="wishlist-menu"
      data-variant={variant}
      data-size={size}
      className={cn(
        "relative inline-flex w-fit items-center rounded-(--glowyx-radius-control,calc(var(--radius)*4))",
        frames[variant],
        className,
      )}
      {...props}
    >
      <Heart
        itemName={itemName}
        shape={shape}
        size={size}
        disabled={disabled}
        words={words}
        pressed={inside.length > 0}
        onPressedChange={press}
        // Forced colours draw a clear border too: a second frame within the frame.
        className={variant === "ghost" ? undefined : "forced-colors:border-0"}
        onKeyDown={(event) => {
          // Between the heart and the other button, the popover would take the focus as leaving it.
          if (!open || event.key !== "Tab" || event.shiftKey) return;
          event.preventDefault();
          (popup.current?.querySelector("button") ?? popup.current)?.focus();
        }}
      />
      <Popover
        open={open}
        onOpenChange={(next, details) => {
          if (next) return show("lists");
          // The heart itself says what happens to the note.
          const target = details.event.target as Node | null;
          if (details.reason === "outside-press" && root.current?.contains(target)) return;
          if (details.reason === "trigger-press" && view === "note") return openLists();
          setOpen(false);
        }}
      >
        <PopoverTrigger
          disabled={disabled}
          render={
            <IconButton
              label={words.chooseLists(itemName)}
              size={size}
              className={chevronSizes[size]}
            >
              <ChevronDownIcon aria-hidden="true" />
            </IconButton>
          }
        />
        <PopoverContent
          ref={popup}
          anchor={root}
          align="end"
          initialFocus={showsLists ? undefined : false}
          data-view={view}
          className={showsLists ? "gap-0 p-0" : noteClasses}
          onPointerEnter={() => setBusyWith(true)}
          onPointerLeave={({ currentTarget: popup }) =>
            setBusyWith(popup.contains(popup.ownerDocument.activeElement))
          }
          onFocus={() => setBusyWith(true)}
          onBlur={() => setBusyWith(false)}
        >
          {showsLists ? (
            <Lists
              {...{ lists, inside, words, titleId, announce, onCreate }}
              title={words.listsTitle(itemName)}
              failed={failed}
              onChange={(id, has) =>
                choice.set((now) => [...now.filter((x) => x !== id), ...(has ? [id] : [])])
              }
            />
          ) : (
            <>
              <PopoverTitle render={<p />} className="min-w-0 flex-1 font-normal">
                {failed ? (
                  <InlineMessage tone="error" size="md" toneLabel={null}>
                    {words.changeError}
                  </InlineMessage>
                ) : (
                  note.text
                )}
              </PopoverTitle>
              {!failed && (
                <Button
                  variant="link"
                  size="sm"
                  className="px-1"
                  onClick={() => {
                    if (!note.undo) return openLists();
                    choice.set(note.undo);
                    setOpen(false);
                  }}
                >
                  {note.undo ? words.undo : words.change}
                </Button>
              )}
            </>
          )}
        </PopoverContent>
      </Popover>
      <Aside>{region}</Aside>
    </div>
  );
});

interface ListsProps extends Pick<WishlistMenuOwnProps, "lists" | "onCreate"> {
  inside: Ids;
  words: WishlistMenuLabels;
  title: string;
  titleId: string;
  failed: boolean;
  announce: (message: string) => void;
  onChange: (id: string, has: boolean) => void;
}

/** The lists with their checkboxes, and a row to make a new one. */
function Lists({ lists, inside, words, title, titleId, failed, ...rest }: ListsProps) {
  const { announce, onCreate, onChange } = rest;
  const [query, setQuery] = useState("");
  const found = lists.filter(({ name }) => plainName(name).includes(plainName(query)));
  const none = lists.length > 0 && found.length === 0;

  useEffect(() => {
    if (none) announce(words.noMatch);
  }, [none, words.noMatch, announce]);

  return (
    <>
      <PopoverTitle id={titleId} className="px-4 pt-3 pb-2">
        {title}
      </PopoverTitle>
      {lists.length > FEW && (
        <div data-slot="wishlist-menu-search" className="px-3 pb-2">
          <Input
            type="search"
            size="sm"
            aria-label={words.search}
            placeholder={words.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      )}
      {lists.length > 0 && (
        // biome-ignore lint/a11y/useSemanticElements: a fieldset would take part in a form around it
        <div
          role="group"
          aria-labelledby={titleId}
          data-slot="wishlist-menu-lists"
          className="max-h-64 min-h-0 scroll-py-1 overflow-y-auto overscroll-contain px-1 pb-1 [scrollbar-color:var(--input)_transparent]"
        >
          {found.map(({ id, name, has, count, image }) => {
            const chosen = inside.includes(id);
            const shown = count === undefined ? undefined : count + Number(chosen) - Number(has);
            return (
              <label
                key={id}
                data-slot="wishlist-menu-list"
                className="relative flex min-h-10 cursor-(--glowyx-cursor-action,pointer) items-center gap-3 rounded-md px-3 py-1.5 text-sm hover:bg-muted"
              >
                {image && (
                  <img
                    src={image}
                    alt=""
                    data-slot="wishlist-menu-image"
                    className="size-8 shrink-0 rounded-sm bg-muted object-cover"
                  />
                )}
                <span data-slot="wishlist-menu-name" className="min-w-0 flex-1 wrap-anywhere">
                  {name}
                </span>{" "}
                {shown !== undefined && (
                  <span
                    data-slot="wishlist-menu-count"
                    className="shrink-0 text-muted-foreground text-xs tabular-nums"
                  >
                    {words.count(shown)}
                  </span>
                )}
                <Checkbox checked={chosen} onCheckedChange={(next) => onChange(id, next)} />
              </label>
            );
          })}
          {none && (
            <p data-slot="wishlist-menu-empty" className="px-3 py-2 text-muted-foreground text-sm">
              {words.noMatch}
            </p>
          )}
        </div>
      )}
      {failed && (
        <InlineMessage tone="error" toneLabel={null} className="px-4 pb-2">
          {words.changeError}
        </InlineMessage>
      )}
      {onCreate && (
        <NewList
          names={lists.map(({ name }) => name)}
          words={words}
          onCreate={async (name) => {
            const list = await onCreate(name);
            if (!list.has) onChange(list.id, true);
            setQuery("");
            announce(words.savedTo(name));
          }}
        />
      )}
    </>
  );
}

interface NewListProps {
  names: readonly string[];
  words: WishlistMenuLabels;
  onCreate: (name: string) => Promise<void>;
}

/** A button that turns into a field, in its place. */
function NewList({ names, words, onCreate }: NewListProps) {
  // With no list at all, making one is all there is to do here.
  const [open, setOpen] = useState(names.length === 0);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const focusNext = useRef(false);
  const errorId = useId();

  // The button and the field take turns, and the focus goes along.
  // biome-ignore lint/correctness/useExhaustiveDependencies: it is `open` that swaps them
  useEffect(() => {
    if (focusNext.current) box.current?.querySelector<HTMLElement>("input,button")?.focus();
    focusNext.current = false;
  }, [open]);
  const turn = (next: boolean) => {
    focusNext.current = true;
    setOpen(next);
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    // React passes it on to a form around the button, though the popup isn't in it.
    event.stopPropagation();
    const wanted = name.trim();
    if (pending) return;
    if (!wanted) return box.current?.querySelector("input")?.focus();
    const taken = names.find((each) => plainName(each) === plainName(wanted));
    if (taken) return setError(words.nameTaken(taken));
    setPending(true);
    setError("");
    try {
      await onCreate(wanted);
      setName("");
      turn(false);
    } catch {
      setError(words.createError);
    } finally {
      setPending(false);
    }
  }

  return (
    <div ref={box} data-slot="wishlist-menu-new" className="border-border border-t p-1">
      {open ? (
        <form
          noValidate
          data-slot="wishlist-menu-form"
          onSubmit={submit}
          className="flex flex-col gap-1.5 p-2"
        >
          <span data-slot="wishlist-menu-field" className="flex gap-2">
            <Input
              size="sm"
              className="min-w-0 flex-1"
              aria-label={words.newListName}
              placeholder={words.newListName}
              autoComplete="off"
              value={name}
              readOnly={pending}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
            />
            <Button type="submit" size="sm" loading={pending}>
              {words.create}
            </Button>
          </span>
          <InlineMessage id={errorId} live="polite" tone="error" toneLabel={null}>
            {error}
          </InlineMessage>
        </form>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start rounded-md px-3"
          onClick={() => turn(true)}
        >
          <PlusIcon aria-hidden="true" />
          {words.newList}
        </Button>
      )}
    </div>
  );
}
