import { forwardRef } from "react";
import { initialsOf } from "../../lib/avatar-initials.js";
import { sampleNow } from "../../lib/sample-series.js";
import { epochOf, type InstantLike } from "../../lib/time-zone.js";
import type { PresenceStatus } from "./presence.js";
import {
  PersonLine,
  type PersonLineOwnProps,
  type PersonLineProps,
  type SamplePerson,
  samplePeople,
} from "./sample-people.js";

/**
 * The people of Sample People as chats, feeds and calls show them: with a handle, a few words about
 * them and whether they are there. It is a file of its own, so that an app without social screens
 * doesn't carry it. No "use client": a server can read the lists. An app that brings its own people
 * keeps SocialPersonLine and drops the rest.
 *
 * In a sentence, set a name off from the words round it. One in Arabic script would turn them round:
 *
 * @example
 * <p>
 *   <bdi lang={person.lang}>{person.name}</bdi>, 3 others and you
 * </p>
 */

export interface SocialPerson extends SamplePerson {
  /** The short name people are mentioned by, without the "@". */
  handle: string;
  /** One or two sentences of their own. */
  about: string;
  /** Whether they are there. Left out for somebody who doesn't show it, which isn't "offline". */
  presence?: PresenceStatus | undefined;
}

type Row = readonly [handle: string, about: string, presence?: PresenceStatus];

// Uneven on purpose, too: two words about one, over a hundred letters about another, and four who
// don't show whether they are there.
const rows = {
  "ada-berg": ["adaberg", "Keeps projects on the road. On Sundays it's bicycles.", "online"],
  "tendai-muroyi": [
    "tendaim",
    "Builds things that run at night. Films the sky while they do.",
    "online",
  ],
  "wilhelmina-rautenbach-oosterhuizen": [
    "willarauten",
    "Oak, ash and larch, and the people who grow them. I answer letters sooner than messages.",
    "offline",
  ],
  "layla-haddadin": ["laylahaddadin", "Editor. I take out the word you liked best.", "online"],
  "bo-ek": ["boek", "Light switches."],
  "priyanka-venkataraghavan": [
    "priyankav",
    "Asks what it is for. Runs slowly, reads quickly.",
    "busy",
  ],
  lestariningsih: ["lestari", "Listens for a living.", "away"],
  "kwabena-asiedu": [
    "kwabenabuilds",
    "On site by seven. Weather, concrete and tea, in that order.",
    "offline",
  ],
  "linh-dang": ["linhdang", "Short sentences. Long walks.", "online"],
  "rosalind-pickersgill": [
    "rosalindp",
    "Knows where the key is. Fourteen years of plants on the same windowsill, and the first of them is still alive.",
    "online",
  ],
  "mateus-queirolo": [
    "mateusq",
    "Finds the one thing that breaks. Usually on a Friday.",
    "offline",
  ],
  "haruka-minamide": ["harukadraws", "Draws birds, boats, and people who wait for both.", "away"],
  "tomasz-wierzbowski": ["tomaszw", "Chairs, mostly. Mends before making new ones.", "offline"],
  "ingrid-solheimsnes": ["ingridsol", "Grew up by a fjord, and still swims before work.", "online"],
  "chidi-okwuosa": ["chidiok", "Talks to strangers for a living, and to the rest for fun.", "busy"],
  "elena-marchettini": ["elenaplans", "Plans kitchens. Cooks in a very small one."],
  "yusuf-karabagli": ["yusufkarabagli", "Water goes where it's told. Photos of old taps.", "away"],
  "amelie-duchesnay": ["ameliedu", "Posters and maps. Still looking for the right blue.", "online"],
  "hemi-paraone": [
    "hemip",
    "Gets it there. Fishes when there is nothing to get anywhere.",
    "offline",
  ],
  "marisol-ibarguren": ["marisoli", "Weddings, street parties and one regatta a year."],
  "danylo-verbytskyi": ["danylov", "Have you tried the backup? Bread on Saturdays.", "online"],
  "losa-tuifagalele": ["losat", "Happy to help. Choir on Wednesdays.", "busy"],
  "oisin-garrihy": ["oisin", "New here. Ask me again next week.", "online"],
  "grace-nabwire": ["gracen", "Night shifts, crosswords and a very old camera."],
} as const satisfies Record<string, Row>;

type PersonId = keyof typeof rows;

/** Writes the name as at home, so that every social screen meets one that runs from right to left. */
const inOwnScript: PersonId = "layla-haddadin";

/** The same people in the same order. The first one is the reader. */
export const socialPeople: readonly SocialPerson[] = samplePeople.map((person) => {
  const row: Row | undefined = rows[person.id as PersonId];
  if (!row)
    throw new Error(`Sample People: additions has no row for ${JSON.stringify(person.id)}.`);
  const [handle, about, presence] = row;
  const { nativeName: name, nativeLang: lang } = person;
  return {
    ...person,
    ...(person.id === inOwnScript &&
      name && { name, lang, initials: initialsOf(name), nativeName: undefined }),
    ...{ handle, about, presence },
  };
});

