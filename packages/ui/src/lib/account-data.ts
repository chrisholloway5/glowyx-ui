import { personById } from "../components/ui/sample-people.js";
import type { PlainDate } from "./date-utils.js";
import { type MoneyAmount, multiplyMoney, sumMoney } from "./money.js";
import { type Plan, type PlanPeriod, priceFor } from "./pricing-math.js";

/**
 * The types that all sign-in, onboarding and settings templates speak, and one invented account to show
 * in them: Tolmere, a planner that doesn't exist, with one workspace, its nine members and its bills.
 * They fit each other: the members table has as many people as the bill has seats. Data only, and no
 * "use client": a server can read it.
 *
 * Nothing here can be mistaken for something real. Mail goes to example.com, the network addresses come
 * from the ranges kept free for documentation, and the keys look like none that a scanner knows, so
 * that nobody's push is blocked. Every moment is told from `sampleNow` of Sample Series: hand that to a
 * template as `now`, or the server and the browser write "2 hours ago" differently.
 *
 * To show your own, write one function for each type, and hand its result to any of the templates:
 *
 * @example
 * const toMember = (row: ApiMember): Member => ({
 *   id: row.id,
 *   name: row.displayName,
 *   email: row.email,
 *   role: row.roleId,
 *   status: row.disabledAt ? "suspended" : "active",
 *   lastActiveAt: row.lastSeenAt, // "2026-06-18T09:58:00Z"
 *   twoFactor: row.hasSecondStep,
 * });
 */

/** A moment as ISO text with its zone: "2026-06-18T10:30:00Z". */
export type Moment = string;

/** Whoever is signed in. */
export interface Account {
  id: string;
  name: string;
  email: string;
  /** Whether somebody has opened the mail that was sent there. */
  emailVerified: boolean;
  /** The address of a picture. Without one, the initials stand there. */
  image?: string | undefined;
  /** The short name in the address of their page, without the "@". */
  handle?: string | undefined;
  /** An IANA name such as "Europe/London". */
  timeZone: string;
  /** Such as "en-GB". */
  locale: string;
  createdAt: Moment;
}

export interface Workspace {
  id: string;
  name: string;
  /** Its part of the address. */
  handle: string;
  /** The address of its logo. */
  image?: string | undefined;
  timeZone: string;
  createdAt: Moment;
}

export interface Role {
  id: string;
  name: string;
  /** What people with it may do, in one sentence. */
  description: string;
  /** A higher one may do more. Nobody gives a role above their own. Two roles may have the same. */
  rank: number;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  image?: string | undefined;
  /** The id of a Role. */
  role: string;
  /** An invited one hasn't come yet and pays no seat. A suspended one can't get in, and does. */
  status: "active" | "invited" | "suspended";
  /** Left out for somebody who has never been there. */
  lastActiveAt?: Moment | undefined;
  /** Whether they sign in with a second step. */
  twoFactor: boolean;
}

export interface Invitation {
  id: string;
  email: string;
  /** The id of a Role. */
  role: string;
  /** The id of a Member, who may have left. */
  invitedBy: string;
  /** In the past once it has run out. */
  expiresAt: Moment;
}

/** A device or a tool that is signed in. */
export interface Session {
  id: string;
  /** What people call it: "Laptop". "Unknown device" where the server can't tell. */
  device: string;
  /** The browser, or the app, by its name. */
  browser: string;
  kind: "desktop" | "phone" | "tablet" | "tool";
  /** Roughly where it is, as a network address tells it. */
  place?: string | undefined;
  /** The network address. */
  address?: string | undefined;
  lastActiveAt: Moment;
  /** Whether it is the one that the page is seen on. */
  current: boolean;
}

export interface PasskeyInfo {
  id: string;
  name: string;
  /** What keeps it, such as a password manager. */
  provider?: string | undefined;
  /** Whether it is copied to the person's other devices. One that isn't is gone with its device. */
  synced: boolean;
  createdAt: Moment;
  lastUsedAt?: Moment | undefined;
}

