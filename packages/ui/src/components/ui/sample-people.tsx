import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { initialsOf } from "../../lib/avatar-initials.js";
import type { PlainDate } from "../../lib/date-utils.js";
import { type Hue, hueClasses, hueFor } from "../../lib/text-hue.js";
import type { TimeZoneId } from "../../lib/time-zone.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { Truncate } from "./truncate.js";

/**
 * Twenty-four invented people for the data files of app templates, and the line that shows one. No
 * "use client": a server can read the list. Nobody here is real: the addresses end in example.com,
 * and the telephone numbers come from the ranges that Britain, North America and Australia keep free
 * for films. An app that brings its own people keeps PersonLine and drops the list.
 */

export interface SamplePerson {
  id: string;
  name: string;
  /** One or two letters for the avatar. */
  initials: string;
  role: string;
  team: string;
  email: string;
  phone: string;
  /** The city they work in. */
  place: string;
  timeZone: TimeZoneId;
  /** The first day at work. */
  startedOn: PlainDate;
  /** The last day at work, for somebody who has left. All of the sample people are still there. */
  leftOn?: PlainDate | undefined;
  /** The colour of the avatar. It belongs to the person, so it is the same on every page. */
  tone: 1 | 2 | 3 | 4 | 5 | 6;
  /** The name in the script it is written in at home, when that isn't the Latin one. */
  nativeName?: string | undefined;
  /** The language of `nativeName`, so that it is pronounced and drawn properly. */
  nativeLang?: string | undefined;
  /** The language of `name`, for somebody whose name isn't in Latin letters. None of these people. */
  lang?: string | undefined;
}

const places = {
  Leeds: { timeZone: "Europe/London", phone: "+44 113 496 00" },
  Toronto: { timeZone: "America/Toronto", phone: "+1 416 555 01" },
  Melbourne: { timeZone: "Australia/Melbourne", phone: "+61 3 7010 00" },
} as const;

type Row = [
  id: string,
  name: string,
  role: string,
  team: "Design" | "Engineering" | "Operations" | "Sales" | "Support",
  place: keyof typeof places,
  startedOn: PlainDate,
  native?: { nativeName: string; nativeLang: string },
];

// Uneven on purpose: a name of 34 letters, one of 5, one that is a single word, some with accents,
// two that have another script at home, long and short roles, and somebody who began this week.
const rows: readonly Row[] = [
  ["ada-berg", "Ada Berg", "Project lead", "Operations", "Leeds", "2019-03-04"],
  ["tendai-muroyi", "Tendai Muroyi", "Engineer", "Engineering", "Melbourne", "2021-08-16"],
  [
    "wilhelmina-rautenbach-oosterhuizen",
    "Wilhelmina Rautenbach-Oosterhuizen",
    "Head of materials and long-term suppliers",
    "Operations",
    "Leeds",
    "2015-01-12",
  ],
  [
    "layla-haddadin",
    "Layla Haddadin",
    "Editor",
    "Design",
    "Toronto",
    "2022-05-02",
    { nativeName: "ليلى حدادين", nativeLang: "ar" },
  ],
  ["bo-ek", "Bo Ek", "Electrician", "Engineering", "Leeds", "2023-10-09"],
  [
    "priyanka-venkataraghavan",
    "Priyanka Venkataraghavan",
    "Product manager",
    "Design",
    "Toronto",
    "2020-02-17",
  ],
  ["lestariningsih", "Lestariningsih", "Researcher", "Design", "Melbourne", "2024-01-29"],
  ["kwabena-asiedu", "Kwabena Asiedu", "Site manager", "Operations", "Leeds", "2018-06-11"],
  ["linh-dang", "Linh Đặng", "Content designer", "Design", "Toronto", "2023-03-20"],
  [
    "rosalind-pickersgill",
    "Rosalind Pickersgill",
    "Office manager",
    "Operations",
    "Leeds",
    "2012-09-03",
  ],
  ["mateus-queirolo", "Mateus Queirolo", "Tester", "Engineering", "Toronto", "2025-02-10"],
  [
    "haruka-minamide",
    "Haruka Minamide",
    "Illustrator",
    "Design",
    "Melbourne",
    "2021-11-08",
    { nativeName: "南出 遥", nativeLang: "ja" },
  ],
  ["tomasz-wierzbowski", "Tomasz Wierzbowski", "Joiner", "Engineering", "Leeds", "2017-04-24"],
  ["ingrid-solheimsnes", "Ingrid Solheimsnes", "Account manager", "Sales", "Leeds", "2020-10-05"],
  ["chidi-okwuosa", "Chidi Okwuosa", "Head of sales", "Sales", "Toronto", "2016-07-18"],
  ["elena-marchettini", "Elena Marchettini", "Kitchen planner", "Design", "Leeds", "2019-08-26"],
  ["yusuf-karabagli", "Yusuf Karabağlı", "Plumber", "Engineering", "Leeds", "2022-01-17"],
  ["amelie-duchesnay", "Amélie Duchesnay", "Graphic designer", "Design", "Toronto", "2024-06-03"],
  ["hemi-paraone", "Hemi Paraone", "Logistics", "Operations", "Melbourne", "2021-02-22"],
  ["marisol-ibarguren", "Marisol Ibarguren", "Event planner", "Sales", "Toronto", "2023-08-14"],
  [
    "danylo-verbytskyi",
    "Danylo Verbytskyi",
    "Systems administrator",
    "Engineering",
    "Toronto",
    "2022-09-12",
  ],
  ["losa-tuifagalele", "Losa Tuifagalele", "Support lead", "Support", "Melbourne", "2018-11-19"],
  ["oisin-garrihy", "Oisín Garrihy", "Support agent", "Support", "Leeds", "2026-06-15"],
  ["grace-nabwire", "Grace Nabwire", "Support agent", "Support", "Melbourne", "2025-09-01"],
];

