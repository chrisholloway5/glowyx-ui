/*
 * Everything that the pages ask a server for: what goes there, and what comes back. The pages know nothing else.
 * server/connect.ts says who answers.
 */

import type { FailedBill } from "@/components/payment-failed/payment-failed-data";
import type { Account } from "@/components/settings-account/settings-account-data";
import type { Appearance } from "@/components/settings-appearance/settings-appearance-data";
import type {
  Bill,
  BillTo,
  PaymentMethod,
  Subscription,
  Usage,
} from "@/components/settings-billing/settings-billing-data";
import type {
  Invitation,
  JoinRequest,
  Member,
} from "@/components/settings-members/settings-members-data";
import type { Tick } from "@/components/settings-notifications/settings-notifications";
import type {
  Notifications,
  NotificationTimes,
} from "@/components/settings-notifications/settings-notifications-data";
import type { SettingsPassword } from "@/components/settings-password/settings-password";
import type {
  ComingChange,
  PlanChoice,
  PlanQuote,
} from "@/components/settings-plans/settings-plans-data";
import type { Profile } from "@/components/settings-profile/settings-profile-data";
import type {
  Protection,
  SecurityEvent,
} from "@/components/settings-security/settings-security-data";
import type { Session } from "@/components/settings-sessions/settings-sessions-data";
import type { Right } from "./rights";

export type { PlanChoice, PlanQuote };

/** Said in place of what was asked for. Nothing was changed then, whatever else it says. */
export interface Refusal {
  ok: false;
  /** For people to read. */
  message?: string;
  /** The same for one field each, by its name. */
  errors?: Record<string, string>;
  /** The seconds until it is worth another try. */
  retryAfter?: number;
  /** Of a code: how many tries are left with it. */
  triesLeft?: number;
  /** Of a code: it has run out. */
  expired?: true;
  /** The server first wants to know that it is still the same person. */
  stepUp?: true;
  /** The session has ended. The page asks somebody to sign in again, and then does it once more. */
  signedOut?: true;
  /** Somebody else has signed in with this browser since the page was opened. */
  isOther?: true;
  /** Of a payment: the bank hasn't answered yet. Ask again with the same key, and nobody pays twice. */
  underWay?: true;
}

export type Answer<Data = undefined> = Promise<{ ok: true; data: Data } | Refusal>;

/** Where to go on. The server says it, as it knows whether a second step is still missing. */
export interface GoOn {
  href: string;
  /** After a recovery code: how many are left. */
  left?: number;
}

/** Why a link out of a mail doesn't work any more. */
export type Dead = "expired" | "used" | "replaced" | "unknown";

/** What is under way between the password and the door. */
export interface SecondStep {
  /** Names this sign-in, for the wait between two mails. It opens nothing. */
  id: string;
  /**
   * `app`: somebody has a second step, and shows it with an app or with a recovery code. `mail`: they have none,
   * and this browser is a new one, so a code goes to their address.
   */
  by: "app" | "mail";
  /** Whose door it is, as they typed it. */
  account: string;
  /** Of the recovery codes. */
  left: number;
  of: number;
  /** The seconds that the code in the mail still holds. */
  expiresIn: number;
}

/** What became of the mail after somebody has signed up. */
export interface Inbox {
  /** Names the mail, for the wait between two of them. */
  id: string;
  email: string;
  status: "sent" | "bounced" | "expired" | "confirmed";
}

export type LinkKind = "password" | "confirm" | "invite";

/** What a link leads to. Opening one changes nothing: programs that look through mails open them too. */
export interface PasswordLink {
  kind: "password";
  account: string;
  /** How many devices are signed in with the old one. */
  devices: number;
}
export interface ConfirmLink {
  kind: "confirm";
  /** A new account, or one more address of an old one. */
  of: "account" | "address";
  address: string;
  /** Of one more address: whose account it is. */
  by?: string;
  /** Whoever signed up did it in another browser, so the password they chose is asked for. */
  asksPassword: boolean;
}
export interface InviteLink {
  kind: "invite";
  state: "ready" | "other" | "known" | "new" | "member" | "expired" | "withdrawn" | "full";
  invitedBy: string;
  place: string;
  email: string;
  signedInAs: string;
  role: string;
  roleText: string;
  people: number;
  faces: { name: string }[];
  lastDay: string;
}
export type Link = PasswordLink | ConfirmLink | InviteLink;

/** What the line on the first page says of a payment. */
export type MissingPayment = Pick<
  FailedBill,
  "status" | "number" | "amount" | "currency" | "until"
> & { today: string };

/** Who is signed in, and what for. */
export interface Me {
  id: string;
  name: string;
  email: string;
  picture: string | null;
  role: string;
  rights: readonly Right[];
  place: string;
  /** How many are in it. */
  people: number;
  /** Whom to ask for what one may not do: an owner. */
  keeper: { name: string; href: string };
  /** When the session ends if nothing happens: a moment. */
  endsAt: string;
  /** How they can show that it is still them. */
  proofs: ("password" | "code")[];
  /** How it looks for them, on every device. `null` when each browser keeps that for itself. */
  appearance: Appearance | null;
  /** What waits for them on a page of the settings, by its path: "/settings/billing". */
  marks: Record<string, string>;
  /** The bill that a payment is missing for. `null` for whoever can't pay it: they needn't know. */
  missing: MissingPayment | null;
}

