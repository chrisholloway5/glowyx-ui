"use client";

import { cn } from "cn";
import { CornerLeftUpIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DocumentOrder,
  type OrderedItem,
  useDocumentOrder,
  useOrderLookup,
} from "../../hooks/use-document-order.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import { textClasses } from "../../lib/type-classes.js";
import { Heading, type HeadingProps } from "./heading.js";
import { Popover, PopoverContent, type PopoverProps } from "./popover.js";

/** A note as data. */
export interface FootnoteItem {
  /** What a FootnoteRef finds it by. */
  id: string;
  content: ReactNode;
}

type Marks = "numbers" | "letters" | "symbols";

export interface FootnotesProps {
  /** The text with its references, and the list at its end. */
  children?: ReactNode | undefined;
  /** The notes, where they aren't written in the text. Default: what the references hold. */
  notes?: readonly FootnoteItem[] | undefined;
  /** What a note is called by: 1, 2, 3, or a, b, c, or *, †, ‡. Default `"numbers"`. */
  marks?: Marks | undefined;
  /** What a press on a mark does: it shows the note there, or goes to the list. Default `"popover"`. */
  preview?: "popover" | "none" | undefined;
  /**
   * What the ids of the notes in the page begin with, for addresses that people can read and keep. It has to
   * be another one for each text on a page. Default: an id from React.
   */
  idPrefix?: string | undefined;
  /** What a screen reader says before the number. Default `"Note"`. */
  noteLabel?: string | undefined;
  /** The link in the popover that leads to the list. Default `"All notes"`. */
  listLabel?: string | undefined;
}

/** What the parts take from the root, with every default filled in. */
type Shared = {
  [Prop in Exclude<keyof FootnotesProps, "children" | "notes">]-?: NonNullable<
    FootnotesProps[Prop]
  >;
} & { given: ReadonlyMap<string, ReactNode> };

/** One place in the text that points to a note. */
interface Use {
  note: string;
  content: ReactNode;
}

interface Note {
  id: string;
  content: ReactNode;
  /** What stands in the text and in the list. */
  mark: string;
  /** What it is called where it is only heard: a dagger would say nothing about its place. */
  name: string;
  /** The places that point to it. */
  uses: string[];
}

const KIND = "glowyx-footnote";
const KINDS = [KIND];
const FootnotesContext = createContext<Shared | null>(null);

/** a, b, … z, aa, ab. */
function letter(count: number): string {
  const rest = Math.floor((count - 1) / 26);
  return (rest > 0 ? letter(rest) : "") + String.fromCharCode(97 + ((count - 1) % 26));
}

/** The usual order of printers. After the sixth all begin again, twice each. */
const signs = ["*", "†", "‡", "§", "‖", "¶"];

const markOf: Record<Marks, (count: number) => string> = {
  numbers: String,
  letters: letter,
  symbols: (count) =>
    (signs[(count - 1) % signs.length] as string).repeat(Math.ceil(count / signs.length)),
};

/** What the places in the text come to, as far as they have been looked at. */
interface Tally {
  shared: Shared;
  contents: Map<string, ReactNode>;
  /** Pointed to, but nobody has written them yet. */
  awaited: Set<string>;
  notes: Map<string, Note>;
  /** How many places have been looked at, and the last of them. */
  count: number;
  last: OrderedItem<Use> | undefined;
}

/** By the first place. All references ask for the same, and an order that has changed has new items. */
const tallies = new WeakMap<OrderedItem<Use>, Tally>();

/**
 * The notes that have something to say, in the order in which the text comes to them. A server asks at each
 * reference, when one more has come: it goes on from there and doesn't begin again.
 */
function notesIn(places: readonly OrderedItem<Use>[], shared: Shared): ReadonlyMap<string, Note> {
  const [first] = places;
  if (!first) return new Map();
  let tally = tallies.get(first);
  // The last one is where it was, and so are all before it.
  if (tally?.shared !== shared || places[tally.count - 1] !== tally.last) {
    tally = {
      shared,
      contents: new Map(shared.given),
      awaited: new Set(),
      notes: new Map(),
      count: 0,
      last: undefined,
    };
    tallies.set(first, tally);
  }
  const { contents, awaited } = tally;
  let from = tally.count;
  for (const { data } of places.slice(from)) {
    if (data?.content === undefined || contents.has(data.note)) continue;
    contents.set(data.note, data.content);
    // Its words come after the first place that points to it, which moves all numbers behind that one.
    if (awaited.has(data.note)) from = 0;
  }
  if (from === 0) {
    tally.notes = new Map();
    awaited.clear();
  }
  const { notes } = tally;
  const { marks } = shared;
  for (const { id: use, data } of places.slice(from)) {
    const id = data?.note;
    if (id === undefined) continue;
    const known = notes.get(id);
    if (known) known.uses.push(use);
    else if (contents.has(id)) {
      const count = notes.size + 1;
      notes.set(id, {
        id,
        content: contents.get(id),
        mark: markOf[marks](count),
        name: marks === "symbols" ? String(count) : markOf[marks](count),
        uses: [use],
      });
    } else awaited.add(id);
  }
  tally.count = places.length;
  tally.last = places.at(-1);
  return notes;
}