/** The first one is the reader, wherever a template needs a "me". */
export const samplePeople: readonly SamplePerson[] = rows.map(
  ([id, name, role, team, place, startedOn, native], at) => ({
    id,
    name,
    initials: initialsOf(name),
    role,
    team,
    email: `${id.replace("-", ".")}@example.com`,
    phone: `${places[place].phone}${at + 10}`,
    place,
    timeZone: places[place].timeZone,
    startedOn,
    tone: ((at % 6) + 1) as SamplePerson["tone"],
    ...native,
  }),
);

const byId = new Map(samplePeople.map((person) => [person.id, person]));

/** The person with this id, or nothing for an account that is gone: PersonLine has words for that. */
export function personById(id: string | null | undefined): SamplePerson | undefined {
  return id == null ? undefined : byId.get(id);
}

export interface PersonLineOwnProps {
  /** Whom to show. Only the name is needed. `null` or nothing is somebody whose account is gone. */
  person: (Pick<SamplePerson, "name"> & Partial<SamplePerson>) | null | undefined;
  /** What stands on a second line. Default: nothing, and there is one line. */
  detail?: "role" | "team" | "email" | undefined;
  /** The avatar: `sm` is 24px, `md` 32px, and each is 8px larger beside two lines. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The address of a picture. Without one the initials stand on the person's colour. */
  src?: string | undefined;
  /** Whether the name is to be seen. Without it only the avatar is, and a screen reader reads the name. Default `true`. */
  showName?: boolean | undefined;
  /** Puts the name in its own script behind the Latin one. Default `false`. */
  withNativeName?: boolean | undefined;
  /** The name of somebody whose account is gone. Default `"Somebody who left"`. */
  missingLabel?: string | undefined;
}

export type PersonLineProps = PersonLineOwnProps & Omit<PartProps<"span">, "children">;

/**
 * A person's avatar with the name beside it. What is too long is cut to the eye alone: it is read
 * whole, and shown whole in a tooltip.
 */
export const PersonLine = forwardRef<HTMLSpanElement, PersonLineProps>(function PersonLine(
  {
    person,
    detail,
    size = "md",
    src,
    showName = true,
    withNativeName = false,
    missingLabel = "Somebody who left",
    ...props
  },
  ref,
) {
  const name = person?.name.trim() || missingLabel;
  const second = detail && person?.[detail];
  const hue: Hue = person?.tone ? `hue-${person.tone}` : hueFor(name);
  const small = size === "sm";
  return usePart(
    "span",
    "person-line",
    cn(
      "relative inline-flex min-w-0 max-w-full items-center text-start align-middle",
      small ? "gap-2" : "gap-3",
    ),
    {
      ...props,
      children: (
        <>
          <Avatar
            aria-hidden="true"
            size={small ? (second ? "sm" : "xs") : second ? "md" : "sm"}
            className="[print-color-adjust:exact]"
          >
            {src && <AvatarImage src={src} alt="" />}
            <AvatarFallback
              className={cn(person && ["font-semibold", hueClasses[hue].soft], "border-0")}
            >
              {/* An empty text draws a person. */}
              {person ? (person.initials ?? initialsOf(name)) : ""}
            </AvatarFallback>
          </Avatar>
          {showName ? (
            <span data-slot="person-line-text" className="flex min-w-0 flex-col items-start">
              <span
                data-slot="person-line-name"
                className={cn(
                  "flex min-w-0 max-w-full items-baseline gap-1.5 text-sm leading-5",
                  person ? "font-medium" : "text-muted-foreground",
                )}
              >
                <Truncate lang={person?.lang}>{name}</Truncate>
                {withNativeName && person?.nativeName && (
                  <bdi
                    data-slot="person-line-native-name"
                    lang={person.nativeLang}
                    className="min-w-0 shrink-999 truncate font-normal text-muted-foreground"
                  >
                    {person.nativeName}
                  </bdi>
                )}
              </span>
              {second && (
                <Truncate className="text-muted-foreground text-xs leading-4">{second}</Truncate>
              )}
            </span>
          ) : (
            <span data-slot="person-line-name" lang={person?.lang} className="sr-only">
              {name}
            </span>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size, "data-missing": person ? undefined : "" },
  );
});
