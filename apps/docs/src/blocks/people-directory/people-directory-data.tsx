import type { LocalTimeLabels, PresenceStatus } from "glowyx-ui";
import type { ReactNode } from "react";

export interface DirectoryPerson {
  id: string;
  name: string;
  /** What the name is sorted and lettered by, such as "Berg, Ada". Default: the name. */
  sortAs?: string | undefined;
  role: string;
  /** The id of a team. */
  team: string;
  /** The id of a place. */
  place: string;
  /** The address of a photo. Without it the initials stand there. */
  picture?: string | undefined;
  /** A page about them. The name leads there. */
  href?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  /** Where they are, for their local time. Default: the place's. */
  timeZone?: string | undefined;
  /** Who is in today: at work, at home, or away. */
  today?: "office" | "remote" | "away" | undefined;
  /** Where they sit: "Desk 4, second floor". */
  seat?: string | undefined;
  /** The day they began, as "2026-04-20". For 30 days they are marked as new. */
  joined?: string | undefined;
  /** Whom they report to, for the chart. */
  manager?: string | undefined;
}

export interface DirectoryGroup {
  id: string;
  label: string;
}
export interface DirectoryPlace extends DirectoryGroup {
  timeZone?: string | undefined;
}

export type DirectoryView = "cards" | "list" | "teams";

export interface DirectoryQuery {
  query: string;
  team: string;
  place: string;
  /** What the last answer gave, for the next ones. They have to come by name, or new ones push in between. */
  cursor: string | null;
  signal: AbortSignal;
}

export type DirectoryLoad = (
  query: DirectoryQuery,
) => Promise<{ people: readonly DirectoryPerson[]; cursor?: string | null | undefined }>;

export const locale = "en-US";
export const now = "2026-05-04T13:30:00+02:00";

export const text: { title: ReactNode } = { title: "Everybody here" };

export const teams: readonly DirectoryGroup[] = [
  { id: "studio", label: "Design studio" },
  { id: "shop", label: "Workshop" },
  { id: "office", label: "Office" },
];

export const places: readonly DirectoryPlace[] = [
  { id: "malmo", label: "Malmö", timeZone: "Europe/Stockholm" },
  { id: "tokyo", label: "Tokyo", timeZone: "Asia/Tokyo" },
];

export const people: readonly DirectoryPerson[] = [
  {
    id: "ada",
    name: "Ada Berg",
    sortAs: "Berg, Ada",
    role: "Drawings",
    team: "studio",
    place: "malmo",
    email: "ada@example.com",
    phone: "+46 40 12 34 56",
    today: "office",
    seat: "Desk 4, second floor",
  },
  {
    id: "asa",
    name: "Åsa Lind",
    sortAs: "Lind, Åsa",
    role: "Prices and dates",
    team: "office",
    place: "malmo",
    email: "asa@example.com",
    today: "remote",
    joined: "2026-04-20",
  },
  {
    id: "bo",
    name: "Bo Ek",
    sortAs: "Ek, Bo",
    role: "Second year of learning",
    team: "shop",
    place: "malmo",
    today: "away",
    manager: "linh",
  },
  {
    id: "linh",
    name: "Linh Đặng",
    sortAs: "Dang, Linh",
    role: "Oils and lacquer",
    team: "shop",
    place: "malmo",
    email: "linh@example.com",
    phone: "+46 40 12 34 60 ext. 12",
    today: "office",
  },
  {
    id: "yuto",
    name: "Yuto Mori",
    sortAs: "Mori, Yuto",
    role: "Timber buying",
    team: "shop",
    place: "tokyo",
    email: "yuto@example.com",
    today: "office",
  },
  {
    id: "sachi",
    name: "山本 さち",
    role: "Showroom",
    team: "office",
    place: "tokyo",
    email: "sachi@example.com",
    today: "away",
  },
];

export const timeLabels: Partial<LocalTimeLabels> = {
  local: "Your time",
  dayOffset: (days) => (days > 0 ? `+${days} day` : `${days} day`),
  city: (_, city) => city,
};

export const statuses: Record<"office" | "remote" | "away", PresenceStatus> = {
  office: "online",
  remote: "online",
  away: "away",
};

export const labels = {
  search: "Search by name, work or place",
  searchHint: "Name, work or place",
  clearSearch: "Clear search",
  searching: "Searching",
  team: "Team",
  allTeams: "All teams",
  place: "Place",
  allPlaces: "All places",
  view: "View",
  cards: "Cards",
  list: "List",
  teamsView: "By team",
  letters: "Letters",
  otherScripts: "Other scripts",
  count: (count: number, written: string) => (count === 1 ? "1 person" : `${written} people`),
  soFar: (count: number, written: string) =>
    count === 1 ? "1 person so far" : `${written} people so far`,
  none: "Nobody found",
  noneText: "Try a part of the name, or another team or place.",
  more: "Show more",
  failed: "The people couldn’t be loaded.",
  retry: "Try again",
  isNew: "New here",
  today: {
    office: "In the office",
    remote: "Working from home",
    away: "Away today",
  },
  localTime: (name: string) => `Local time of ${name}`,
  night: "Night there",
  seat: (seat: string) => `Sits at ${seat}`,
  chart: "People by team",
  under: (name: string, count: number) => `${count} under ${name}`,
  nobody: "Nobody here yet",
};