function useNotes(shared: Shared) {
  const { items, get } = useOrderLookup<Use>(KIND);
  /** Whether a place has been counted yet. One that comes later is so right after its first render. */
  const hasCounted = (use: string) => get(use) !== undefined;
  return { notes: notesIn(items, shared), hasCounted };
}

function useShared(part: string): Shared {
  const shared = useContext(FootnotesContext);
  if (!shared) throw new Error(`Glowyx UI: ${part} needs a <Footnotes> around it.`);
  return shared;
}

const noteId = ({ idPrefix }: Shared, note: string) => `${idPrefix}-${note}`;
const placeId = (shared: Shared, note: string, place: number) =>
  `${noteId(shared, note)}-ref${place > 1 ? `-${place}` : ""}`;
const hashOf = (id: string) => `#${encodeURIComponent(id)}`;

const isPlain = (event: MouseEvent) =>
  !(event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

const tint = "color-mix(in oklab, var(--glow-3, oklch(0.87 0.16 95)) 45%, transparent)";
/** Without a script the browser says where it has jumped to, and with less motion the focus does. */
const marked =
  "motion-reduce:focus:bg-[color-mix(in_oklab,var(--glow-3,oklch(0.87_0.16_95))_45%,transparent)] noscript:target:bg-[color-mix(in_oklab,var(--glow-3,oklch(0.87_0.16_95))_45%,transparent)]";

/**
 * A link within the text. The browser jumps, so that Back leads back, and then the place gets the focus and
 * lights up for a moment.
 */
function useJump() {
  const isStill = useReducedMotion();
  return (event: MouseEvent<HTMLElement>, id: string) => {
    if (!isPlain(event)) return;
    const page = event.currentTarget.ownerDocument;
    // Not sooner: Firefox takes a focus away that it finds when it jumps.
    setTimeout(() => {
      const target = page.getElementById(id);
      if (!target) return;
      focusTarget(target);
      if (!isStill) {
        target.animate?.([{ backgroundColor: tint }, { backgroundColor: "transparent" }], {
          duration: 2000,
          easing: "ease-in",
        });
      }
    });
  };
}

/** 24px to press, however small the sign, and no line gets higher by it. */
const roomToPress =
  "relative after:absolute after:inset-x-[min(0px,50%-0.75rem)] after:inset-y-[min(0px,50%-0.75rem)] after:content-['']";
const ring =
  "rounded-sm outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2";

/**
 * Goes round a text with notes, and draws nothing itself. The notes are numbered by their places in the
 * text, so one that is put in between has the right number, and so have all after it.
 */
export function Footnotes({
  children,
  notes,
  marks = "numbers",
  preview = "popover",
  idPrefix,
  noteLabel = "Note",
  listLabel = "All notes",
}: FootnotesProps): ReactElement {
  const ownPrefix = useId();
  const prefix = idPrefix ?? ownPrefix;
  const shared = useMemo<Shared>(
    () => ({
      given: new Map(notes?.map(({ id, content }) => [id, content])),
      marks,
      preview,
      idPrefix: prefix,
      noteLabel,
      listLabel,
    }),
    [notes, marks, preview, prefix, noteLabel, listLabel],
  );
  return (
    <FootnotesContext.Provider value={shared}>
      <DocumentOrder kinds={KINDS}>{children}</DocumentOrder>
    </FootnotesContext.Provider>
  );
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // No bundler, so no process: nobody is developing here.
    return false;
  }
}

interface PreviewProps extends Pick<PopoverProps, "onOpenChange"> {
  open: boolean;
  onClose: () => void;
  id: string;
  shared: Shared;
  note: Note;
  link: RefObject<HTMLElement | null>;
  onJump: (event: MouseEvent<HTMLElement>, id: string) => void;
}