/** What may be shown of a key once it is made. The whole of it is shown a single time and never sent again. */
export interface ApiKey {
  id: string;
  name: string;
  /** What the product's keys begin with, so that people recognise one: "tolmere_". */
  starts?: string | undefined;
  /** Its last four characters. */
  ends: string;
  /** What it may do: "plans:read". */
  scopes: readonly string[];
  /** The id of a Member, who may have left. */
  createdBy: string;
  createdAt: Moment;
  /** Left out for one that was never used. */
  lastUsedAt?: Moment | undefined;
  /** Left out for one without an end. */
  expiresAt?: Moment | undefined;
}

export interface Subscription {
  /** A plan of Pricing Math, so that `priceFor(plan, period, { quantity: seats })` is the next bill. */
  plan: Plan;
  period: Exclude<PlanPeriod, "once">;
  seats: number;
  /** When the next period begins; with `canceling`, when it ends; with `trial`, when that is over. */
  renewsAt: Moment;
  status: "trial" | "active" | "past-due" | "canceling" | "ended";
}

export interface InvoiceLine {
  text: string;
  quantity: number;
  unitAmount: MoneyAmount;
}

export interface InvoiceRow {
  number: string;
  /** The day on the bill. */
  date: PlainDate;
  /** What is charged, in the main unit of the currency: "108.00". */
  amount: MoneyAmount;
  /** An ISO 4217 code such as "USD". */
  currency: string;
  status: "open" | "paid" | "failed" | "refunded";
  /** Where the file is. */
  href: string;
  /** What the amount is made of, where the list shows it. */
  lines?: readonly InvoiceLine[] | undefined;
}

export const sampleWorkspace: Workspace = {
  id: "harbour-studio",
  name: "Harbour Studio",
  handle: "harbour",
  timeZone: "Europe/London",
  createdAt: "2025-05-16T08:20:00Z",
};

/** One of them, Bookkeeping, was made by the workspace itself. */
export const sampleRoles: readonly Role[] = [
  {
    id: "owner",
    name: "Owner",
    description:
      "Can do everything, and alone decides about the plan and the end of the workspace.",
    rank: 4,
  },
  {
    id: "admin",
    name: "Admin",
    description: "Invites and removes people, and changes the settings.",
    rank: 3,
  },
  { id: "editor", name: "Editor", description: "Makes plans and changes them.", rank: 2 },
  {
    id: "bookkeeping",
    name: "Bookkeeping",
    description: "Sees the plans, the bills and how they are paid.",
    rank: 2,
  },
  {
    id: "guest",
    name: "Guest",
    description: "Sees the plans they were asked to, and can comment on them.",
    rank: 1,
  },
];

type MemberRow = [
  person: string,
  role: string,
  status: Member["status"],
  lastActiveAt: Moment | null,
  twoFactor: boolean,
];

// Uneven on purpose: a single owner, so that nobody can take that role away from her; a name of 34
// letters, one of a single word and one that has another script at home; somebody who can't get in,
// somebody who hasn't been there for months and somebody who never came.
const memberRows: readonly MemberRow[] = [
  ["ada-berg", "owner", "active", "2026-06-18T10:28:00Z", true],
  ["priyanka-venkataraghavan", "admin", "active", "2026-06-18T09:12:00Z", true],
  ["wilhelmina-rautenbach-oosterhuizen", "admin", "active", "2026-06-17T16:45:00Z", false],
  ["tendai-muroyi", "editor", "active", "2026-06-18T07:03:00Z", true],
  ["layla-haddadin", "editor", "active", "2026-06-16T19:30:00Z", false],
  ["lestariningsih", "editor", "active", "2026-06-11T04:52:00Z", true],
  ["kwabena-asiedu", "editor", "suspended", "2026-05-29T11:15:00Z", false],
  ["rosalind-pickersgill", "bookkeeping", "active", "2026-03-02T13:40:00Z", false],
  ["elena-marchettini", "guest", "active", null, false],
];

/** Nine of Sample People. Whoever was invited and hasn't come yet stands in `sampleInvitations`. */
export const sampleMembers: readonly Member[] = memberRows.map(
  ([id, role, status, lastActiveAt, twoFactor]) => {
    const person = personById(id);
    if (!person) throw new Error(`Sample People has nobody with the id ${JSON.stringify(id)}.`);
    const { name, email } = person;
    return { id, name, email, role, status, ...(lastActiveAt && { lastActiveAt }), twoFactor };
  },
);

