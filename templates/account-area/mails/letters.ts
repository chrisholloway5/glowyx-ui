import { inside, pages, site } from "@/content/site";

export type MailKind =
  | "confirm-account"
  | "have-account"
  | "sign-in-code"
  | "new-sign-in"
  | "new-password"
  | "password-changed"
  | "confirm-address"
  | "address-changes"
  | "address-changed"
  | "second-step-on"
  | "second-step-off"
  | "recovery-codes"
  | "recovery-code-used"
  | "invitation"
  | "payment-failed"
  | "plan-changed"
  | "account-closed";

/** A mail that is to go out. */
export interface Mail {
  id: string;
  at: number;
  kind: MailKind;
  to: string;
  /** What the mail calls them. */
  name?: string;
  /** What has to stand in it besides: the words of a device, a sum, a role. */
  facts?: Record<string, string>;
  /** What it belongs to, and which of its codes. */
  errand?: string;
  round?: number;
  /** The secret of its link, or its code. It goes into the mail and is kept nowhere. */
  secret?: string;
}

/** The words of a mail. mails/render.tsx makes a letter of them. */
export interface Letter {
  subject: string;
  /** The line beside the subject in a list of mails. A phone shows it while it is locked: no code goes here. */
  preview: string;
  title: string;
  words: string[];
  button?: { label: string; href: string };
  code?: { is: string; minutes: number };
  facts?: { label: string; value: string }[];
  /** What to do for whoever has nothing to do with it. */
  note: string;
}

/**
 * The secret goes behind a "#": a browser sends that part to no server, so it stands in no log on the way. The page
 * takes it out of the address before anything else.
 */
const withSecret = (href: string, secret = "") => `${href}#${secret}`;

const notYou =
  "If this wasn’t you, choose a new password at once. That signs out every other device.";
const nothingToDo =
  "If this wasn’t you, you have nothing to do. Without this mail nobody gets any further.";

