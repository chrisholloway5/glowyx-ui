import type { OtherAddress } from "@/components/settings-account/settings-account-data";
import type { Appearance } from "@/components/settings-appearance/settings-appearance-data";
import type { BillTo, PaymentMethod } from "@/components/settings-billing/settings-billing-data";
import type { Notifications } from "@/components/settings-notifications/settings-notifications-data";
import type { Profile } from "@/components/settings-profile/settings-profile-data";
import type { SecurityEvent } from "@/components/settings-security/settings-security-data";
import type { Session } from "@/components/settings-sessions/settings-sessions-data";
import type { Key, PlanChoice } from "@/lib/acts";
import type { Mail } from "@/mails/letters";
import type { KeptPlan, Missing, Sum } from "./plan-sum";
import { sampleDatabase } from "./sample";
import { VERSION } from "./version";

export interface Person {
  id: string;
  profile: Profile;
  email: string;
  waiting: string | null;
  others: OtherAddress[];
  /** What secrets.ts keeps of the password. */
  mark: string;
  passwordChangedAt: number | null;
  /** The number of the key in their app, or `null` without a second step. */
  app: number | null;
  /** How many keys they have ever had, so that an old phone is worth nothing after a new one. */
  apps: number;
  /** The last code of an app that was used, by the number that secrets.ts gives it. */
  appStep: number;
  /** Another number with each new set of recovery codes, and which of the ten are used. */
  codes: { batch: number; used: number[] } | null;
  /** How many sets they have ever had, so that an old sheet is worth nothing after a new one. */
  batches: number;
  events: SecurityEvent[];
  /** `null` for whoever keeps it in the browser. */
  appearance: Appearance | null;
  notifications: Notifications;
}

export interface Visit extends Omit<Session, "lastActiveAt" | "isCurrent"> {
  person: string;
  lastActiveAt: number;
  endsAt: number;
  /** When they last showed who they are. */
  provenAt: number;
  remembers: boolean;
  /** Ended from elsewhere. It stays for a day, so that whoever comes back is asked for no more than a password. */
  isEnded?: boolean;
  /** The password was right, and the code is still missing. */
  isHalfway?: boolean;
}

/** One thing under way that a mail or a second step still has to finish. */
export interface Errand {
  id: string;
  kind: "sign-in" | "sign-up" | "password" | "confirm" | "invite";
  person: string | null;
  email: string;
  until: number;
  /** Wrong codes so far. After five it is over. */
  tries: number;
  isUsed?: boolean;
  isReplaced?: boolean;
  /** Of a new password: the address it was asked for with, if that is another one of theirs. */
  to?: string;
  /** Of a sign-in. */
  by?: "app" | "mail";
  remember?: boolean;
  next?: string;
  /** Goes up with each new code, and the ones before are worth nothing then. */
  round?: number;
  /** Of a new account, which is one only after its address was confirmed. */
  name?: string;
  mark?: string;
}

export interface Belonging {
  person: string;
  role: string;
  status: "active" | "suspended";
  lastActiveAt: number | null;
}

/** Somebody who was asked and hasn't come yet. */
export interface Invited {
  id: string;
  email: string;
  role: string;
  by: string;
  until: number;
  isWithdrawn?: boolean;
}

/** Somebody whose link didn't let them in, and who has asked for another one. */
export interface Asking {
  id: string;
  name: string;
  email: string;
  at: number;
  note: string;
}

export interface KeptBill {
  number: string;
  date: string;
  /** In pence. */
  lines: { text: string; amount: number }[];
  /** As it was on that day. A bill that is out isn't written anew when somebody moves house. */
  billTo: BillTo;
  status: "paid" | "failed" | "open" | "refunded";
  /** Of one that was refused first and is paid by now: how that was. */
  wasMissing?: Missing;
}

/** For a change of plan, or for the bill with this number. */
export type Payment = {
  /** Of a change it is made by the page, the same for each try at it. */
  key: string;
  by: string;
  state: "paid" | "refused" | "open";
  /** Of an open one: when the bank answers. */
  settlesAt: number;
} & ({ choice: PlanChoice; sum: Pick<Sum, "after" | "lines" | "dueNow"> } | { bill: string });

export interface Place {
  id: string;
  name: string;
  members: Belonging[];
  invited: Invited[];
  asking: Asking[];
  plan: KeptPlan;
  payment: PaymentMethod | null;
  billTo: BillTo;
  /** The newest first. */
  bills: KeptBill[];
  payments: Payment[];
  /** `for`: the guest who may see it. */
  keys: (Key & { for?: string })[];
}

/** What the stand-in was told to do, so that every state of the pages can be looked at. */
export interface Pretending {
  /** How long each answer takes, in milliseconds. */
  slow?: number;
  /** The acts whose answer gets lost on the way: it was done, and nobody hears of it. `*` for all. */
  lost?: string;
  /** The acts that break off before anything is done. */
  broken?: string;
  /** The acts that are done twice, as when a request is sent once more on the way. */
  twice?: string;
  /** How long a session holds without a sign of life, in milliseconds. */
  idle?: number;
  /** What the bank says to the next payment. */
  card?: "refused" | "late" | "late-refused" | "lost";
}

export interface Database {
  /** Of the sample. An older one in somebody's browser is thrown away. */
  version: number;
  made: number;
  count: number;
  people: Person[];
  visits: Visit[];
  errands: Errand[];
  places: Place[];
  /** Wrong tries by what they were for: how many, when the last one was, and until when it waits. */
  tries: Record<string, { count: number; at: number; until: number }>;
  /** The newest first, each without its secret. */
  post: Mail[];
  pretending: Pretending;
}

const SHELF = "sample-database";
const DAY = 86_400_000;

let memory: Database | undefined;

/**
 * On a server it is kept in memory, and so it is gone with the next start. In a page it lies in the browser, for a
 * day, so that a reload and a second tab find the same. There is no password, code or link in it.
 */
export async function open(): Promise<Database> {
  if (typeof window === "undefined") {
    memory ??= await sampleDatabase();
    return memory;
  }
  try {
    const kept: Database = JSON.parse(localStorage.getItem(SHELF) ?? "");
    if (kept.version === VERSION && Date.now() - kept.made < DAY) return kept;
  } catch {
    // Nothing there, or a browser that keeps nothing.
  }
  memory ??= await sampleDatabase();
  return memory;
}

export function keep(data: Database): void {
  memory = data;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SHELF, JSON.stringify(data));
  } catch {
    // It then lasts until the page is loaded anew.
  }
}
