import { site } from "@/content/site";
import { roles as ourRoles } from "@/lib/rights";

/** What people may do. Whoever has a higher rank may do more, and the highest one is the owners'. */
export interface MemberRole {
  id: string;
  name: string;
  /** What people with it may do, in one sentence. */
  text: string;
  rank: number;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  image?: string;
  /** The id of a role. */
  role: string;
  /** A suspended one can't get in, and keeps the seat. */
  status: "active" | "suspended";
  /** Left out for somebody who has never been there. */
  lastActiveAt?: string;
  /** Whether they sign in with a second step. Left out for whoever may not know it: to a thief it says where to begin. */
  twoFactor?: boolean;
  /** How many keys they have now. Removing them says what becomes of these. */
  plans?: number;
  /** The directory that keeps them, such as "Northpass". They are changed there and not here. */
  keptBy?: string;
}

/** Somebody who was asked and hasn't come yet. */
export interface Invitation {
  id: string;
  email: string;
  role: string;
  /** The name of whoever asked them. */
  invitedBy: string;
  /** In the past once it has run out. */
  expiresAt: string;
  /** For people whose mail never arrives. */
  link?: string;
}

/** Somebody who asks to be let in. */
export interface JoinRequest {
  id: string;
  name: string;
  email: string;
  image?: string;
  askedAt: string;
  /** What they wrote with it. */
  note?: string;
}

export interface MembersTeam {
  /** The name of the place. */
  name: string;
  /** For how many people it is paid. `null` when nobody counts. */
  seats: number | null;
}

/** The page passes what the server knows. */
export const team: MembersTeam = { name: "", seats: null };
export const me = "";
export const members: readonly Member[] = [];
export const invitations: readonly Invitation[] = [];
export const requests: readonly JoinRequest[] = [];

export const roles: readonly MemberRole[] = ourRoles;

/** The role that whoever asks gets, until somebody picks another one. */
export const firstRole = "holder";

/** The time it is, for a page that stands still. Here the clock counts. */
export const now = undefined;

/** The language of the dates, and whose clock they go by. */
export const locale = site.locale;
export const timeZone = site.timeZone;

const written = (count: number) => new Intl.NumberFormat(locale).format(count);
const people = (count: number) => (count === 1 ? "1 person" : `${written(count)} people`);