/** The note where it is asked for. It comes into being with the first press: a text can have hundreds. */
function Preview({ id, shared, note, link, open, onOpenChange, onClose, onJump }: PreviewProps) {
  // Closed for a moment, or it would be there at once instead of growing out of its mark.
  const [isReady, setIsReady] = useState(false);
  const popup = useRef<HTMLDivElement>(null);
  const isLeaving = useRef(false);
  const listed = noteId(shared, note.id);
  const [hasList, setHasList] = useState(false);
  // It stays when it closes, so each opening looks anew.
  useEffect(() => {
    if (!open) return;
    isLeaving.current = false;
    // eslint-disable-next-line -- the second render is the one that opens it
    setHasList(document.getElementById(listed) !== null);
    setIsReady(true);
  }, [open, listed]);
  return (
    <Popover open={open && isReady} onOpenChange={onOpenChange}>
      <PopoverContent
        ref={popup}
        id={id}
        size="auto"
        side="top"
        sideOffset={6}
        anchor={link}
        aria-label={`${shared.noteLabel} ${note.name}`}
        // Itself, so that a screen reader begins with the words and not with a link among them.
        initialFocus={popup}
        finalFocus={() => {
          const { activeElement, body } = document;
          const isHere = activeElement === body || popup.current?.contains(activeElement);
          return isHere && !isLeaving.current ? link.current : false;
        }}
        className={cn(
          textClasses({ size: "body-sm" }),
          "max-w-[min(var(--glowyx-footnotes-width,20rem),var(--available-width))] gap-2 px-3.5 py-3",
        )}
      >
        <div data-slot="footnote-preview-text">{note.content}</div>
        {hasList && (
          <a
            data-slot="footnote-preview-link"
            href={hashOf(listed)}
            onClick={(event) => {
              if (!isPlain(event)) return;
              isLeaving.current = true;
              onJump(event, listed);
              onClose();
            }}
            className={cn(
              textClasses({ size: "caption", weight: "medium" }),
              roomToPress,
              ring,
              "self-start text-primary no-underline hover:underline",
            )}
          >
            {shared.listLabel}
          </a>
        )}
      </PopoverContent>
    </Popover>
  );
}

export interface FootnoteRefOwnProps {
  /** Which note it is. A second one with the same id points to the same note. */
  id: string;
  /** The note. It is written once, at the first place that needs it, or in `notes` on Footnotes. */
  children?: ReactNode | undefined;
}

export type FootnoteRefProps = FootnoteRefOwnProps &
  Omit<PartProps<"a">, keyof FootnoteRefOwnProps | "href" | "render">;

/**
 * The mark in the text, right behind the word or the full stop that it belongs to, without a space. A press
 * shows the note, and without a script it is a link to the list. The ref, `className` and all other props go
 * to the link.
 */
export const FootnoteRef = forwardRef<HTMLElement, FootnoteRefProps>(function FootnoteRef(
  { id: note, children: content, onClick, ...props },
  ref,
) {
  const shared = useShared("FootnoteRef");
  const popupId = useId();
  const link = useRef<HTMLElement>(null);
  const setLink = useMergedRefs(ref, link);
  const { ref: place, id: use } = useDocumentOrder<Use>({ kind: KIND, data: { note, content } });
  const { notes, hasCounted } = useNotes(shared);
  const known = notes.get(note);
  const jump = useJump();
  const [isOpen, setIsOpen] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  const pops = shared.preview === "popover";
  const target = noteId(shared, note);
  const count = known ? known.uses.indexOf(use) + 1 : 0;

  const isMissing = !known && hasCounted(use);
  useEffect(() => {
    if (isMissing && isDevelopment()) {
      console.warn(
        `Glowyx UI: a FootnoteRef asks for the note "${note}", which nobody has written. In production nothing stands there.`,
      );
    }
  }, [isMissing, note]);

  const anchor = usePart(
    "a",
    "footnote-link",
    cn(
      roomToPress,
      ring,
      marked,
      "font-medium text-primary no-underline tabular-nums hover:underline",
      // Lines before the place stay in view, since one goes on reading there.
      "scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+25vh)]",
    ),
    {
      ...props,
      children: known?.mark,
      onClick: (event) => {
        onClick?.(event);
        if (!isPlain(event)) return;
        if (!pops) {
          jump(event, target);
          return;
        }
        event.preventDefault();
        setWasOpen(true);
        setIsOpen(!isOpen);
      },
    },
    setLink as ForwardedRef<HTMLElement>,
    {
      id: count > 0 ? placeId(shared, note, count) : undefined,
      href: hashOf(target),
      role: "doc-noteref",
      "aria-label": known && `${shared.noteLabel} ${known.name}`,
      ...(pops && {
        "aria-haspopup": "dialog",
        "aria-expanded": isOpen,
        "aria-controls": isOpen ? popupId : undefined,
      }),
    },
  );

  return (
    <>
      <sup
        ref={place}
        data-slot="footnote-ref"
        data-marks={shared.marks}
        className={cn(
          // Static, as a reset may move a `sup` by `top`.
          "static whitespace-nowrap",
          // The signs are as high as capitals by themselves.
          shared.marks === "symbols" ? "align-baseline text-[0.9em]" : "align-super text-[0.7em]",
          // Without a height it pushes no lines apart. Last: `cn` takes a size to bring its own.
          "leading-[0]",
        )}
      >
        {/* A word joiner: no line ends between it and the word before. */}
        {"\u2060"}
        {known ? anchor : isMissing && isDevelopment() ? "?" : null}
      </sup>
      {known && wasOpen && (
        <Preview
          id={popupId}
          shared={shared}
          note={known}
          link={link}
          open={isOpen}
          onOpenChange={(next, { reason, event }) => {
            // A press on the mark itself closes it by its own click. Closed before that, it would open again.
            const to =
              reason === "outside-press"
                ? event.target
                : reason === "focus-out" && (event as FocusEvent).relatedTarget;
            if (!to || !link.current?.contains(to as Node)) setIsOpen(next);
          }}
          onClose={() => setIsOpen(false)}
          onJump={jump}
        />
      )}
    </>
  );
});

