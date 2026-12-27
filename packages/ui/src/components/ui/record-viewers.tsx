"use client";

import { cn } from "cn";
import { PencilIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import {
  cameAt,
  inOrder,
  isWriting,
  partOf,
  peopleOf,
  writingNews,
} from "../../lib/record-viewers-people.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Button } from "./button.js";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "./popover.js";
import { RelativeTime, type RelativeTimeProps } from "./relative-time.js";

export interface Viewer {
  /** The person. Who is there in two tabs may be given twice, and is drawn once. */
  id: string;
  name: string;
  /** Their picture. Without one it shows their initials. */
  src?: string | undefined;
  doing: "reading" | "writing";
  /** The part of the page they are in, as a key of `parts`. */
  part?: string | undefined;
  since?: string | number | Date | undefined;
  idle?: boolean | undefined;
}

export interface RecordViewersLabels {
  /** The button, for one person or several. Default "Ana has this open" and "… have this open". */
  open: (who: string, count: number) => string;
  /** Default "3 more". */
  more: (count: number) => string;
  /** Added when somebody writes. Default "Ben is writing". */
  writing: (who: string, count: number) => string;
  /** Default "Nobody else has this open". */
  nobody: string;
  /** Heading of the list. Default "Also here". */
  title: string;
  /** Default "Reading". */
  reading: string;
  /** Default "Writing". */
  writes: string;
  /** Default "Away". */
  away: string;
  /** Goes before the time: "Came 5 minutes ago". Default "Came". */
  since: string;
  /** Default "Go to Address". */
  goTo: (part: string) => string;
  /** Said with `announce`. Default "Ana is writing in Address". */
  began: (name: string, part: string) => string;
  /** In RecordViewersHere. Default "Ana is here" and "Ana and Ben are here". */
  here: (who: string, count: number) => string;
}

const english: RecordViewersLabels = {
  open: (who, count) => `${who} ${count === 1 ? "has" : "have"} this open`,
  more: (count) => `${count} more`,
  writing: (who, count) => `${who} ${count === 1 ? "is" : "are"} writing`,
  nobody: "Nobody else has this open",
  title: "Also here",
  reading: "Reading",
  writes: "Writing",
  away: "Away",
  since: "Came",
  goTo: (part) => `Go to ${part}`,
  began: (name, part) => `${name} is writing in ${part}`,
  here: (who, count) => `${who} ${count === 1 ? "is" : "are"} here`,
};

export interface RecordViewersOwnProps {
  /** Who has the record open now. Default `[]`. */
  viewers?: readonly Viewer[] | undefined;
  /** The reader's own id, which is never listed. Default: none. */
  self?: string | undefined;
  /** The names of the parts, by their id. Default: none. */
  parts?: Readonly<Record<string, string>> | undefined;
  /** Goes to where somebody is. Without it there is no button. Default: none. */
  onGoTo?: ((part: string, viewer: Viewer) => void) | undefined;
  /** How many faces are drawn. Default `4`. */
  max?: number | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Says who begins to write in the reader's own part, once in ten seconds. Default `false`. */
  announce?: boolean | undefined;
  /** Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server. Default: none. */
  now?: RelativeTimeProps["now"] | undefined;
  /** Its words, for another language. Default: English. */
  labels?: Partial<RecordViewersLabels> | undefined;
}

export type RecordViewersProps = RecordViewersOwnProps &
  Omit<PartProps<"div">, keyof RecordViewersOwnProps>;

interface Around {
  /** Everybody else, somebody in two tabs twice, in the order in which they came. */
  others: readonly Viewer[];
  locale: Intl.LocalesArgument;
  words: RecordViewersLabels;
  size: "sm" | "md" | "lg";
}

const Context = createContext<Around | null>(null);

const faces = { sm: "xs", md: "sm", lg: "md" } as const;

/**
 * In the order they came: a new one goes to the end, and whoever stays keeps the place. So does who
 * comes back, or the faces would jump each time that a connection breaks for a moment.
 */
function useArrivalOrder(viewers: readonly Viewer[]): Viewer[] {
  const [order, setOrder] = useState<readonly string[]>([]);
  const known = new Set(order);
  for (const { id } of viewers) known.add(id);
  if (known.size > order.length) setOrder([...known]);
  return inOrder(viewers, [...known]);
}

function listOf(names: readonly string[], locale: Intl.LocalesArgument): string {
  return new Intl.ListFormat(locale).format(names);
}

/** At most two names, and then how many more. */
function namesOf(people: readonly Viewer[], around: Pick<Around, "locale" | "words">): string {
  const names = people.map(({ name }) => name);
  const shown =
    names.length > 3 ? [...names.slice(0, 2), around.words.more(names.length - 2)] : names;
  return listOf(shown, around.locale);
}

function sentence(
  people: readonly Viewer[],
  say: (who: string, count: number) => string,
  around: Pick<Around, "locale" | "words">,
): string {
  const writers = people.filter(isWriting);
  const first = say(namesOf(people, around), people.length);
  return writers.length > 0
    ? `${first}, ${around.words.writing(namesOf(writers, around), writers.length)}`
    : first;
}

function Face({
  name,
  src,
  idle,
  writing,
  size,
}: {
  name: string;
  src: string | undefined;
  idle: boolean;
  writing: boolean;
  size: "sm" | "md" | "lg";
}) {
  return (
    <span
      data-slot="record-viewers-face"
      data-idle={idle || undefined}
      data-writing={writing || undefined}
      className={cn(
        "relative inline-flex shrink-0",
        // Not by opacity, which takes the initials under their contrast.
        idle &&
          "grayscale [&_[data-slot=avatar]]:outline-1 [&_[data-slot=avatar]]:outline-muted-foreground [&_[data-slot=avatar]]:outline-dashed [&_img]:opacity-60",
      )}
    >
      <Avatar size={faces[size]}>
        {src && <AvatarImage src={src} alt="" />}
        <AvatarFallback>{initialsOf(name)}</AvatarFallback>
      </Avatar>
      {writing && (
        <span
          data-slot="record-viewers-writing"
          className="absolute -end-1 -bottom-1 flex size-3.5 items-center justify-center rounded-full border border-border bg-background"
        >
          <PencilIcon
            data-slot="record-viewers-pen"
            aria-hidden="true"
            className="size-2.5 rtl:-scale-x-100"
          />
        </span>
      )}
    </span>
  );
}

function Faces({
  people,
  max,
  size,
  locale,
}: {
  people: readonly Viewer[];
  max: number;
  size: "sm" | "md" | "lg";
  locale: Intl.LocalesArgument;
}) {
  return (
    <span aria-hidden="true" data-slot="record-viewers-faces" className="flex items-center gap-1">
      {people.slice(0, max).map((viewer) => (
        <Face
          key={viewer.id}
          name={viewer.name}
          src={viewer.src}
          idle={Boolean(viewer.idle)}
          writing={isWriting(viewer)}
          size={size}
        />
      ))}
      {people.length > max && (
        <span data-slot="record-viewers-rest" dir="ltr" className="text-muted-foreground text-xs">
          {new Intl.NumberFormat(locale, { signDisplay: "always" }).format(people.length - max)}
        </span>
      )}
    </span>
  );
}

interface ListProps {
  people: readonly Viewer[];
  parts: Readonly<Record<string, string>>;
  onGoTo: ((viewer: Viewer) => void) | undefined;
  around: Around;
  now: RelativeTimeProps["now"];
}

/** Its own root, as it stands in a portal: what had the focus here may go with a person. */
function ViewerList({ people, parts, onGoTo, around, now }: ListProps) {
  const root = useRef<HTMLDivElement>(null);
  const { words, locale } = around;
  useFocusHandover(
    root,
    people.map(({ id, part }) => `${id}:${part}`).join(" "),
    () => root.current,
  );
  return (
    <div
      ref={root}
      tabIndex={-1}
      data-slot="record-viewers-list"
      className="flex min-w-0 flex-col gap-3 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
    >
      <PopoverTitle>{people.length > 0 ? words.title : words.nobody}</PopoverTitle>
      {people.length > 0 && (
        <ul data-slot="record-viewers-entries" className="m-0 flex list-none flex-col gap-3 p-0">
          {people.map((viewer) => {
            const part = partOf(parts, viewer.part);
            const came = cameAt(viewer.since);
            return (
              <li
                key={viewer.id}
                data-slot="record-viewers-item"
                data-idle={viewer.idle || undefined}
                className="flex min-w-0 items-start gap-2"
              >
                <Face
                  name={viewer.name}
                  src={viewer.src}
                  idle={Boolean(viewer.idle)}
                  writing={isWriting(viewer)}
                  size={around.size}
                />
                <span
                  data-slot="record-viewers-entry"
                  className="flex min-w-0 flex-1 flex-col text-sm"
                >
                  <bdi data-slot="record-viewers-name" className="wrap-anywhere font-medium">
                    {viewer.name}
                  </bdi>
                  <span
                    data-slot="record-viewers-about"
                    className="wrap-anywhere text-muted-foreground text-xs"
                  >
                    {[
                      viewer.idle ? words.away : isWriting(viewer) ? words.writes : words.reading,
                      part,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    {came !== null && (
                      <>
                        {" · "}
                        {words.since} <RelativeTime value={came} locale={locale} now={now} />
                      </>
                    )}
                  </span>
                  {onGoTo && part !== undefined && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1 h-auto min-h-7 self-start whitespace-normal py-1"
                      onClick={() => onGoTo(viewer)}
                    >
                      {words.goTo(part)}
                    </Button>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Says who begins to write in one of the reader's parts: one in ten seconds at the most. */
function useWritingNews(
  others: readonly Viewer[],
  own: readonly (string | undefined)[],
  say: (viewer: Viewer) => void,
): void {
  const [news] = useState(writingNews<Viewer>);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [, askAgain] = useState(0);
  const ask = useStableCallback(() => {
    clearTimeout(timer.current);
    const { tell, again } = news(
      others,
      (part) => part !== undefined && own.includes(part),
      Date.now(),
    );
    if (tell) say(tell);
    if (again) timer.current = setTimeout(askAgain, again, (last: number) => last + 1);
  });
  useEffect(() => ask());
  useEffect(() => () => clearTimeout(timer.current), []);
}

/**
 * Who has this record open now, as faces. A press opens the list: who, in which part, reading or
 * writing, and since when. It has no connection of its own: the app says who is there.
 */
export const RecordViewers = forwardRef<HTMLElement, RecordViewersProps>(function RecordViewers(
  {
    viewers = [],
    self,
    parts = {},
    onGoTo,
    max = 4,
    size = "md",
    announce = false,
    locale: ownLocale,
    now,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const words = { ...english, ...labels };
  const locale = useFormatLocale(ownLocale);
  const others = useArrivalOrder(viewers.filter(({ id }) => id !== self));
  const people = peopleOf(others);
  const around: Around = { others, locale, words, size };

  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // The button stays while it has the focus or its list is open, also when everybody has gone.
  const [held, setHeld] = useState(false);
  const went = useRef(false);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  const shows = people.length > 0 || open || held;

  const { announce: speak, region } = useAnnounce();
  const own = viewers.filter(({ id }) => id === self).map(({ part }) => part);
  useWritingNews(others, own, (writer) => {
    const name = partOf(parts, writer.part);
    if (name !== undefined) speak(words.began(writer.name, name));
  });

  const element = usePart(
    "div",
    "record-viewers",
    cn("min-w-0", children ? "flex flex-col items-start gap-3" : "inline-flex"),
    {
      ...props,
      children: (
        <>
          {shows && (
            <Popover
              open={open}
              onOpenChange={(next) => {
                setOpen(next);
                went.current = false;
                if (!next) setHeld(true);
              }}
            >
              {/* The button lies over the faces: their initials are no part of its name. */}
              <span
                data-slot="record-viewers-summary"
                className="relative inline-flex min-h-6 min-w-6 items-center p-0.5"
              >
                <Faces people={people} max={max} size={size} locale={locale} />
                {people.length === 0 && (
                  <span
                    data-slot="record-viewers-nobody"
                    aria-hidden="true"
                    className="px-2 text-muted-foreground text-xs"
                  >
                    {words.nobody}
                  </span>
                )}
                <PopoverTrigger
                  ref={button}
                  data-slot="record-viewers-trigger"
                  suppressHydrationWarning
                  aria-label={
                    people.length > 0 ? sentence(people, words.open, around) : words.nobody
                  }
                  onFocus={() => setHeld(true)}
                  // Not when only the window has lost the focus.
                  onBlur={(event) => setHeld(event.target === document.activeElement)}
                  className="absolute inset-0 cursor-(--glowyx-cursor-action,pointer) rounded-full focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
                />
              </span>
              <PopoverContent
                size="sm"
                finalFocus={() => {
                  // Asked as the focus is about to come back, which it does before any timer runs:
                  // by then the button has it, or won't get it.
                  clearTimeout(settle.current);
                  settle.current = setTimeout(() => {
                    if (button.current !== document.activeElement) setHeld(false);
                  });
                  // The app may have moved it to the part, and there it stays.
                  const active = document.activeElement;
                  const moved =
                    went.current && active !== document.body && !active?.closest("[role=dialog]");
                  return !moved;
                }}
              >
                <ViewerList
                  people={people}
                  parts={parts}
                  around={around}
                  now={now}
                  onGoTo={
                    onGoTo &&
                    ((viewer) => {
                      went.current = true;
                      onGoTo(viewer.part as string, viewer);
                      setOpen(false);
                    })
                  }
                />
              </PopoverContent>
            </Popover>
          )}
          {announce && region}
          {children}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size },
  );
  const context = <Context.Provider value={around}>{element}</Context.Provider>;
  return shows || children ? context : null;
});

export interface RecordViewersHereProps
  extends Pick<RecordViewersOwnProps, "viewers" | "self" | "size" | "locale" | "labels">,
    Omit<PartProps<"span">, keyof RecordViewersOwnProps | "part"> {
  /** The part it stands beside. */
  part: string;
}

/** Stands beside a part's heading and shows who is in it. */
export const RecordViewersHere = forwardRef<HTMLSpanElement, RecordViewersHereProps>(
  function RecordViewersHere(
    { part, viewers, self, size: ownSize, locale: ownLocale, labels, ...props },
    ref,
  ) {
    const around = useContext(Context);
    const words = { ...english, ...around?.words, ...labels };
    const given = useFormatLocale(ownLocale);
    const locale = ownLocale ? given : (around?.locale ?? given);
    const all = viewers ? viewers.filter(({ id }) => id !== self) : (around?.others ?? []);
    const people = peopleOf(all.filter((viewer) => viewer.part === part));
    const size = ownSize ?? around?.size ?? "sm";
    const element = usePart(
      "span",
      "record-viewers-here",
      "inline-flex min-w-0 items-center gap-1",
      {
        ...props,
        children: (
          <>
            <Faces people={people} max={3} size={size} locale={locale} />
            <span data-slot="record-viewers-here-text" className="sr-only" suppressHydrationWarning>
              {people.length > 0 && sentence(people, words.here, { locale, words })}
            </span>
          </>
        ) as ReactNode,
      },
      ref as ForwardedRef<HTMLElement>,
    );
    return people.length > 0 ? element : null;
  },
);