/** What each mail says. `origin` is where the site stands, so that a link leads there from anywhere. */
export function letterOf({ kind, to, name, secret, facts = {} }: Mail, origin: string): Letter {
  const link = (href: string) => `${origin}${href}`;
  const secure = { label: "Choose a new password", href: link(pages.forgotPassword.href) };
  const hello = name ? `Hello ${name},` : "Hello,";
  const {
    device = "a device",
    place = "",
    role = "",
    by = "",
    sum = "",
    day = "",
    plan = "",
  } = facts;

  switch (kind) {
    case "confirm-account":
      return {
        subject: `Confirm your address for ${site.name}`,
        preview: "One press, and your account is ready.",
        title: "Is this your address?",
        words: [
          hello,
          `somebody has signed up at ${site.name} with this address. If it was you, say so here. The link works for one day.`,
        ],
        button: { label: "Yes, it is mine", href: withSecret(link(pages.confirm.href), secret) },
        note: nothingToDo,
      };
    case "have-account":
      return {
        subject: `You have an account at ${site.name} already`,
        preview: "Somebody tried to sign up with your address.",
        title: "You are here already",
        words: [
          hello,
          "somebody has just tried to sign up with this address, which has an account. If it was you, sign in. If you don’t know your password any more, choose a new one.",
        ],
        button: { label: "Sign in", href: link(pages.signIn.href) },
        note: "If this wasn’t you, you have nothing to do. Whoever tried it wasn’t told that you have an account.",
      };
    case "sign-in-code":
      return {
        subject: `Your code for ${site.name}`,
        preview: "You asked for it to sign in.",
        title: "Your code to sign in",
        words: [
          hello,
          "your password was right, and we don’t know this device yet. So type this code there, too.",
        ],
        code: { is: secret ?? "", minutes: 10 },
        note: `Nobody from ${site.name} ever asks you for it. If this wasn’t you, somebody knows your password: choose a new one.`,
      };
    case "new-sign-in":
      return {
        subject: `A new device has signed in to ${site.name}`,
        preview: "Was it you? Then you have nothing to do.",
        title: "Was this you?",
        words: [hello, "somebody has signed in to your account with a device that we didn’t know."],
        facts: [
          { label: "Device", value: device },
          { label: "Near", value: place },
        ],
        button: { label: "See my devices", href: link(`${inside.security.href}#devices`) },
        note: notYou,
      };
    case "new-password":
      return {
        subject: `Choose a new password for ${site.name}`,
        preview: "The link works for 30 minutes, and once.",
        title: "Choose a new password",
        words: [
          hello,
          "somebody has asked for a new password for your account. If it was you, choose it here. The link works for 30 minutes, and once.",
        ],
        button: {
          label: "Choose a password",
          href: withSecret(link(pages.newPassword.href), secret),
        },
        note: "If this wasn’t you, you have nothing to do. Your old password still works.",
      };
    case "password-changed":
      return {
        subject: "Your password was changed",
        preview: "If this was you, all is well.",
        title: "Your password was changed",
        words: [
          hello,
          `your password for ${site.name} was changed just now. If it was you, all is well.`,
        ],
        button: secure,
        note: "If this wasn’t you, somebody can get into your account. Choose a new password at once.",
      };
    case "confirm-address":
      return {
        subject: `Confirm this address for ${site.name}`,
        preview: "It counts only after you have pressed the button.",
        title: "Is this your address?",
        words: [
          hello,
          `${by} wants to use this address at ${site.name}. It counts only once you have said here that it is yours.`,
        ],
        button: { label: "Yes, it is mine", href: withSecret(link(pages.confirm.href), secret) },
        note: nothingToDo,
      };
    case "address-changes":
      return {
        subject: `Your address at ${site.name} is about to change`,
        preview: "This one counts until the new one is confirmed.",
        title: "Your address is about to change",
        words: [
          hello,
          "somebody who is signed in to your account wants to use another address from now on. This one counts until the new one is confirmed.",
        ],
        button: secure,
        note: notYou,
      };
    case "address-changed":
      return {
        subject: `Your address at ${site.name} has changed`,
        preview: "Your mails go to another address from now on.",
        title: "Your address has changed",
        words: [
          hello,
          "your account has another address now, and that is where our mails go. You can still ask for a new password with this one, as long as it stands in your account.",
        ],
        button: secure,
        note: notYou,
      };
    case "second-step-on":
      return {
        subject: "You have a second step now",
        preview: "A stolen password alone opens nothing any more.",
        title: "Your second step is on",
        words: [
          hello,
          "from now on we ask for a code from your app after your password. Keep the recovery codes where you find them without your phone.",
        ],
        button: { label: "See how I sign in", href: link(inside.security.href) },
        note: notYou,
      };
    case "second-step-off":
      return {
        subject: "Your second step was turned off",
        preview: "Your password alone opens your account now.",
        title: "Your second step is off",
        words: [hello, "your password alone opens your account now."],
        button: { label: "Turn it on again", href: link(inside.secondStepSetup.href) },
        note: notYou,
      };
    case "recovery-codes":
      return {
        subject: "You have new recovery codes",
        preview: "The old ones don’t work any more.",
        title: "You have new recovery codes",
        words: [
          hello,
          "somebody who is signed in to your account has made new recovery codes. The old ones don’t work any more.",
        ],
        button: { label: "See how I sign in", href: link(inside.security.href) },
        note: notYou,
      };
    case "recovery-code-used":
      return {
        subject: "A recovery code was used",
        preview: `You have ${facts.left} left.`,
        title: "A recovery code was used",
        words: [
          hello,
          `somebody has signed in to your account with one of your recovery codes. You have ${facts.left} left.`,
        ],
        button: { label: "Make new codes", href: link(inside.recoveryCodes.href) },
        note: notYou,
      };
    case "invitation":
      return {
        subject: `${by} invites you to ${place}`,
        preview: `You come as ${role}. The link works until ${day}.`,
        title: `${by} invites you to ${place}`,
        words: [
          "Hello,",
          `${place} keeps its keys with ${site.name}. You come as ${role}. The link works until ${day}, and only for ${to}.`,
          ...(facts.note ? [`${by} writes: “${facts.note}”`] : []),
        ],
        button: { label: "See the invitation", href: withSecret(link(pages.invite.href), secret) },
        note: "If you don’t know who this is, leave it. Nobody hears that you have read it.",
      };
    case "payment-failed":
      return {
        subject: "A payment didn’t go through",
        preview: `Everything goes on until ${day}.`,
        title: "A payment didn’t go through",
        words: [
          hello,
          `your bank has refused the payment of ${sum} for ${place}. Everything goes on until ${day}.${facts.next ? ` We try once more on ${facts.next}.` : ""}`,
        ],
        button: { label: "Pay the bill", href: link(inside.payBill.href) },
        note: `Sign in to ${site.name} by yourself if you aren’t sure of this mail. We never ask for the number of a card in one.`,
      };
    case "plan-changed":
      return {
        subject: `${place} has another plan`,
        preview: `${plan}, from ${day}.`,
        title: `${place} has another plan`,
        words: [hello, `${by} has changed the plan of ${place}.`],
        facts: [
          { label: "Plan", value: plan },
          { label: "Paid today", value: sum },
          { label: "From", value: day },
        ],
        button: { label: "See the plan", href: link(inside.billing.href) },
        note: "Only owners can change it. If this is news to you, ask them.",
      };
    case "account-closed":
      return {
        subject: "Your account is closed",
        preview: "We delete what we have about you within 30 days.",
        title: "Your account is closed",
        words: [
          hello,
          `your account at ${site.name} is closed, and we delete what we have about you within 30 days. Until then, write to ${site.email} if it was a mistake.`,
        ],
        note: `If this wasn’t you, write to ${site.email} today.`,
      };
  }
}