export const labels = {
  title: "People",
  /** `seats` is `null` when nobody counts them. */
  count: (used: number, seats: number | null) =>
    seats === null
      ? `${people(used)} in the place.`
      : used < seats
        ? `${written(used)} of ${written(seats)} seats are taken.`
        : used === seats
          ? `All ${written(seats)} seats are taken.`
          : `${people(used)} on ${written(seats)} seats.`,
  moreSeats: "Change the seats",
  invite: "Invite people",
  tabs: "People of the place",
  members: "Members",
  invited: "Invited",
  requests: "Requests",
  /** Said to somebody who may change nobody. `owner` is a name. */
  noRight: (owner: string | undefined) =>
    owner
      ? `Only owners and admins can change people. ${owner} is one.`
      : "Only owners and admins can change people.",

  search: "Search people",
  person: "Person",
  role: "Role",
  secondStep: "Second step",
  secondStepOn: "On",
  secondStepOff: "Off",
  lastActive: "Last active",
  state: "State",
  active: "Active",
  suspended: "Suspended",
  never: "Never",
  you: "You",
  actions: "Actions",
  actionsFor: (name: string) => `Actions for ${name}`,
  roleOf: (name: string) => `Role of ${name}`,
  noMatches: "Nobody matches",

  /** Why somebody's role stays as it is. They stand below it. */
  onlyOwner: "The only owner",
  own: "Your own",
  above: "Above yours",
  keptBy: (directory: string) => `From ${directory}`,

  details: "Show details",
  suspend: "Suspend",
  letBackIn: "Let back in",
  remove: "Remove",
  leave: "Leave the place",
  /** Why something can't be done with them, and what to do about it. */
  whyOnlyOwner: "Make somebody else an owner first.",
  whyAbove: "Their role is above yours.",
  whyKeptBy: (directory: string) => `${directory} keeps them. Change it there.`,
  whyNoRight: "Only owners and admins can do this.",
  whyWaiting: "Another change is on its way for them. Wait for its answer.",
  whyGone: "They aren’t here any more.",

  plans: "Keys they have",
  close: "Close",

  /** `who` is a name, or how many. */
  some: people,
  raise: (who: string, role: string) => `Give ${who} the role ${role}?`,
  raiseText: (text: string) => `${text} You can take it back at any time.`,
  doRaise: (role: string) => `Make ${role}`,
  askRemove: (who: string) => `Remove ${who}?`,
  /** `keys` is how many they have now. */
  removeText: (keys: number | undefined = 0) =>
    `They are out at once, on every device.${keys === 0 ? "" : ` ${keys === 1 ? "The key they have hangs" : `The ${keys} keys they have hang`} on the board again here: ask for ${keys === 1 ? "it" : "them"} back.`}`,
  askLeave: (team: string) => `Leave ${team}?`,
  leaveText: (keys: number | undefined = 0) =>
    `You are out at once, and only an invitation brings you back.${keys === 0 ? "" : ` Bring back the ${keys === 1 ? "key" : `${keys} keys`} you have.`}`,
  doLeave: "Leave",
  left: (team: string) => `You have left ${team}.`,
  cancel: "Cancel",

  isNow: (who: string, role: string) => `Saved: ${who}, ${role}.`,
  isSuspended: (who: string) => `Suspended: ${who}. The seat is kept.`,
  isBack: (who: string) => `Let back in: ${who}.`,
  isRemoved: (who: string) => `Removed: ${who}.`,
  /** After it, when some came back from the server. */
  someStayed: (count: number) =>
    `${count === 1 ? "1 person stays" : `${count} people stay`} as before, with the reason.`,
  /** Each reason once, with those it holds for. */
  stayedWhy: (names: string, reason: string) => `${names}: ${reason}`,
  makeAll: (role: string) => `Make ${role}`,

  invitations: "Open invitations",
  by: (name: string) => `From ${name}`,
  expires: (when: string) => `Runs out ${when}`,
  expired: (day: string) => `Ran out on ${day}`,
  sendAgain: "Send again",
  sendAgainTo: (email: string) => `Send again to ${email}`,
  copyLink: "Copy link",
  copyLinkOf: (email: string) => `Copy the link for ${email}`,
  copied: "Copied",
  notCopied: "Not copied",
  withdraw: "Withdraw",
  withdrawOf: (email: string) => `Withdraw the invitation to ${email}`,
  /** In place of the day, while the server hasn't told the new one. */
  sentNow: "Sent again just now",
  isSent: (email: string) => `Sent again to ${email}.`,
  isWithdrawn: (email: string) => `Withdrawn. The link that ${email} has no longer works.`,
  noInvitations: "Nobody has an open invitation.",

  waiting: "People who ask to join",
  asked: (when: string) => `Asked ${when}`,
  roleFor: (name: string) => `Role for ${name}`,
  /** Whoever asks may have written any address, so a yes sends a mail with a link to it. */
  letIn: "Invite",
  letInOf: (name: string) => `Invite ${name}`,
  decline: "Decline",
  declineOf: (name: string) => `Decline ${name}`,
  isLetIn: (name: string, role: string) => `Invited: ${name}, ${role}. The mail is on its way.`,
  isDeclined: (name: string) => `Declined: ${name}.`,
  /** Another admin was faster. */
  wasLetIn: (name: string, by: string) => `${by} has invited ${name} already.`,
  wasDeclined: (name: string, by: string) => `${by} has declined ${name} already.`,
  noRequests: "Nobody is waiting.",

  alone: "You are alone here so far",
  aloneText: "Whoever you invite sees which key hangs where.",
  error: "Error:",
  offline: "No answer came, so it may not have changed. Try again.",
  wait: "That was too often. Wait a while, and try again.",
  /** A page of a long list didn't come. */
  notLoaded: "These people couldn’t be loaded.",
  /** Stands there until `actions` are yours. */
  sample: "This is a sample: nobody was changed.",
};

/** What the table says by itself. */
export const tableLabels = {
  table: {
    selectPage: "Select everybody on this page",
    selectRow: (name: string) => `Select ${name}`,
    actions: "Actions",
    matching: (count: string, total: string | undefined) =>
      total === undefined ? `${count} people match` : `${count} of ${total} people match`,
    sorted: (columns: readonly { column: string; direction: "ascending" | "descending" }[]) =>
      `Sorted by ${columns.map(({ column, direction }) => `${column}, ${direction === "ascending" ? "ascending" : "descending"}`).join(", then by ")}`,
    unsorted: "Not sorted",
    clear: "Show everybody",
    loading: "Loading",
    retry: "Try again",
  },
  search: { clear: "Clear the search", loading: "Searching" },
  filters: {
    filterBy: "Filter by",
    filters: "Filters",
    clear: "Clear",
    clearAll: "Clear all",
    show: (count: string | undefined) =>
      count === undefined ? "Show people" : `Show ${count} people`,
    close: "Close",
    matching: (count: string) => `People that match: ${count}`,
  },
  bulk: {
    selected: (count: string) => `${count} selected`,
    otherPages: (count: string) => `${count} on other pages`,
    hidden: (count: string) => `${count} hidden by filters`,
    clear: "Clear selection",
    more: "More actions",
    name: "Actions for the selected people",
  },
  pages: {
    previous: "Previous",
    next: "Next",
    page: (page: string) => `Page ${page}`,
    position: (page: string, count: string) => `${page} of ${count}`,
    announcement: (page: string, count: string) => `Page ${page} of ${count}`,
    more: "More pages",
    range: (from: string, to: string, total: string) => `${from} to ${to} of ${total}`,
    empty: "Nobody",
    pageSize: "People per page",
    all: "All",
    name: "Pages of people",
  },
};
