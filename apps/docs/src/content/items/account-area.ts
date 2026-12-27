import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "account-area",
  title: "Accounts and Billing",
  description: "Everything round an account: getting in, settings, a team, a plan and its bills.",
  category: "templates",
  keywords: [
    "authentication pages",
    "login and register",
    "account settings",
    "user management",
    "subscription management",
    "team members",
    "auth flow",
  ],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "The front",
      does: "Three doors in one house front: to sign in, to sign up, and for whoever was invited.",
      sections: [],
    },
    {
      path: "/sign-in",
      title: "Sign in",
      does: "Asks for address and password, says the same for a wrong name and a wrong password, and leads back to where somebody wanted to go.",
      sections: ["sign-in-card", "site-header-focus", "site-footer-app"],
    },
    {
      path: "/sign-in/code",
      title: "Second step",
      does: "The code of an app, a recovery code, or a code by mail when the device is new.",
      sections: ["two-step-challenge", "verify-code"],
    },
    {
      path: "/sign-up",
      title: "Sign up",
      does: "Makes an account, and never tells a stranger whether an address has one already.",
      sections: ["sign-up-card"],
    },
    {
      path: "/sign-up/inbox",
      title: "Check your mail",
      does: "Says where the mail went, sends it again after a while, and goes on by itself once the address is confirmed.",
      sections: ["check-inbox"],
    },
    {
      path: "/confirm",
      title: "Confirm an address",
      does: "Where the link out of the mail leads, for a new account and for a further address.",
      sections: [],
    },
    {
      path: "/forgot-password",
      title: "Forgot your password",
      does: "Sends a link, and answers the same for every address.",
      sections: ["forgot-password"],
    },
    {
      path: "/new-password",
      title: "New password",
      does: "Where that link leads: a new password, or a new link when the old one is used or too old.",
      sections: ["new-password"],
    },
    {
      path: "/invite",
      title: "Your invitation",
      does: "Who invites you where, and as what; for people with and without an account, and for whoever is signed in as somebody else.",
      sections: ["invite-accept"],
    },
    {
      path: "/help",
      title: "Locked out?",
      does: "What to do when a password, a phone or a mail is missing.",
      sections: [],
    },
    {
      path: "/terms",
      title: "Terms",
      does: "A sample of terms, to put your own in place of.",
      sections: [],
    },
    {
      path: "/privacy",
      title: "Privacy",
      does: "A sample that says truly what these pages keep, to put your own in place of.",
      sections: [],
    },
    {
      path: "/keys",
      title: "Keys",
      does: "The first page behind the door, where your own product begins.",
      sections: [],
    },
    {
      path: "/settings",
      title: "Settings",
      does: "All settings on one page, to search.",
      sections: ["settings-shell"],
    },
    {
      path: "/settings/profile",
      title: "Profile and account",
      does: "Name, picture and address, a second address, a telephone number, and the way out.",
      sections: ["settings-profile", "settings-account"],
    },
    {
      path: "/settings/profile/close",
      title: "Close your account",
      does: "Says what goes and what stays, and asks who it is before it closes an account for good.",
      sections: [],
    },
    {
      path: "/settings/security",
      title: "Security",
      does: "The password, the second step, the devices, and what happened lately.",
      sections: ["settings-security", "settings-password", "settings-sessions"],
    },
    {
      path: "/settings/security/second-step",
      title: "Set up a second step",
      does: "An app that shows codes, and the ten recovery codes.",
      sections: ["two-step-setup"],
    },
    {
      path: "/settings/security/recovery-codes",
      title: "Recovery codes",
      does: "Ten new ones to print or to put away.",
      sections: [],
    },
    {
      path: "/settings/appearance",
      title: "Appearance",
      does: "Light or dark, the size of the text, and how dates are written, for this browser or for the account.",
      sections: ["settings-appearance"],
    },
    {
      path: "/settings/notifications",
      title: "Notifications",
      does: "What somebody is told, by which way, a pause, and quiet hours.",
      sections: ["settings-notifications"],
    },
    {
      path: "/settings/members",
      title: "Members",
      does: "Who is in the place and what they may do, who was invited, and who asks. The last owner can't leave.",
      sections: ["settings-members", "invite-team"],
    },
    {
      path: "/settings/billing",
      title: "Plan and bills",
      does: "What is paid next, the card, the address for the bills, and what to do when a payment is missing.",
      sections: ["settings-billing"],
    },
    {
      path: "/settings/billing/bills",
      title: "All bills",
      does: "Every bill, and each of them on a sheet to print.",
      sections: [],
    },
    {
      path: "/settings/plan",
      title: "Change the plan",
      does: "Another plan, period or number of people, with today's sum from the server before anybody pays.",
      sections: ["settings-plans"],
    },
    {
      path: "/settings/plan/end",
      title: "End the plan",
      does: "When it ends, what is different then, and one button.",
      sections: [],
    },
    {
      path: "/sample",
      title: "All states",
      does: "A link to every state of every page, and all sixteen mails, for whoever builds with it.",
      sections: [],
    },
    {
      path: "/sample/card",
      title: "The page of your payment service",
      does: "Stands in for the page on which a payment service takes a card, so that no number of one ever comes through the site.",
      sections: [],
    },
  ],
  look: {
    pairing: "font-pairing-clear",
    settings: {
      brand: "indigo",
      gray: "sand",
      corners: "sharp",
      depth: "line",
      density: "normal",
      motion: "calm",
      text: "normal",
      contrast: "system",
    },
  },
  makeItYours: [
    {
      text: "Your sign-in, mail and payment services are connected in one file, `server/connect.ts`, which runs on the server alone. `lib/acts.ts` describes each function that they need, so no page has to change.",
    },
    {
      text: "Until then a stand-in answers. It can be slow, refuse, forget and answer twice, and `/sample` has a link into each state. It lies in a folder of its own, `stand-in`, and the readme says what goes with it.",
    },
    {
      text: "The readme lists what a server has to decide, and never the browser: who may do what, how often somebody may try, the last owner, and every sum.",
    },
    {
      text: "The name, the web address, every page and the shortest password stand in `content/site.ts`, the plans in `content/plans.ts`, the roles in `lib/rights.ts` and the sixteen mails in `mails/letters.ts`.",
    },
    {
      text: "The look stands in `content/look.ts` and `app/look.css`, and brick, stone and brass in `app/globals.css`, for day and for night. `colour` in `content/site.ts` and `app/icon.svg` don't follow a new colour by themselves.",
    },
    {
      text: "Passkeys, codes by text message, signing in with another provider and more than one place for each person aren't connected. The terms and the privacy notice are samples and no legal advice.",
    },
  ],
  size: {
    limit: 360_000,
    styles: 100_000,
    why: "Its pages hold some forty kinds of form, from a QR code and the fields for a code to a table of members, plans to compare and bills to print, and they share one file of styles. The forms of a settings page come after the page itself.",
  },
  accessibility:
    "Each page has one h1. What a server says is read out, and the focus goes to what somebody has to do next: the field that is wrong, the code, or the window that asks who is there. A session that ends keeps what was typed, and two minutes before its end the page asks whether somebody is still there.",
} as const satisfies Item;
