"use client";

import { cn } from "cn";
import { ChevronRightIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import {
  type PickerGroup,
  PickerList,
  type PickerListLabels,
  type PickerListProps,
  type PickerRow,
  pickerListLabels,
  WITHIN,
} from "../../lib/people-picker-list.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Badge } from "./badge.js";

export interface PickerPerson {
  id: string;
  name: string;
  /** The picture. */
  src?: string | undefined;
  role?: string | undefined;
  /** From outside the organisation. */
  guest?: boolean | undefined;
  /** Away, until a day such as `"2027-05-03"`. */
  away?: { until?: string | undefined } | boolean | undefined;
  /** The people in it, which makes this a team. */
  members?: readonly PickerPerson[] | undefined;
}

export interface PeoplePickerLabels extends PickerListLabels {
  /** The row that chooses oneself, to the eye. Default `"Me"`. */
  me: string;
  /** What that row is called. Default `"Me, Ana Silva"`. */
  meName: (name: string) => string;
  /** The heading over `recent`. Default `"Chosen lately"`. */
  lately: string;
  /** The heading over the rest, below those. Default `"Everyone"`. */
  everyone: string;
  /** Default `"Away until 3 May"`, or `"Away"`. */
  away: (day: string | undefined) => string;
  /** The badge of somebody from outside. Default `"Guest"`. */
  guest: string;
  /** Below the field once a guest is chosen, or a team with one. Default `"Guests are from outside your organization."` */
  guestNote: string;
  /** How many are in a team. Default `"4 people"`. */
  members: (count: number) => string;
  /** After a member who is chosen along with their team. Default `"in Design"`. */
  inTeam: (team: string) => string;
  /** Said of a team that is open, and part of its name. Default `"open"`. */
  teamOpen: string;
  /** Of one that is closed. Default `"closed"`. */
  teamClosed: string;
  /** What a row is called. Default `"Ana Silva, Designer, away until 3 May, guest"`. */
  option: (parts: {
    name: string;
    role: string | undefined;
    away: string | undefined;
    /** The word on the badge. */
    guest: string | undefined;
    members: string | undefined;
    /** `teamOpen` or `teamClosed`, for a team that opens. */
    state: string | undefined;
  }) => string;
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

const english: PeoplePickerLabels = {
  ...pickerListLabels,
  empty: "Nobody found",
  me: "Me",
  meName: (name) => `Me, ${name}`,
  lately: "Chosen lately",
  everyone: "Everyone",
  away: (day) => (day ? `Away until ${day}` : "Away"),
  guest: "Guest",
  guestNote: "Guests are from outside your organization.",
  members: (count) => `${count} ${count === 1 ? "person" : "people"}`,
  inTeam: (team) => `in ${team}`,
  teamOpen: "open",
  teamClosed: "closed",
  option: ({ name, role, away, guest, members, state }) =>
    [name, role, members, away && lower(away), guest && lower(guest), state]
      .filter(Boolean)
      .join(", "),
};

export interface PeoplePickerDetails {
  /** Those chosen, as `load`, `knownPeople`, `recent` or `self` gave them. */
  people: PickerPerson[];
  reason: "choose" | "remove" | "clear";
  /** Refuses the change. */
  cancel: () => void;
}

type FromList = Pick<
  PickerListProps<PickerPerson>,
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

export interface PeoplePickerOwnProps<Multiple extends boolean | undefined = false>
  extends FromList {
  /** Asks your directory for the people and teams that fit `query`, a page at a time. */
  load: (request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<PickerPerson>>;
  /** People whose ids stand in `value` already, so that their names are there at once. Default none. */
  knownPeople?: readonly PickerPerson[] | undefined;
  /** Whether several can be chosen. Default `false`. */
  multiple?: Multiple | undefined;
  /** The id of who is chosen, `null` for nobody. A list with `multiple`. Default none. */
  value?: (Multiple extends true ? readonly string[] : string | null) | undefined;
  /** Who is chosen to begin with. Default nobody. */
  defaultValue?: (Multiple extends true ? readonly string[] : string | null) | undefined;
  /** Called with the new ids, and with the people in `details`. */
  onValueChange?:
    | ((
        value: Multiple extends true ? string[] : string | null,
        details: PeoplePickerDetails,
      ) => void)
    | undefined;
  /** The one who is using it: a row "Me" chooses them with one press. Default none. */
  self?: PickerPerson | undefined;
  /** Those chosen lately, shown first. The app keeps them. Default none. */
  recent?: readonly PickerPerson[] | undefined;
  /** A team opens into its people (`"open"`), is taken whole (`"whole"`), or both. Default `"both"`. */
  teams?: "open" | "whole" | "both" | undefined;
  /** How many can be chosen at most. Default no limit. */
  max?: number | undefined;
  /** The language of the days. Default the browser's. */
  locale?: string | undefined;
  /** The words, in English unless you give others. Default English. */
  labels?: Partial<PeoplePickerLabels> | undefined;
}

export type PeoplePickerProps<Multiple extends boolean | undefined = false> =
  PeoplePickerOwnProps<Multiple> &
    Omit<PickerListProps<PickerPerson>, keyof PeoplePickerOwnProps | InternalProps>;

type InternalProps =
  | "add"
  | "arrange"
  | "below"
  | "chip"
  | "getId"
  | "getText"
  | "knownItems"
  | "onChange"
  | "onRowKey"
  | "onRowPress"
  | "reasonOf"
  | "renderRow"
  | "rowName";

type Chosen = string | null | readonly string[];

interface LooseProps
  extends Omit<PeoplePickerProps, "multiple" | "value" | "defaultValue" | "onValueChange"> {
  multiple?: boolean | undefined;
  value?: Chosen | undefined;
  defaultValue?: Chosen | undefined;
  onValueChange?: ((value: Chosen, details: PeoplePickerDetails) => void) | undefined;
}

/** A row of the list. `team` is the id of the row that it stands in. */
interface PersonRow extends PickerRow<PickerPerson> {
  me?: boolean | undefined;
  team?: string | undefined;
}

const none: readonly PickerPerson[] = [];
const listOf = (value: Chosen): readonly string[] =>
  typeof value === "string" ? [value] : (value ?? []);
const isSame = (a: Chosen, b: Chosen) => JSON.stringify(a) === JSON.stringify(b);
const getId = ({ id }: PickerPerson) => id;
const getText = ({ name }: PickerPerson) => name;
const isFromOutside = ({ guest, members }: PickerPerson): boolean =>
  guest === true || (members?.some(isFromOutside) ?? false);

function dayOf(until: string | undefined, locale: Intl.LocalesArgument): string | undefined {
  const date = new Date(until ?? "");
  if (Number.isNaN(date.getTime())) return undefined;
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(
    date,
  );
}

function Face({ person, size }: { person: PickerPerson; size: "xs" | "sm" }) {
  return (
    // The name stands beside it, and says more than two letters of it.
    <Avatar aria-hidden="true" size={size} shape={person.members ? "square" : "circle"}>
      {person.src !== undefined && <AvatarImage src={person.src} alt="" />}
      <AvatarFallback>{initialsOf(person.name)}</AvatarFallback>
    </Avatar>
  );
}

const Root = forwardRef(function PeoplePicker(
  {
    multiple = false,
    value: valueProp,
    defaultValue,
    onValueChange,
    knownPeople = none,
    self,
    recent = none,
    teams = "both",
    max,
    locale,
    labels,
    ...props
  }: LooseProps,
  forwardedRef: ForwardedRef<HTMLInputElement>,
): ReactElement {
  const words = { ...english, ...labels };
  // The server and the first paint write the same, then the reader's own language.
  const { locale: language } = useDateSettings({ locale });
  const input = useRef<HTMLInputElement>(null);
  const { key, ref } = useFormReset(useMergedRefs(forwardedRef, input));
  const [chosen, setChosen] = useResetValue<Chosen>(key, valueProp, defaultValue ?? null, isSame);
  const value = listOf(chosen);
  const { announce, region } = useAnnounce();

  // Everybody who has come along, so that a chip knows about a guest and a team's people.
  // Not a ref: it is filled and read while drawing, and nothing is drawn again for it.
  const [seen] = useState(() => new Map<string, PickerPerson>());
  const learn = (people: readonly PickerPerson[]) => {
    for (const person of people) {
      seen.set(person.id, person);
      if (person.members) learn(person.members);
    }
  };
  const extra = self ? [self] : none;
  learn(knownPeople);
  learn(recent);
  learn(extra);

  // The ids of rows, since a team may stand in two others.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const canOpen = (person: PickerPerson) => teams !== "whole" && person.members !== undefined;
  const toggle = (id: string, on: boolean) => {
    const team = seen.get(id.slice(id.lastIndexOf(WITHIN) + 1));
    announce(`${team?.name}, ${on ? words.teamOpen : words.teamClosed}`);
    setOpened((before) => {
      const next = new Set(before);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const load = async (request: AsyncOptionsRequest) => {
    const page = await props.load(request);
    learn(page.items);
    return page;
  };

  const rowsOf = (people: readonly PickerPerson[], team?: PersonRow): PersonRow[] =>
    people.flatMap((person) => {
      const row: PersonRow = {
        id: team ? `${team.id}${WITHIN}${person.id}` : person.id,
        item: person,
        level: team ? (team.level ?? 0) + 1 : 0,
        team: team?.id,
      };
      const isOpen = canOpen(person) && opened.has(row.id);
      return [row, ...(isOpen ? rowsOf(person.members ?? none, row) : [])];
    });

  // The member of a chosen team who is chosen too is one person, and counts once.
  const teamOf = new Map<string, string>();
  for (const id of value) {
    const team = seen.get(id);
    for (const member of team?.members ?? none) {
      if (value.includes(member.id)) teamOf.set(member.id, team?.name ?? "");
    }
  }

  const hasGuest = value.some((id) => isFromOutside(seen.get(id) ?? { id, name: id }));
  const isFull = multiple && max !== undefined && value.length - teamOf.size >= max;
  const fullNote = words.full(max ?? 0);
  const before = useRef({ hasGuest, isFull });
  useEffect(() => {
    const was = before.current;
    before.current = { hasGuest, isFull };
    const notes = [hasGuest && !was.hasGuest && words.guestNote, isFull && !was.isFull && fullNote];
    const note = notes.filter(Boolean).join(" ");
    if (note) announce(note);
  }, [hasGuest, isFull, announce, words.guestNote, fullNote]);

  const awayOf = ({ away }: PickerPerson) =>
    away
      ? words.away(dayOf(typeof away === "object" ? away.until : undefined, language))
      : undefined;
  const arrange = (
    people: readonly PickerPerson[],
    query: string,
    atOpening: readonly string[],
  ): PickerGroup<PickerPerson>[] => {
    const all = rowsOf(people);
    if (query !== "") return [{ rows: all }];
    // Gone the next time only: a second press in the same place would take whoever comes after.
    const me =
      self && !atOpening.includes(self.id)
        ? [{ rows: rowsOf([self]).map((row) => ({ ...row, me: true })) }]
        : [];
    if (recent.length === 0) return [...me, { rows: all }];
    return [
      ...me,
      { label: words.lately, rows: rowsOf(recent) },
      { label: words.everyone, rows: all },
    ];
  };

  const rowName = (row: PersonRow) => {
    const person = row.item;
    if (row.me) return words.meName(person.name);
    return words.option({
      name: person.name,
      role: person.role,
      away: awayOf(person),
      guest: person.guest ? words.guest : undefined,
      members: person.members && words.members(person.members.length),
      state: canOpen(person) ? (opened.has(row.id) ? words.teamOpen : words.teamClosed) : undefined,
    });
  };

  const renderRow = (row: PersonRow) => {
    const person = row.item;
    const notes = [
      person.role,
      person.members && words.members(person.members.length),
      awayOf(person),
    ].filter((note) => note !== undefined);
    return (
      <span
        data-slot="people-picker-option"
        // With large text on a phone the words go below the picture.
        className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
      >
        <Face person={person} size="sm" />
        <span
          data-slot="people-picker-text"
          className="flex min-w-0 max-w-full flex-[1_1_5rem] flex-col wrap-anywhere"
        >
          <span data-slot="people-picker-name">
            {row.me && (
              <span data-slot="people-picker-me" className="me-1 font-medium">
                {words.me}
              </span>
            )}
            <bdi>{person.name}</bdi>
          </span>
          {notes.length > 0 && (
            <span data-slot="people-picker-note" className="text-muted-foreground text-xs">
              {notes.map((note, at) => (
                <span data-slot="people-picker-fact" key={note}>
                  {/* Outside of the `bdi`, or it stands at the wrong end from right to left. */}
                  {at > 0 ? " · " : <span className="glowyx sr-only">, </span>}
                  <bdi>{note}</bdi>
                </span>
              ))}
            </span>
          )}
        </span>
        {person.guest && <Badge variant="outline">{words.guest}</Badge>}
        {canOpen(person) && (
          // For a mouse and a finger: Right and Left do the same.
          <span
            aria-hidden="true"
            data-slot="people-picker-twist"
            className="grid size-6 shrink-0 place-items-center text-muted-foreground"
            onClick={(event) => {
              // The rest of the row takes the whole team.
              event.stopPropagation();
              toggle(row.id, !opened.has(row.id));
            }}
          >
            <ChevronRightIcon
              className={cn("glowyx size-4", opened.has(row.id) ? "rotate-90" : "rtl:rotate-180")}
            />
          </span>
        )}
      </span>
    );
  };

  return (
    <PickerList<PickerPerson>
      {...props}
      load={load}
      ref={ref}
      labels={{ ...words, full: () => fullNote }}
      getId={getId}
      getText={getText}
      knownItems={[...seen.values()]}
      arrange={arrange}
      renderRow={renderRow}
      rowName={rowName}
      onRowKey={(key, row: PersonRow) => {
        if (key === "open") {
          if (!canOpen(row.item) || opened.has(row.id)) return false;
          toggle(row.id, true);
          return true;
        }
        const team = opened.has(row.id) ? row.id : row.team;
        if (team === undefined) return false;
        toggle(team, false);
        return true;
      }}
      onRowPress={({ id, item }) => {
        if (teams !== "open" || !item.members) return false;
        toggle(id, !opened.has(id));
        return true;
      }}
      chip={(id) => {
        const person = seen.get(id);
        if (!person) return {};
        const team = teamOf.get(id);
        return {
          media: <Face person={person} size="xs" />,
          text: team === undefined ? undefined : `${person.name}, ${words.inTeam(team)}`,
        };
      }}
      multiple={multiple}
      value={value}
      // Only once it is full, since somebody in a chosen team doesn't count.
      max={isFull ? value.length : undefined}
      onChange={(ids, people, reason, cancel) => {
        const next: Chosen = multiple ? ids : (ids[0] ?? null);
        let isCancelled = false;
        onValueChange?.(next, {
          people,
          reason: reason === "create" ? "choose" : reason,
          cancel: () => {
            isCancelled = true;
            cancel();
          },
        });
        if (!isCancelled) setChosen(next);
      }}
      below={
        <>
          {hasGuest && (
            <p
              data-slot="people-picker-guest-note"
              className="mt-1.5 text-muted-foreground text-sm"
            >
              {words.guestNote}
            </p>
          )}
          {region}
        </>
      }
    />
  );
});

/**
 * Finds colleagues by name, team or role in your directory, shows who is away, and puts oneself in
 * with one press. Its value is ids. `className` styles the field; `ref` and other props go to the input.
 */
export const PeoplePicker = Root as unknown as <Multiple extends boolean | undefined = false>(
  props: PeoplePickerProps<Multiple> & RefAttributes<HTMLInputElement>,
) => ReactElement;