export interface FootnoteListOwnProps {
  /** Its heading. `null` leaves it out; then name the list with `aria-label`. Default `"Notes"`. */
  title?: ReactNode | undefined;
  /** The heading's level in the page's outline. Default `2`. */
  headingLevel?: HeadingProps["level"] | undefined;
  /**
   * The name of a way back, from the note's number and, if several places point to the note, which of them it
   * is. Default `"Back to reference 1"`, and `"Back to reference 1, place 2"`.
   */
  backLabel?: ((note: string, place: number | undefined) => string) | undefined;
}

export type FootnoteListProps = FootnoteListOwnProps & Omit<PartProps<"section">, "title">;

const backTo = (note: string, place: number | undefined) =>
  `Back to reference ${note}${place === undefined ? "" : `, place ${place}`}`;

const backClasses = cn(
  roomToPress,
  ring,
  "inline-block min-w-6 text-center text-primary no-underline hover:underline",
);

/** All notes, once and at the end of the text. Each has a way back to every place that points to it. */
export const FootnoteList = forwardRef<HTMLElement, FootnoteListProps>(function FootnoteList(
  { title = "Notes", headingLevel = 2, backLabel = backTo, children, ...props },
  ref,
) {
  const shared = useShared("FootnoteList");
  const titleId = useId();
  const jump = useJump();
  const notes = [...useNotes(shared).notes.values()];
  const hasTitle = title !== null && title !== "";

  const list = usePart(
    "section",
    "footnote-list",
    "border-border border-t pt-4",
    {
      ...props,
      children: (
        <>
          {hasTitle && (
            <Heading id={titleId} level={headingLevel} size="title-sm" className="mb-2">
              {title}
            </Heading>
          )}
          <ol
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without its signs for none
            role="list"
            data-slot="footnote-list-items"
            className={cn(
              textClasses({ size: "body-sm" }),
              "m-0 grid list-none gap-(--glowyx-footnotes-gap,--spacing(1)) p-0",
            )}
          >
            {notes.map(({ id, content, mark, name, uses }) => (
              <li
                key={id}
                id={noteId(shared, id)}
                data-slot="footnote-item"
                className={cn(
                  marked,
                  "-mx-1.5 flex min-w-0 scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)] gap-1.5 rounded-md px-1.5 py-0.5",
                )}
              >
                <span
                  data-slot="footnote-mark"
                  className="min-w-[1.4em] shrink-0 text-end text-muted-foreground tabular-nums"
                >
                  {shared.marks === "symbols" ? mark : `${mark}.`}
                </span>
                <div data-slot="footnote-text" className="wrap-break-word min-w-0 flex-1">
                  {content}{" "}
                  <span data-slot="footnote-back" className="whitespace-nowrap print:hidden">
                    {uses.length > 1 && <BackIcon className="text-muted-foreground" />}
                    {uses.map((use, i) => {
                      const place = uses.length > 1 ? i + 1 : undefined;
                      const back = placeId(shared, id, i + 1);
                      return (
                        <a
                          key={use}
                          data-slot="footnote-back-link"
                          role="doc-backlink"
                          href={hashOf(back)}
                          aria-label={backLabel(name, place)}
                          onClick={(event) => jump(event, back)}
                          className={backClasses}
                        >
                          {place === undefined ? (
                            <BackIcon />
                          ) : shared.marks === "letters" ? (
                            place
                          ) : (
                            letter(place)
                          )}
                        </a>
                      );
                    })}
                  </span>
                </div>
              </li>
            ))}
          </ol>
          {children}
        </>
      ),
    },
    ref,
    {
      role: "doc-endnotes",
      ...(hasTitle ? { "aria-labelledby": titleId } : { "aria-label": "Notes" }),
    },
  );
  return notes.length > 0 ? list : null;
});

const BackIcon = ({ className }: { className?: string | undefined }) => (
  <CornerLeftUpIcon
    aria-hidden="true"
    data-slot="footnote-back-icon"
    className={cn("inline-block size-[1em] align-[-0.125em] rtl:-scale-x-100", className)}
  />
);