type Change = Parameters<NonNullable<Parameters<typeof SettingsPassword>[0]["onSave"]>>[0];

/** Who somebody is: your sign-in service. */
export interface SignInService {
  signIn(input: {
    username: string;
    password: string;
    remember: boolean;
    next: string | null;
  }): Answer<GoOn>;
  /** `null` when nothing is under way. */
  secondStep(input: null): Answer<SecondStep | null>;
  sendCode(input: null): Answer<{ expiresIn: number }>;
  checkCode(input: {
    way: "app" | "recovery" | "mail";
    code: string;
    remember: boolean;
  }): Answer<GoOn>;

  /** Always answers the same, also for an address that has an account: the mail tells its owner. */
  signUp(input: { name: string; email: string; password: string; news: boolean }): Answer;
  /** Whom the last mail went to, and what became of it. `null` when nobody has signed up here. */
  inbox(input: null): Answer<Inbox | null>;
  sendInboxAgain(input: null): Answer;
  /** The same account at another address, for whoever has mistyped it. The link in the first mail is dead then. */
  changeSignUp(input: { email: string }): Answer<{ id: string }>;

  /** Always answers the same, too. */
  askNewPassword(input: { email: string }): Answer;
  /** Takes the secret out of a mail once. From then on this browser is known by a cookie alone. */
  openLink(input: { kind: LinkKind; secret: string }): Answer<Link | { dead: Dead }>;
  /** What was opened here before, after a reload. */
  openedLink(input: { kind: LinkKind }): Answer<Link | { dead: Dead } | null>;
  /** One more mail in place of a link that is dead. */
  sendLinkAgain(input: { kind: LinkKind }): Answer;
  setPassword(input: { password: string; signOutOthers: boolean }): Answer<GoOn>;
  confirm(input: { password: string | null }): Answer<GoOn>;

  me(input: null): Answer<Me>;
  /** Somebody is there: the session holds longer. */
  stay(input: null): Answer<{ endsAt: string }>;
  signOut(input: null): Answer;
  /** After the session has ended, with the page still open. `asksCode`: the password was right. */
  signInAgain(input: {
    password?: string;
    code?: string;
  }): Answer<{ endsAt: string } | { asksCode: true }>;
  prove(input: { method: string; value: string }): Answer;
}

/** What belongs to one person. It mostly lives where the sign-in service does. */
export interface AccountService {
  profile(input: null): Answer<{
    profile: Profile;
    account: Account;
    /** Why the account can't be closed now. */
    closeBlocked: string | null;
  }>;
  /** `picture` is a small one, as a `data:` address. `undefined` leaves it as it is. */
  saveProfile(input: Partial<Profile>): Answer<Partial<Profile>>;
  changeEmail(input: { address: string }): Answer;
  cancelEmailChange(input: null): Answer;
  addEmail(input: { address: string }): Answer;
  removeEmail(input: { address: string }): Answer;
  makeMainEmail(input: { address: string }): Answer;
  sendEmailLink(input: { address: string }): Answer;
  closeAccount(input: null): Answer;

  security(input: null): Answer<{
    protection: Protection;
    events: SecurityEvent[];
    sessions: Session[];
    passwordChangedAt: string | null;
  }>;
  thatWasMe(input: { id: string }): Answer;
  endSession(input: { id: string }): Answer;
  endOtherSessions(input: { oddEvent: string | null }): Answer<{ signedOut: number }>;
  changePassword(input: Change): Answer<{ signedOut: number }>;
  startSecondStep(input: null): Answer<{ uri: string }>;
  confirmSecondStep(input: { code: string }): Answer<{ codes: string[] }>;
  endSecondStep(input: null): Answer;
  makeRecoveryCodes(input: null): Answer<{ codes: string[] }>;
}

export interface Key {
  id: string;
  /** What it opens. */
  name: string;
  /** Who has it, or `null` while it hangs on its hook. */
  holder: string | null;
  since: string | null;
}

/** Who belongs to a place, and with which role. */
export interface TeamService {
  /** What your product begins with. Only the keys that the person may see. */
  keys(input: null): Answer<Key[]>;
  joinPlace(input: null): Answer<GoOn>;
  joinAsNew(input: { name: string; password: string }): Answer<GoOn>;
  /** Whoever comes with a link that doesn't let them in asks for another one. */
  askInviter(input: { for: "again" | "current" | "room" }): Answer;