/** The first member, who owns the workspace. */
export const sampleAccount: Account = {
  id: "ada-berg",
  name: "Ada Berg",
  email: "ada.berg@example.com",
  emailVerified: true,
  handle: "ada",
  timeZone: "Europe/London",
  locale: "en-GB",
  createdAt: "2025-05-16T08:14:00Z",
};

/** The second one has run out. */
export const sampleInvitations: readonly Invitation[] = [
  {
    id: "invitation-2",
    email: "haruka.minamide@example.com",
    role: "editor",
    invitedBy: "ada-berg",
    expiresAt: "2026-06-23T09:00:00Z",
  },
  {
    id: "invitation-1",
    email: "grace.nabwire@example.com",
    role: "guest",
    invitedBy: "priyanka-venkataraghavan",
    expiresAt: "2026-06-04T14:30:00Z",
  },
];

/** The one in use, then the others by their last visit. The last hasn't been seen for over 90 days. */
export const sampleSessions: readonly Session[] = [
  {
    id: "session-laptop",
    device: "Laptop",
    browser: "Web browser",
    kind: "desktop",
    place: "Leeds, United Kingdom",
    address: "192.0.2.24",
    lastActiveAt: "2026-06-18T10:28:00Z",
    current: true,
  },
  {
    id: "session-phone",
    device: "Phone",
    browser: "Tolmere app",
    kind: "phone",
    place: "Leeds, United Kingdom",
    address: "2001:db8:4f2a::17",
    lastActiveAt: "2026-06-18T07:41:00Z",
    current: false,
  },
  {
    id: "session-tool",
    device: "Studio server",
    browser: "Tolmere command line",
    kind: "tool",
    address: "198.51.100.8",
    lastActiveAt: "2026-06-18T02:00:00Z",
    current: false,
  },
  {
    id: "session-tablet",
    device: "Tablet",
    browser: "Web browser",
    kind: "tablet",
    place: "Toronto, Canada",
    address: "203.0.113.77",
    lastActiveAt: "2026-05-30T21:06:00Z",
    current: false,
  },
  {
    id: "session-unknown",
    device: "Unknown device",
    browser: "Unknown browser",
    kind: "desktop",
    address: "203.0.113.140",
    lastActiveAt: "2026-02-27T18:22:00Z",
    current: false,
  },
];

/** The one on the key ring isn't copied, so it is gone if that is lost. */
export const samplePasskeys: readonly PasskeyInfo[] = [
  {
    id: "passkey-laptop",
    name: "Laptop",
    provider: "Password manager",
    synced: true,
    createdAt: "2025-05-16T08:31:00Z",
    lastUsedAt: "2026-06-18T06:55:00Z",
  },
  {
    id: "passkey-phone",
    name: "Phone",
    provider: "Password manager",
    synced: true,
    createdAt: "2025-08-02T17:10:00Z",
    lastUsedAt: "2026-06-12T12:04:00Z",
  },
  {
    id: "passkey-key-ring",
    name: "Key on the key ring",
    synced: false,
    createdAt: "2025-11-20T10:00:00Z",
  },
];

const keyStart = "tolmere_example_";

/** One was used today, one runs out in six days, one has no end, and one was never used. */
export const sampleKeys: readonly ApiKey[] = [
  {
    id: "key-nightly",
    name: "Nightly export",
    starts: keyStart,
    ends: "r4kd",
    scopes: ["plans:read"],
    createdBy: "tendai-muroyi",
    createdAt: "2025-09-02T09:15:00Z",
    lastUsedAt: "2026-06-18T02:00:00Z",
    expiresAt: "2026-09-02T09:15:00Z",
  },
  {
    id: "key-calendar",
    name: "Calendar on the office screen",
    starts: keyStart,
    ends: "7wqm",
    scopes: ["plans:read", "calendar:read"],
    createdBy: "ada-berg",
    createdAt: "2026-03-26T10:40:00Z",
    lastUsedAt: "2026-06-17T15:20:00Z",
    expiresAt: "2026-06-24T10:40:00Z",
  },
  {
    id: "key-backup",
    name: "Backup script",
    starts: keyStart,
    ends: "h2xs",
    scopes: ["plans:read", "files:read"],
    createdBy: "tendai-muroyi",
    createdAt: "2025-06-20T13:05:00Z",
    lastUsedAt: "2026-02-08T01:30:00Z",
  },
  {
    id: "key-trial",
    name: "Trying things out",
    starts: keyStart,
    ends: "m9ta",
    scopes: ["plans:read", "plans:write"],
    createdBy: "priyanka-venkataraghavan",
    createdAt: "2026-06-10T08:00:00Z",
    expiresAt: "2026-12-10T08:00:00Z",
  },
];