const byId = new Map(socialPeople.map((person) => [person.id, person]));

/** The person with this id, or nothing for an account that is gone: SocialPersonLine has words for that. */
export function socialPersonById(id: string | null | undefined): SocialPerson | undefined {
  return id == null ? undefined : byId.get(id);
}

export interface SampleGroup {
  id: string;
  name: string;
  about: string;
  /** The ids of people in `socialPeople`. */
  memberIds: readonly string[];
}

/** Six, of two people up to twelve. The reader is in three of them. */
export const sampleGroups: readonly SampleGroup[] = [
  {
    id: "sunday-riders",
    name: "Sunday Riders",
    about: "A slow ride every Sunday at nine. We wait for everybody.",
    memberIds: [
      "ada-berg",
      "kwabena-asiedu",
      "bo-ek",
      "ingrid-solheimsnes",
      "yusuf-karabagli",
      "oisin-garrihy",
    ],
  },
  {
    id: "photo-walk",
    name: "Photo Walk",
    about: "One theme a month, one picture each.",
    memberIds: [
      "tendai-muroyi",
      "grace-nabwire",
      "yusuf-karabagli",
      "amelie-duchesnay",
      "haruka-minamide",
    ],
  },
  {
    id: "slow-book-club",
    name: "Slow Book Club",
    about: "Eight weeks for each book. Nobody is behind.",
    memberIds: [
      "layla-haddadin",
      "ada-berg",
      "linh-dang",
      "priyanka-venkataraghavan",
      "mateus-queirolo",
      "rosalind-pickersgill",
      "lestariningsih",
      "wilhelmina-rautenbach-oosterhuizen",
      "marisol-ibarguren",
      "danylo-verbytskyi",
      "hemi-paraone",
      "elena-marchettini",
    ],
  },
  {
    id: "wednesday-choir",
    name: "Wednesday Choir",
    about: "We sing at half past six, in the old fire station.",
    memberIds: ["losa-tuifagalele", "hemi-paraone", "lestariningsih", "grace-nabwire"],
  },
  {
    id: "footbridge",
    name: "Friends of the Footbridge at Lower Mill and Its Lanterns",
    about: "Who paints when, and who has the ladder.",
    memberIds: ["rosalind-pickersgill", "ada-berg", "tomasz-wierzbowski"],
  },
  {
    id: "chess-by-post",
    name: "Chess by Post",
    about: "One move a day.",
    memberIds: ["chidi-okwuosa", "danylo-verbytskyi"],
  },
  // Somebody who isn't in the list is a mistake here, and not a blank circle on a screen.
] satisfies readonly (SampleGroup & { memberIds: readonly PersonId[] })[];

export interface SampleTimeBack {
  days?: number | undefined;
  hours?: number | undefined;
  minutes?: number | undefined;
}

/**
 * The moment that long ago, as an ISO text: `sampleTimeBefore({ minutes: 5 })` is
 * "2026-06-18T10:25:00Z". It never asks the clock, so that server and browser write the same words,
 * and a day has 24 hours, also when the clocks change. Data files count from `sampleNow`, and a
 * template hands on the same moment as `now`. An app leaves that out and gets the visitor's clock.
 */
export function sampleTimeBefore(
  { days = 0, hours = 0, minutes = 0 }: SampleTimeBack,
  now: InstantLike = sampleNow,
): string {
  const back = ((days * 24 + hours) * 60 + minutes) * 60_000;
  return `${new Date(epochOf(now) - back).toISOString().slice(0, 19)}Z`;
}

export interface SocialPersonLineOwnProps extends Omit<PersonLineOwnProps, "person" | "detail"> {
  /** Whom to show. Only the name is needed. `null` or nothing is somebody whose account is gone. */
  person: (Pick<SocialPerson, "name"> & Partial<SocialPerson>) | null | undefined;
  /** What stands on a second line. Default: nothing, and there is one line. */
  detail?: PersonLineOwnProps["detail"] | "handle" | undefined;
}

export type SocialPersonLineProps = SocialPersonLineOwnProps &
  Omit<PersonLineProps, keyof SocialPersonLineOwnProps>;

/** A person's avatar with the name beside it, as PersonLine, and with "@adaberg" below it on request. */
export const SocialPersonLine = forwardRef<HTMLSpanElement, SocialPersonLineProps>(
  function SocialPersonLine({ person, detail, ...props }, ref) {
    if (detail !== "handle") return <PersonLine ref={ref} {...{ person, detail }} {...props} />;
    // PersonLine knows no handles. Here one stands in the place of the team.
    const team = person?.handle ? `@${person.handle}` : "";
    return <PersonLine ref={ref} person={person && { ...person, team }} detail="team" {...props} />;
  },
);
