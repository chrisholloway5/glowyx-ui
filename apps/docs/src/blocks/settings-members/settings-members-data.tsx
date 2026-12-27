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
  /** How many plans are theirs. Removing them says what becomes of these. */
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
  /** The name of the workspace. */
  name: string;
  /** For how many people it is paid. `null` when nobody counts. */
  seats: number | null;
}

export const team: MembersTeam = { name: "Harbour Studio", seats: 9 };

/** The id of whoever is looking. */
export const me = "ada-berg";

export const roles: readonly MemberRole[] = [
  {
    id: "owner",
    name: "Owner",
    text: "Can do everything, and alone decides about the plan and the end of the workspace.",
    rank: 4,
  },
  {
    id: "admin",
    name: "Admin",
    text: "Invites and removes people, and changes the settings.",
    rank: 3,
  },
  { id: "editor", name: "Editor", text: "Makes plans and changes them.", rank: 2 },
  {
    id: "bookkeeping",
    name: "Bookkeeping",
    text: "Sees the plans, the bills and how they are paid.",
    rank: 2,
  },
  {
    id: "guest",
    name: "Guest",
    text: "Sees the plans they were asked to, and can comment on them.",
    rank: 1,
  },
];

type Row = [
  id: string,
  name: string,
  role: string,
  lastActiveAt: string | null,
  twoFactor: boolean,
  plans: number,
];

const rows: readonly Row[] = [
  ["ada-berg", "Ada Berg", "owner", "2026-06-18T10:28:00Z", true, 23],
  [
    "priyanka-venkataraghavan",
    "Priyanka Venkataraghavan",
    "admin",
    "2026-06-18T09:12:00Z",
    true,
    31,
  ],
  [
    "wilhelmina-rautenbach-oosterhuizen",
    "Wilhelmina Rautenbach-Oosterhuizen",
    "admin",
    "2026-06-17T16:45:00Z",
    false,
    8,
  ],
  ["tendai-muroyi", "Tendai Muroyi", "editor", "2026-06-18T07:03:00Z", true, 14],
  ["layla-haddadin", "Layla Haddadin", "editor", "2026-06-16T19:30:00Z", false, 6],
  ["lestariningsih", "Lestariningsih", "editor", "2026-06-11T04:52:00Z", true, 1],
  ["kwabena-asiedu", "Kwabena Asiedu", "editor", "2026-05-29T11:15:00Z", false, 5],
  ["rosalind-pickersgill", "Rosalind Pickersgill", "bookkeeping", "2026-03-02T13:40:00Z", false, 0],
  ["elena-marchettini", "Elena Marchettini", "guest", null, false, 0],
];

export const members: readonly Member[] = rows.map(
  ([id, name, role, lastActiveAt, twoFactor, plans]) => ({
    id,
    name,
    email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
    role,
    status: id === "kwabena-asiedu" ? "suspended" : "active",
    ...(lastActiveAt && { lastActiveAt }),
    twoFactor,
    plans,
  }),
);

export const invitations: readonly Invitation[] = [
  {
    id: "invitation-2",
    email: "haruka.minamide@example.com",
    role: "editor",
    invitedBy: "Ada Berg",
    expiresAt: "2026-06-23T09:00:00Z",
    link: "https://tolmere.example/join/harbour/9KD2",
  },
  {
    id: "invitation-1",
    email: "grace.nabwire@example.com",
    role: "guest",
    invitedBy: "Priyanka Venkataraghavan",
    expiresAt: "2026-06-04T14:30:00Z",
  },
];

export const requests: readonly JoinRequest[] = [
  {
    id: "request-1",
    name: "Oisín Garrihy",
    email: "oisin.garrihy@harbour.example",
    askedAt: "2026-06-18T08:05:00Z",
    note: "I do the quay wall drawings with Tendai from Monday on.",
  },
];

/** The role that whoever asks gets, until somebody picks another one. */
export const firstRole = "editor";

/** The time it is on this page. Without it, the clock counts. */
export const now = "2026-06-18T10:30:00Z";

/** The language of the dates, and whose clock they go by. */
export const locale = "en-US";
export const timeZone = "Europe/London";

const written = (count: number) => new Intl.NumberFormat(locale).format(count);
const people = (count: number) => (count === 1 ? "1 person" : `${written(count)} people`);

export const labels = {
  title: "People",
  /** `seats` is `null` when nobody counts them. */
  count: (used: number, seats: number | null) =>
    seats === null
      ? `${people(used)} in the workspace.`
      : used < seats
        ? `${written(used)} of ${written(seats)} seats are taken.`
        : used === seats
          ? `All ${written(seats)} seats are taken.`
          : `${people(used)} on ${written(seats)} seats.`,
  moreSeats: "Change the seats",
  invite: "Invite people",
  tabs: "People of the workspace",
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
  leave: "Leave the workspace",
  /** Why something can't be done with them, and what to do about it. */
  whyOnlyOwner: "Make somebody else an owner first.",
  whyAbove: "Their role is above yours.",
  whyKeptBy: (directory: string) => `${directory} keeps them. Change it there.`,
  whyNoRight: "Only owners and admins can do this.",
  whyWaiting: "Another change is on its way for them. Wait for its answer.",
  whyGone: "They aren’t here any more.",

  plans: "Plans of their own",
  close: "Close",

  /** `who` is a name, or how many. */
  some: people,
  raise: (who: string, role: string) => `Give ${who} the role ${role}?`,
  raiseText: (text: string) => `${text} You can take it back at any time.`,
  doRaise: (role: string) => `Make ${role}`,
  askRemove: (who: string) => `Remove ${who}?`,
  /** `plans` is `undefined` when nobody has counted them. */
  removeText: (plans: number | undefined) =>
    plans === undefined
      ? "They lose access at once. Plans of their own stay here and go to you."
      : plans === 0
        ? "They lose access at once. They have no plans of their own."
        : `They lose access at once. ${plans === 1 ? "Their plan stays" : `Their ${plans} plans stay`} here and ${plans === 1 ? "goes" : "go"} to you.`,
  askLeave: (team: string) => `Leave ${team}?`,
  leaveText: (plans: number | undefined) =>
    `You lose access at once, and only an invitation brings you back. ${plans === undefined ? "Plans of your own stay here and go to the owner." : plans === 0 ? "" : plans === 1 ? "Your plan stays here and goes to the owner." : `Your ${plans} plans stay here and go to the owner.`}`.trim(),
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
  letIn: "Let in",
  letInOf: (name: string) => `Let in ${name}`,
  decline: "Decline",
  declineOf: (name: string) => `Decline ${name}`,
  isLetIn: (name: string, role: string) => `Let in: ${name}, ${role}.`,
  isDeclined: (name: string) => `Declined: ${name}.`,
  /** Another admin was faster. */
  wasLetIn: (name: string, by: string) => `${by} has let ${name} in already.`,
  wasDeclined: (name: string, by: string) => `${by} has declined ${name} already.`,
  noRequests: "Nobody is waiting.",

  alone: "You are alone here so far",
  aloneText: "Whoever you invite sees the plans you share with them.",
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