  team(input: null): Answer<{
    name: string;
    /** For how many it is paid. `null` for a guest, who doesn't see everybody and would count wrong. */
    seats: number | null;
    seatPrice: string;
    /** Without `twoFactor` for whoever may not manage them. */
    members: Member[];
    /** `null` for whoever may not manage them, and no requests. */
    invitations: Invitation[] | null;
    requests: JoinRequest[];
  }>;
  setRole(input: { ids: readonly string[]; role: string }): Answer<Refused>;
  suspend(input: { ids: readonly string[]; isSuspended: boolean }): Answer<Refused>;
  removeMembers(input: { ids: readonly string[] }): Answer<Refused>;
  leavePlace(input: null): Answer;
  invite(input: { addresses: string[]; role: string; note: string }): Answer<Refused>;
  sendInvitationAgain(input: { id: string }): Answer<{ expiresAt: string }>;
  withdrawInvitation(input: { id: string }): Answer;
  /** `role` is `null` for a no. A yes sends a mail with a link: whoever asked may have written any address. */
  answerRequest(input: { id: string; role: string | null }): Answer<{ expiresAt: string } | null>;
}

/** Those it didn't work for, by id or address, each with the reason. The others are done. */
export interface Refused {
  refused: Record<string, string>;
}

/** What somebody has chosen for themselves: your own database. */
export interface ChoiceService {
  /** `null` for whoever keeps it in the browser alone. */
  appearance(input: null): Answer<Appearance | null>;
  /** Only what was changed. `isEverywhere` false forgets it, and the browser keeps it. */
  saveAppearance(input: { change: Partial<Appearance>; isEverywhere: boolean }): Answer;
  notifications(input: null): Answer<Notifications>;
  saveTicks(input: { ticks: readonly Tick[] }): Answer;
  pause(input: { id: string }): Answer<{ until: string }>;
  endPause(input: null): Answer;
  saveTimes(input: NotificationTimes): Answer;
}

/** What there is to see and to do about the plan of a place, and how it is paid. */
export interface Bills {
  subscription: Subscription;
  payment: PaymentMethod | null;
  billTo: BillTo;
  usage: Usage[];
  /** The newest three. */
  last: Bill[];
  /** The same as the subscription, as somebody would choose it. */
  choice: PlanChoice;
  /** What was chosen and begins later. */
  coming: ComingChange | null;
  /** What is left over from before, and is taken off the next payments: a decimal. */
  credit: string;
  people: number;
  /** The bank hasn't said yet what came of a payment. */
  isUnderWay: boolean;
  /** It has said no to the last change of the plan, and only after a while. Until the next try, or for a day. */
  wasRefused: boolean;
}

export interface LateBill {
  bill: FailedBill | null;
  /** On the calendar of the site: "2026-06-18". */
  today: string;
  /** Whether the days that it was for aren't over yet, so that a plan that has stopped goes on once it is paid. */
  comesBack: boolean;
}

/** What is paid, and how. Every sum is worked out here and nowhere else. */
export interface BillingService {
  /** `bills` is `null` for somebody who may not see them. */
  billing(input: null): Answer<{ plan: string; bills: Bills | null }>;
  /** `billTo` is whom each one was made out to on its day. One that is out never changes with `saveBillTo`. */
  bills(input: null): Answer<{
    bills: (Bill & { billTo: BillTo; lines: { text: string; amount: string }[] })[];
  }>;
  quotePlan(input: PlanChoice): Answer<PlanQuote>;
  /**
   * Pays `dueNow`, which has to be what the server would ask for now, and changes the plan. With a `key` that it
   * knows it does nothing, and says what came of it the first time. Refuse a known key with another choice.
   */
  changePlan(input: PlanChoice & { dueNow: string; key: string }): Answer;
  /**
   * At the end of what is paid. While the bank still thinks about another plan, refuse it or keep it in mind: whoever
   * was told that it ends mustn't be charged once more because that change came through afterwards.
   */
  endPlan(input: null): Answer<{ until: string }>;
  keepPlan(input: null): Answer<Pick<Subscription, "next">>;
  /** The bill that a payment is missing for. Once that is paid it is still this one, and `null` when there was none. */
  openBill(input: null): Answer<LateBill>;
  /**
   * Pays that bill with the card that is there. Let one payment at a time begin for it: while one is under way, from
   * another window or by a try of your own, say `underWay`. `before`: it was paid already, and nothing was charged.
   * `amount` is what the page has shown. Use it only to refuse when it isn't right any more.
   */
  payBill(input: { number: string; amount: string }): Answer<{ before: boolean }>;
  /**
   * The page of your payment service that takes a card. No number of one ever comes through this site. It leads to
   * `back` afterwards: let only a page of your own through, as `goOnTo` does. When a payment is missing, charge the
   * new card for it at once.
   */
  startCard(input: { back: string }): Answer<{ href: string }>;
  saveBillTo(input: BillTo): Answer<BillTo>;
}

export type Acts = SignInService & AccountService & TeamService & BillingService & ChoiceService;
export type Act = keyof Acts;
export type InputOf<Name extends Act> = Parameters<Acts[Name]>[0];
export type DataOf<Name extends Act> = Extract<
  Awaited<ReturnType<Acts[Name]>>,
  { ok: true }
>["data"];
