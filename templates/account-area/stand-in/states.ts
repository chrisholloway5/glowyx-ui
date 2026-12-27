import { front, inside } from "@/content/site";

export interface State {
  /** What somebody sees there. */
  label: string;
  href: string;
}

const to = ({ href }: { href: string }, words: string, hash = "") =>
  `${href}?pretend=${words}${hash}`;

/** Every page with each of its states. The words are those of pretend.ts. */
export const states: readonly { title: string; states: readonly State[] }[] = [
  {
    title: front.signIn.title,
    states: [
      { label: "The form", href: to(front.signIn, "out") },
      { label: "Somebody is signed in already", href: to(front.signIn, "owner") },
      { label: "Led here from a page behind the door", href: to(inside.billing, "out") },
      { label: "The server is slow", href: to(front.signIn, "out+slow") },
      { label: "The server doesn’t answer", href: to(front.signIn, "out+broken:signIn") },
    ],
  },
  {
    title: front.secondStep.title,
    states: [
      { label: "With an app or a recovery code", href: to(front.secondStep, "out+code-app") },
      { label: "With a code from a mail", href: to(front.secondStep, "out+code-mail") },
      { label: "Nothing under way", href: to(front.secondStep, "out") },
    ],
  },
  {
    title: front.signUp.title,
    states: [
      { label: "The form", href: to(front.signUp, "out") },
      { label: "The mail is on its way", href: to(front.inbox, "out+inbox") },
      { label: "Its link has run out", href: to(front.inbox, "out+inbox:expired") },
      { label: "Confirmed in another tab", href: to(front.inbox, "out+inbox:confirmed") },
      { label: "Nobody has signed up here", href: to(front.inbox, "out") },
    ],
  },
  {
    title: front.confirm.title,
    states: [
      { label: "A new account, in the same browser", href: to(front.confirm, "out+confirm:here") },
      { label: "A new account, in another browser", href: to(front.confirm, "out+confirm:there") },
      { label: "One more address of an account", href: to(front.confirm, "owner+address") },
      { label: "The link has run out", href: to(front.confirm, "out+confirm:expired") },
      { label: "The link was used", href: to(front.confirm, "out+confirm:used") },
      { label: "A newer mail has replaced it", href: to(front.confirm, "out+confirm:replaced") },
      { label: "No link of ours", href: to(front.confirm, "out+confirm:unknown") },
    ],
  },
  {
    title: front.forgotPassword.title,
    states: [
      { label: "The form", href: to(front.forgotPassword, "out") },
      { label: "Choose a new one", href: to(front.newPassword, "out+password") },
      { label: "The link has run out", href: to(front.newPassword, "out+password:expired") },
      { label: "The link was used", href: to(front.newPassword, "out+password:used") },
      {
        label: "A newer mail has replaced it",
        href: to(front.newPassword, "out+password:replaced"),
      },
      { label: "No link of ours", href: to(front.newPassword, "out+password:unknown") },
    ],
  },
  {
    title: front.invite.title,
    states: [
      { label: "Without an account", href: to(front.invite, "out+invite:new") },
      { label: "With an account, signed out", href: to(front.invite, "out+invite:known") },
      { label: "Signed in", href: to(front.invite, "out+invite:ready") },
      { label: "Signed in as somebody else", href: to(front.invite, "out+invite:other") },
      { label: "In it already", href: to(front.invite, "out+invite:member") },
      { label: "It has run out", href: to(front.invite, "out+invite:expired") },
      { label: "It was withdrawn", href: to(front.invite, "out+invite:withdrawn") },
      { label: "There is no room", href: to(front.invite, "out+invite:full") },
      { label: "No link of ours", href: to(front.invite, "out+invite:unknown") },
    ],
  },
  {
    title: inside.keys.title,
    states: [
      { label: "For an owner", href: to(inside.keys, "normal+owner") },
      { label: "For a guest, who sees their own", href: to(inside.keys, "guest") },
      { label: "In a new place, which has none", href: to(inside.keys, "new") },
      { label: "The server doesn’t answer", href: to(inside.keys, "owner+broken:keys") },
      { label: "The session ends in a moment", href: to(inside.keys, "short") },
    ],
  },
  {
    title: inside.profile.title,
    states: [
      { label: "As it is", href: to(inside.profile, "normal+owner") },
      {
        label: "Another address isn’t confirmed yet",
        href: to(inside.profile, "owner+address", "#email"),
      },
      { label: "Saving fails", href: to(inside.profile, "owner+broken:saveProfile") },
      { label: "The only owner can’t close their account", href: to(inside.closeAccount, "owner") },
      { label: "Somebody who can", href: to(inside.closeAccount, "holder") },
    ],
  },
  {
    title: inside.security.title,
    states: [
      { label: "With an odd sign-in", href: to(inside.security, "normal+owner") },
      { label: "Without a second step", href: to(inside.security, "holder") },
      { label: "Set one up", href: to(inside.secondStepSetup, "holder") },
      { label: "New recovery codes", href: to(inside.recoveryCodes, "owner") },
    ],
  },
  {
    title: inside.members.title,
    states: [
      { label: "For an owner", href: to(inside.members, "normal+owner") },
      { label: "For an admin", href: to(inside.members, "admin") },
      { label: "For somebody who can’t change it", href: to(inside.members, "holder") },
      { label: "Alone in a new place", href: to(inside.members, "new") },
      { label: "The server doesn’t answer", href: to(inside.members, "owner+broken:team") },
    ],
  },
  {
    title: inside.billing.title,
    states: [
      { label: "All is paid", href: to(inside.billing, "normal+owner+active") },
      { label: "A trial", href: to(inside.billing, "owner+trial") },
      { label: "A payment was refused", href: to(inside.billing, "owner+failed", "#card") },
      { label: "The plan ends", href: to(inside.billing, "owner+ending") },
      { label: "Nothing to pay", href: to(inside.billing, "owner+free") },
      { label: "Another plan begins later", href: to(inside.billing, "owner+coming") },
      { label: "Paid by bill", href: to(inside.billing, "owner+bill") },
      { label: "For bookkeeping", href: to(inside.billing, "bookkeeping") },
      { label: "For somebody who may not see it", href: to(inside.billing, "holder") },
      { label: "All bills", href: to(inside.bills, "owner") },
    ],
  },
  {
    title: inside.plan.title,
    states: [
      { label: "As it is", href: to(inside.plan, "normal+owner+active") },
      { label: "The bank refuses", href: to(inside.plan, "owner+card-refused") },
      { label: "The bank answers late", href: to(inside.plan, "owner+card-late") },
      { label: "The answer gets lost, and it is paid", href: to(inside.plan, "owner+card-lost") },
      { label: "The sum can’t be worked out", href: to(inside.plan, "owner+broken:quotePlan") },
      { label: "For somebody who may not change it", href: to(inside.plan, "bookkeeping") },
      { label: "End the plan", href: to(inside.endPlan, "owner+active") },
    ],
  },
];
