import { site } from "@/content/site";

/** What an invited person will be allowed to do. */
export interface InviteRole {
  value: string;
  label: string;
  text: string;
}

export interface InviteTeam {
  /** The name of the place. */
  name: string;
  /**
   * How many people it is paid for, and how many are in it, without those who are only invited.
   * `null` when nobody counts.
   */
  seats: { total: number; used: number } | null;
  /** What one more costs in a month: a decimal, in this currency. */
  seatPrice: { amount: string; currency: string };
  /** The addresses of everybody who is in it. */
  members: readonly string[];
  /** Those who have been asked and haven't come yet. Each holds a seat. */
  invited: readonly string[];
}

/** A link with which anybody can join who has it. */
export interface InviteLink {
  url: string;
  role: string;
  /** The moment at which it ends. */
  endsAt: string;
  /** How many have come by it, and how many may. */
  used: number;
  max: number;
}

/** The page passes what the server knows. */
export const team: InviteTeam = {
  name: "",
  seats: null,
  seatPrice: { amount: "0.00", currency: site.currency },
  members: [],
  invited: [],
};

/** Only those that the person who invites may give. */
export const roles: readonly InviteRole[] = [];
export const defaultRole = "holder";

/** For how many days a link can work. */
export const linkDays = [1, 7, 30];

/** The language of the dates and sums, and whose clock they go by. */
export const locale = site.locale;
export const timeZone = site.timeZone;

export const labels = {
  title: "Invite people",
  description: (team: string) =>
    `They get a mail with a link into ${team}, which works for 7 days.`,
  addresses: "Email addresses",
  addressesHint:
    "Paste as many as you like, also straight out of a table or a mail. Commas and new lines part them.",
  placeholder: "name@example.com",
  /** Said after a paste. */
  added: (count: number, wrong: number) =>
    `${count === 1 ? "1 address" : `${count} addresses`} added${wrong > 0 ? `, ${wrong} with a problem` : ""}`,
  removed: (address: string) => `${address} removed`,
  allRemoved: "All addresses removed",
  isThere: (address: string) => `${address} is there already`,
  remove: (address: string) => `Remove ${address}`,
  edit: (address: string) => `Change ${address}`,
  editHint: "Enter changes it, Delete removes it",
  clear: "Remove all addresses",
  notWhole: "This isn’t a whole address",
  isMember: "Is in the place already",
  isInvited: "Has been invited already",
  problem: (address: string, reason: string) => `${address}: ${reason}`,
  /** Below the field, while some can't go out. */
  wrong: (count: number) =>
    count === 1
      ? "1 address can’t go out like this. The rest can."
      : `${count} addresses can’t go out like this. The rest can.`,
  allWrong: "None of these can go out like this.",
  /** Below the first three of them, each with its reason. */
  moreWrong: (count: number) => (count === 1 ? "And 1 more." : `And ${count} more.`),
  none: "Enter an address first.",

  role: "All of them come as",
  note: "A few words from you",
  noteHint: "They stand above the link in the mail. You can leave them out.",

  /** `open` is how many are invited and haven't come: their seats are taken off already. */
  free: (count: number, open: number) =>
    `${count === 1 ? "1 seat is" : `${count} seats are`} still free${open === 0 ? "" : `, besides ${open} for open invitations`}.`,
  /** `sum` is what all the new seats cost in a month. */
  cost: (count: number, sum: string) =>
    count === 1
      ? `1 more seat is needed. It costs ${sum} a month, from the next payment after somebody joins.`
      : `${count} more seats are needed. They cost ${sum} a month, from the next payment after people join.`,
  send: (count: number) =>
    count === 0
      ? "Send invitations"
      : count === 1
        ? "Send 1 invitation"
        : `Send ${count} invitations`,
  later: "Later",
  sent: (count: number) =>
    count === 1 ? "1 invitation is on its way." : `${count} invitations are on their way.`,
  /** After it, when some came back from the server. */
  sentSome: (count: number, left: number) =>
    `${count === 1 ? "1 invitation is" : `${count} invitations are`} on the way. ${left === 1 ? "1 address is" : `${left} addresses are`} still here, with the reason.`,

  /** When the server took none of them. */
  noneSent: "None of them went out. Each is still here, with the reason.",

  link: "Or share a link",
  linkText:
    "Whoever has it can join, also people you have never met. It is off until you make one.",
  linkRole: "Whoever joins comes as",
  linkEnds: "It ends after",
  days: (count: number) => (count === 1 ? "1 day" : `${count} days`),
  makeLink: "Make a link",
  linkName: "Link into the place",
  copy: "Copy the link",
  copied: "Copied",
  copyFailed: "Couldn’t copy. Choose the text and copy it yourself.",
  linkFacts: (role: string, day: string, used: number, max: number) =>
    `Whoever joins comes as ${role}. It works until ${day}, and ${used} of ${max} have come by it.`,
  linkOver: "This link has ended. Nobody can join with it any more.",
  linkFull: "As many have come by this link as may. Nobody else can join with it.",
  /** Your server made one and didn't send it along. */
  linkUnknown: "The link is made. Load the page again to see it.",
  endLink: "Turn the link off",
  linkEnded: "The link is off. Whoever has it can’t join any more.",

  /** What a screen reader hears before an error, since it can't see the sign. */
  error: "Error:",
  offline: "No answer came, so they may not have gone out. Try again.",
  linkOffline: "No answer came, so it may not have changed. Try again.",
  /** When your server asks to be left alone for a while. */
  wait: "That was too often. Wait a while, and try again.",
  /** What stands there until `actions` are yours. */
  sample: "This is a sample: no mail was sent, and no link works.",
};