/** The whole of a key, for the one moment after it was made. Its words say that it opens nothing. */
export const sampleNewKey = "tolmere_example_example_example_m9ta";

const studio: Plan = {
  id: "studio",
  name: "Studio",
  description: "For teams that plan together every day.",
  currency: "USD",
  unit: "person",
  prices: { month: "12.00", year: "120.00" },
  features: [
    { text: "Plans without a limit" },
    { text: "Roles of your own" },
    { text: "Files", value: "100 GB" },
    { text: "A log of who changed what", value: "90 days" },
  ],
  action: { label: "Choose Studio", href: "#studio" },
  recommended: true,
};

/** Three, the smallest first. Nine people are too many for the first one. */
export const samplePlans: readonly Plan[] = [
  {
    id: "starter",
    name: "Starter",
    description: "For a few people and their first plans.",
    currency: "USD",
    unit: "person",
    limit: 5,
    prices: { month: "5.00", year: "50.00" },
    features: [
      { text: "Plans", value: "20" },
      { text: "Files", value: "5 GB" },
      { text: "Roles of your own", included: false },
      { text: "A log of who changed what", included: false },
    ],
    action: { label: "Choose Starter", href: "#starter" },
  },
  studio,
  {
    id: "company",
    name: "Company",
    description: "For several workspaces and one sign-in for all of them.",
    currency: "USD",
    price: "custom",
    features: [
      { text: "Plans without a limit" },
      { text: "Roles of your own" },
      { text: "Files", value: "1 TB" },
      { text: "A log of who changed what", value: "3 years" },
      { text: "Sign-in through your organisation" },
    ],
    action: { label: "Talk to us", href: "#company" },
  },
];

export const sampleSubscription: Subscription = {
  plan: studio,
  period: "month",
  seats: 9,
  renewsAt: "2026-07-15T00:00:00Z",
  status: "active",
};

type InvoiceEntry = [date: PlainDate, seats: number, status: InvoiceRow["status"]];

// The workspace grew from four people to nine. In November the card had run out, and the bill that
// failed was made again three days later; September was paid back after an outage of two days.
const invoiceEntries: readonly InvoiceEntry[] = [
  ["2025-06-15", 4, "paid"],
  ["2025-07-15", 4, "paid"],
  ["2025-08-15", 5, "paid"],
  ["2025-09-15", 5, "refunded"],
  ["2025-10-15", 5, "paid"],
  ["2025-11-15", 6, "failed"],
  ["2025-11-18", 6, "paid"],
  ["2025-12-15", 6, "paid"],
  ["2026-01-15", 7, "paid"],
  ["2026-02-15", 7, "paid"],
  ["2026-03-15", 8, "paid"],
  ["2026-04-15", 9, "paid"],
  ["2026-05-15", 9, "paid"],
  ["2026-06-15", 9, "open"],
];

/** Fourteen bills of 2025 and 2026, the newest first, as a list shows them. */
export const sampleInvoices: readonly InvoiceRow[] = invoiceEntries
  .map(([date, seats, status], at): InvoiceRow => {
    const number = `TOL-${String(at + 1).padStart(4, "0")}`;
    const unitAmount = priceFor(studio, "month")?.total ?? "0.00";
    const lines = [{ text: `${studio.name}, one month`, quantity: seats, unitAmount }];
    const amount = sumMoney(
      lines.map((line) => multiplyMoney(line.unitAmount, line.quantity, studio.currency)),
      studio.currency,
    );
    return { number, date, amount, currency: studio.currency, status, href: `#${number}`, lines };
  })
  .reverse();
