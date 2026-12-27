"use client";

import { cn } from "cn";
import {
  HelpCircleIcon,
  MinusIcon,
  PlusIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  TriangleAlertIcon,
} from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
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
import { buyingGroupWords } from "../../lib/buying-group-words.js";
import { safeUrl } from "../../lib/safe-url.js";
import type { InstantLike, TimeZoneId } from "../../lib/time-zone.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";
import { RelativeTime } from "./relative-time.js";

export type BuyingStance = "for" | "neutral" | "against" | "unknown";

export interface BuyingPart {
  id: string;
  label: string;
  /** Whether somebody has to have this part; who is missing is said. */
  needed?: boolean | undefined;
}

export interface BuyingPerson {
  /** Somebody with two parts stands twice, with one id. */
  id: string;
  name: string;
  src?: string | undefined;
  title?: string | undefined;
  /** The id of a part. */
  part: string;
  stance: BuyingStance;
  /** Who of us knows them, and how well. */
  tie?: { with: string; strength: "strong" | "some" | "none"; last?: InstantLike } | undefined;
  href?: string | undefined;
}

export interface BuyingPatch {
  part?: string | undefined;
  stance?: BuyingStance | undefined;
}

export interface BuyingGroupLabels {
  /** The words of the four stances. */
  for: string;
  neutral: string;
  against: string;
  unknown: string;
  /** The names of the selects: "Stance of Ana Ruiz". */
  stanceOf: (name: string) => string;
  partOf: (name: string) => string;
  /** A needed part that nobody has: "Nobody known who pays". */
  nobody: (part: string) => string;
  /** The button for it: "Add somebody who pays". */
  add: (part: string) => string;
  /** Above the list view. Default "Missing". */
  missing: string;
  /** The heading of people whose part isn't in `parts`. */
  other: string;
  /** "Knows Lin well", "Knows Lin a little". */
  strong: (name: string) => string;
  some: (name: string) => string;
  /** Default "Nobody of us knows them". */
  none: string;
  /** Before the time of the last talk. Default "last". */
  last: string;
  /** Said when nobody of a needed part is left, or one has come. */
  found: (part: string) => string;
  /** When a change is refused and no reason comes. */
  failed: string;
}

const stances: readonly BuyingStance[] = ["for", "neutral", "against", "unknown"];
const stanceIcons = {
  for: ThumbsUpIcon,
  neutral: MinusIcon,
  against: ThumbsDownIcon,
  unknown: HelpCircleIcon,
};

export interface BuyingGroupOwnProps {
  /** The people, each with a part and a stance. */
  people: readonly BuyingPerson[];
  /** The parts, in the order of their weight. */
  parts: readonly BuyingPart[];
  /** Changes a part or a stance. A promise shows the new value until it is refused. */
  onChange?: ((id: string, patch: BuyingPatch, row: { part: string }) => unknown) | undefined;
  /** For the button of a needed part that nobody has. Without it there is none. */
  onAdd?: ((part: string) => void) | undefined;
  /** Under their parts, or one list in the order of the parts. Default "parts". */
  view?: "parts" | "list" | undefined;
  /** Which customer this is. Another one, and what was waited for or refused is forgotten. */
  resetKey?: string | number | undefined;
  /** Default "md". */
  size?: "sm" | "md" | undefined;
  /** For dates. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The zone the dates are written in. */
  timeZone?: TimeZoneId | undefined;
  /** What the age of a talk is counted from. Default: the clock. */
  now?: InstantLike | undefined;
  /** The level of the headings of the parts. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The words. Default: English. */
  labels?: Partial<BuyingGroupLabels> | undefined;
}

export type BuyingGroupProps = BuyingGroupOwnProps &
  Omit<PartProps<"div">, keyof BuyingGroupOwnProps | "children">;

type Field = "part" | "stance";
/** Where the focus is: which control, of whom, and how far down. */
interface Place {
  row?: string | undefined;
  person?: string | undefined;
  part: string;
  index: number;
  /** On the button to add somebody: for which part. */
  added?: string | undefined;
}
/** What is on its way, by row and field. */
type Waiting = Record<string, { value: string; turn: number }>;

const rowOf = (person: BuyingPerson, part = person.part) => JSON.stringify([person.id, part]);
const ring =
  "rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

const without = <T,>(record: Record<string, T>, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([one]) => one !== key));

/** The people at a customer who decide together: their parts, their stance and who knows them. */
export const BuyingGroup = forwardRef<HTMLElement, BuyingGroupProps>(function BuyingGroup(
  {
    people,
    parts,
    onChange,
    onAdd,
    view = "parts",
    resetKey,
    size = "md",
    locale: ownLocale,
    timeZone,
    now,
    headingLevel = 3,
    labels: words,
    ...props
  },
  ref,
) {
  const labels = { ...buyingGroupWords, ...words };
  const locale = useFormatLocale(ownLocale);
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const { announce, region } = useAnnounce();
  const [waiting, setWaiting] = useState<Waiting>({});
  const [refused, setRefused] = useState<Record<string, string>>({});
  const turns = useRef(0);
  const latest = useRef<Record<string, number>>({});
  const [seen, setSeen] = useState(resetKey);
  if (seen !== resetKey) {
    setSeen(resetKey);
    setWaiting({});
    setRefused({});
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: what was asked for this key ends
  useEffect(() => {
    latest.current = {};
  }, [resetKey]);
  const Heading = `h${headingLevel}` as "h3";

  const shownValue = (person: BuyingPerson, field: Field) =>
    waiting[`${rowOf(person)}${field}`]?.value ?? person[field];

  async function change(person: BuyingPerson, field: Field, value: string) {
    const row = rowOf(person);
    const at = `${row}${field}`;
    turns.current += 1;
    const turn = turns.current;
    latest.current[at] = turn;
    if (field === "part") moved.current[person.id] = rowOf(person, value);
    setWaiting((all) => ({ ...all, [at]: { value, turn } }));
    setRefused((all) => without(all, at));
    // An older answer says nothing about a newer choice, or about another customer.
    const stale = () => latest.current[at] !== turn;
    try {
      await onChange?.(person.id, { [field]: value }, { part: person.part });
      if (!stale()) setWaiting((all) => without(all, at));
    } catch (error) {
      if (stale()) return;
      const reason =
        (error instanceof Error ? error.message : String(error ?? "")) || labels.failed;
      const said = `${person.name}: ${reason}`;
      setWaiting((all) => without(all, at));
      setRefused((all) => ({ ...all, [at]: said }));
      announce(said);
    }
  }

  // Where the focus is, so that it can be given to what takes its place.
  const at = useRef<Place | null>(null);
  /** The row that somebody's part was changed to last. */
  const moved = useRef<Record<string, string>>({});
  const known = new Set(parts.map((part) => part.id));
  const groups = [
    ...parts.map((part) => ({
      ...part,
      people: people.filter((person) => shownValue(person, "part") === part.id),
    })),
    {
      id: "",
      label: labels.other,
      needed: false,
      people: people.filter((person) => !known.has(shownValue(person, "part"))),
    },
  ];
  const missing = groups.filter((group) => group.needed && group.people.length === 0);
  const inOrder = groups.flatMap((group) => group.people);

  useFocusHandover(root, {}, () => {
    const element = root.current;
    const last = at.current;
    if (!element || !last) return null;
    const rows = [...element.querySelectorAll<HTMLElement>("[data-slot=buying-group-person]")];
    // Somebody may stand here twice, once for each part.
    const came = people.find((person) => person.part === last.added);
    const find = (key: string | undefined) => rows.find((row) => row.dataset.row === key);
    const same =
      find(came ? rowOf(came) : last.row) ??
      find(moved.current[last.person ?? ""]) ??
      rows.find((row) => row.dataset.person === last.person);
    const row = same ?? rows[Math.min(last.index, rows.length - 1)];
    return (
      (same && row?.querySelector<HTMLElement>(`[data-part="${last.part}"]`)) ||
      row?.querySelector<HTMLElement>("[data-part=name]") ||
      element
    );
  });

  // A needed part that lost its last person, or got its first, is said; what is drawn first isn't, nor
  // what is still on its way.
  const gone = JSON.stringify(
    parts
      .filter((part) => part.needed && !people.some((person) => person.part === part.id))
      .map((part) => part.id),
  );
  const before = useRef({ gone, resetKey });
  const tell = useStableCallback(() => {
    const last = JSON.parse(before.current.gone) as string[];
    const next = JSON.parse(gone) as string[];
    if (before.current.resetKey === resetKey) {
      const lost = next.find((one) => !last.includes(one));
      const got = last.find((one) => !next.includes(one));
      const label = (one: string) => parts.find((part) => part.id === one)?.label ?? one;
      if (lost !== undefined) announce(labels.nobody(label(lost)));
      else if (got !== undefined) announce(labels.found(label(got)));
    }
    before.current = { gone, resetKey };
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: told when what is missing changes
  useEffect(tell, [gone, resetKey, tell]);

  const row = (person: BuyingPerson): ReactNode => {
    const key = rowOf(person);
    const index = inOrder.indexOf(person);
    const address = safeUrl(person.href)?.href;
    const stance = shownValue(person, "stance") as BuyingStance;
    const Icon = stanceIcons[stance] ?? HelpCircleIcon;
    const about = `${id}-${index}`;
    const focus = (part: string) => () => {
      at.current = { row: key, person: person.id, part, index };
    };
    const tie = person.tie;
    const said = [refused[`${key}part`], refused[`${key}stance`]].filter(Boolean);
    return (
      <li
        key={key}
        data-slot="buying-group-person"
        data-row={key}
        data-person={person.id}
        data-stance={stance}
        className="flex min-w-0 flex-col gap-2 rounded-lg border border-border p-3"
      >
        <div data-slot="buying-group-line" className="flex min-w-0 items-start gap-2">
          <Avatar aria-hidden="true" className="size-8 shrink-0">
            {person.src ? <AvatarImage src={person.src} alt="" /> : null}
            <AvatarFallback>{initialsOf(person.name)}</AvatarFallback>
          </Avatar>
          <div data-slot="buying-group-line" className="flex min-w-0 flex-auto flex-col">
            {/* biome-ignore lint/a11y/noStaticElementInteractions: notes where the focus is */}
            <span
              data-slot="buying-group-text"
              id={about}
              data-part="name"
              tabIndex={-1}
              onFocus={(event) => event.target === event.currentTarget && focus("name")()}
              className={cn("font-medium wrap-anywhere", ring)}
            >
              {address ? (
                <a
                  data-slot="buying-group-link"
                  href={address}
                  className="underline underline-offset-4 hover:text-primary"
                  data-part="link"
                  onFocus={focus("link")}
                >
                  <bdi>{person.name}</bdi>
                </a>
              ) : (
                <bdi>{person.name}</bdi>
              )}
            </span>
            {person.title !== undefined && (
              <span data-slot="buying-group-text" className="text-muted-foreground wrap-anywhere">
                <bdi>{person.title}</bdi>
              </span>
            )}
            <span data-slot="buying-group-tie" className="text-muted-foreground wrap-anywhere">
              {!tie || tie.strength === "none" ? (
                labels.none
              ) : (
                // One run of its own, or the parts change places from right to left.
                <bdi>
                  {labels[tie.strength](tie.with)}
                  {tie.last !== undefined && (
                    <>
                      {" · "}
                      {labels.last}{" "}
                      <RelativeTime
                        value={tie.last}
                        locale={locale}
                        timeZone={timeZone}
                        now={now}
                      />
                    </>
                  )}
                </bdi>
              )}
            </span>
          </div>
          <Badge variant="outline" data-slot="buying-group-stance" className="shrink-0">
            <Icon aria-hidden="true" />
            {labels[stance] ?? labels.unknown}
          </Badge>
        </div>
        {onChange && (
          <div data-slot="buying-group-line" className="flex flex-wrap gap-2">
            <NativeSelect
              size="sm"
              aria-label={labels.stanceOf(person.name)}
              data-part="stance"
              onFocus={focus("stance")}
              value={stance}
              aria-busy={waiting[`${key}stance`] !== undefined || undefined}
              onChange={(event) => void change(person, "stance", event.target.value)}
              className="w-auto max-w-full"
            >
              {stances.map((one) => (
                <NativeSelectOption key={one} value={one}>
                  {labels[one]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              size="sm"
              aria-label={labels.partOf(person.name)}
              data-part="part"
              onFocus={focus("part")}
              value={String(shownValue(person, "part"))}
              aria-busy={waiting[`${key}part`] !== undefined || undefined}
              onChange={(event) => void change(person, "part", event.target.value)}
              className="w-auto max-w-full"
            >
              {!known.has(String(shownValue(person, "part"))) && (
                <NativeSelectOption value={String(shownValue(person, "part"))}>
                  {labels.other}
                </NativeSelectOption>
              )}
              {parts.map((part) => (
                <NativeSelectOption key={part.id} value={part.id}>
                  {part.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        )}
        {said.map((text) => (
          <p key={text} data-slot="buying-group-refused" className="wrap-anywhere">
            {text}
          </p>
        ))}
      </li>
    );
  };

  const missingNote = (part: BuyingPart) => (
    <div
      key={part.id}
      data-slot="buying-group-missing"
      className="flex flex-wrap items-center gap-2 rounded-lg border-2 border-warning border-dashed p-3"
    >
      <TriangleAlertIcon
        data-slot="buying-group-icon"
        aria-hidden="true"
        className="size-4 shrink-0"
      />
      <span data-slot="buying-group-text" className="min-w-0 flex-auto wrap-anywhere">
        {labels.nobody(part.label)}
      </span>
      {onAdd && (
        <Button
          size="sm"
          variant="outline"
          onFocus={() => {
            at.current = { part: "name", index: 0, added: part.id };
          }}
          onClick={() => onAdd(part.id)}
        >
          <PlusIcon aria-hidden="true" />
          {labels.add(part.label)}
        </Button>
      )}
    </div>
  );

  return usePart(
    "div",
    "buying-group",
    cn("flex min-w-0 flex-col gap-4", ring, size === "sm" ? "text-xs" : "text-sm"),
    {
      ...props,
      children: (
        <>
          {view === "list" ? (
            <>
              {missing.length > 0 && (
                <div data-slot="buying-group-line" className="flex flex-col gap-2">
                  <Heading data-slot="buying-group-heading" className="font-medium">
                    {labels.missing}
                  </Heading>
                  {missing.map(missingNote)}
                </div>
              )}
              <ul data-slot="buying-group-list" className="flex flex-col gap-2">
                {inOrder.map(row)}
              </ul>
            </>
          ) : (
            groups
              .filter((group) => group.needed || group.people.length > 0)
              .map((group, place) => (
                <div key={group.id} data-slot="buying-group-part" className="flex flex-col gap-2">
                  <Heading
                    data-slot="buying-group-heading"
                    id={`${id}-part-${place}`}
                    className="font-medium wrap-anywhere"
                  >
                    {group.label}
                  </Heading>
                  {group.people.length === 0 ? (
                    missingNote(group)
                  ) : (
                    <ul
                      data-slot="buying-group-list"
                      aria-labelledby={`${id}-part-${place}`}
                      className="flex flex-col gap-2"
                    >
                      {group.people.map(row)}
                    </ul>
                  )}
                </div>
              ))
          )}
          {region}
        </>
      ),
    },
    useMergedRefs(root, ref) as ForwardedRef<HTMLElement>,
    { "data-view": view, "data-size": size, tabIndex: -1 },
  );
});
