import {
  BellIcon,
  Building2Icon,
  CableIcon,
  ChartColumnIcon,
  CircleUserRoundIcon,
  CreditCardIcon,
  KeyRoundIcon,
  LayersIcon,
  MailIcon,
  PaletteIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { ReactNode } from "react";

/** One thing that can be set on a page, for the search. */
export interface SettingsPlace {
  label: string;
  /** The `id` of its panel or its row on that page. */
  id: string;
  /** What else people call it, with spaces between the words. Nobody sees them. */
  words?: string;
}

export interface SettingsPage {
  label: string;
  href: string;
  icon: ReactNode;
  /** What is there, in one line. It stands under the page's title and in the list of all pages. */
  text: string;
  /** Who may open it: a name out of `rights`. Without one everybody may. */
  right?: string;
  /** Shows it, closed, to whoever may not open it, with whom to ask. Else it is left out for them. */
  ask?: boolean;
  places?: readonly SettingsPlace[];
}

export interface SettingsPageGroup {
  label: string;
  /** Whom a change here is for. It stands above the title of each of its pages. */
  scope: string;
  icon: ReactNode;
  pages: readonly SettingsPage[];
}

export const text = {
  title: "Settings",
  description: "What is yours, and what is everybody’s in Harbour Studio.",
};

/** The page that lists all others. On a phone it is the way in. */
export const home = "/settings";

/** The way out of the settings. */
export const leave = { label: "Back to your plans", href: "/plans" };

/**
 * Every page once. The column, the list on a phone and the search are all made from this, so a new page
 * is one more entry here.
 */
export const groups: readonly SettingsPageGroup[] = [
  {
    label: "You",
    scope: "Only for you",
    icon: <CircleUserRoundIcon />,
    pages: [
      {
        label: "Profile",
        href: "/settings/profile",
        icon: <CircleUserRoundIcon />,
        text: "Your name, your picture and what others see of you.",
        places: [
          { label: "Picture", id: "picture", words: "photo avatar image" },
          { label: "Short name", id: "handle", words: "username handle address" },
        ],
      },
      {
        label: "Account",
        href: "/settings/account",
        icon: <MailIcon />,
        text: "The address you sign in with, and where mail goes.",
        places: [
          { label: "Email address", id: "email", words: "mail login" },
          { label: "Phone number", id: "phone", words: "mobile text message" },
          { label: "Close your account", id: "close", words: "delete remove cancel leave" },
        ],
      },
      {
        label: "Appearance",
        href: "/settings/appearance",
        icon: <PaletteIcon />,
        text: "Light or dark, close or roomy, and how dates are written.",
        places: [
          { label: "Light or dark", id: "theme", words: "theme mode night colour color" },
          { label: "Size of the text", id: "text-size", words: "font zoom large" },
          { label: "Movement", id: "motion", words: "animation reduce" },
          { label: "Dates and numbers", id: "formats", words: "language locale time zone week" },
        ],
      },
      {
        label: "Notifications",
        href: "/settings/notifications",
        icon: <BellIcon />,
        text: "What we tell you, where, and when we keep quiet.",
        places: [{ label: "Quiet hours", id: "quiet", words: "do not disturb weekend night" }],
      },
      {
        label: "Assistant",
        href: "/settings/assistant",
        icon: <SparklesIcon />,
        text: "What it may do and touch, and what it remembers of you.",
        places: [
          { label: "Instructions", id: "instructions", words: "ai tone manner prompt" },
          { label: "Memory", id: "memory", words: "ai forget remember privacy" },
          { label: "What it may touch", id: "tools", words: "ai permissions calendar files" },
        ],
      },
      {
        label: "Security",
        href: "/settings/security",
        icon: <ShieldCheckIcon />,
        text: "How you sign in, and where you are signed in now.",
        places: [
          { label: "Password", id: "password", words: "change reset" },
          { label: "Second step", id: "second-step", words: "two factor 2fa code app" },
          { label: "Devices", id: "devices", words: "sessions sign out everywhere logout" },
        ],
      },
    ],
  },
  {
    label: "Harbour Studio",
    scope: "For all 9 people in Harbour Studio",
    icon: <Building2Icon />,
    pages: [
      {
        label: "General",
        href: "/settings/general",
        icon: <Building2Icon />,
        text: "The name and the address of the workspace, and its end.",
        right: "manage",
        places: [
          { label: "Name of the workspace", id: "workspace", words: "company team rename url" },
          { label: "Close the workspace", id: "end", words: "delete remove end" },
        ],
      },
      {
        label: "Members",
        href: "/settings/members",
        icon: <UsersRoundIcon />,
        text: "Who is here, what each may do, and who is invited.",
        right: "manage",
        ask: true,
        places: [{ label: "Invite people", id: "invite", words: "add colleague seat user" }],
      },
      {
        label: "Plan",
        href: "/settings/plan",
        icon: <LayersIcon />,
        text: "What your plan holds, and what another one would cost.",
        right: "pay",
        ask: true,
        places: [{ label: "Seats", id: "seats", words: "people upgrade downgrade" }],
      },
      {
        label: "Billing",
        href: "/settings/billing",
        icon: <CreditCardIcon />,
        text: "The card, the address on the bill, and all bills.",
        right: "pay",
        ask: true,
        places: [
          { label: "Card", id: "card", words: "payment pay bank" },
          { label: "Bills", id: "bills", words: "invoice receipt tax vat" },
        ],
      },
      {
        label: "Usage",
        href: "/settings/usage",
        icon: <ChartColumnIcon />,
        text: "How much of the plan is used this month.",
        right: "manage",
      },
    ],
  },
  {
    label: "Developers",
    scope: "For what is connected to Harbour Studio",
    icon: <CableIcon />,
    pages: [
      {
        label: "Keys",
        href: "/settings/keys",
        icon: <KeyRoundIcon />,
        text: "Keys with which programs of yours read and write plans.",
        right: "manage",
        places: [{ label: "New key", id: "new-key", words: "api token secret" }],
      },
      {
        label: "Connections",
        href: "/settings/connections",
        icon: <CableIcon />,
        text: "Calendars, chats and other services that belong together.",
        right: "manage",
        places: [{ label: "Calendars", id: "calendars", words: "sync integration" }],
      },
    ],
  },
];

/** What waits for somebody on a page, by its address. It stands beside the name of the page. */
export const marks: Readonly<Record<string, string>> = {};

/** Whom to ask for a page that one may not open. */
export const keeper = { name: "Ada Berg", href: "mailto:ada.berg@example.com" };

/** What stands in the page until you put your own into it. */
export const samplePage = {
  name: "Name and address",
  nameText: "Everybody in the workspace sees them, and so does whoever gets a link to a plan.",
  workspace: "Harbour Studio",
  handle: "harbour",
  site: "tolmere.example/",
  changedAt: "2026-05-12T13:20:00Z",
  changedBy: "Priyanka Venkataraghavan",
  end: "Close the workspace",
  endText:
    "All 9 people lose their way in at once. The plans and files can be fetched for 30 days, and are deleted after that.",
};

/** The language of the dates, and whose clock they go by. */
export const locale = "en-US";
export const timeZone = "Europe/London";

/** The words of its controls. */
export const labels = {
  skip: "Skip to the page",
  /** Names the list of pages, for a screen reader. */
  nav: "Settings",
  search: "Find a setting",
  clearSearch: "Clear the search",
  /** What the search found, for a screen reader, and above the hits. */
  found: (count: number) => (count === 1 ? "1 setting found" : `${count} settings found`),
  none: (words: string) => `No setting is called “${words}”.`,
  noneHint: "Try another word, or look through the pages.",
  /** After the name of a page that one may not open, for a screen reader. */
  closed: "closed for you",
  /** Beside the name of the open page while something on it isn't saved. */
  unsaved: (count: number) => (count === 1 ? "1 change not saved" : `${count} changes not saved`),
  noRight: (page: string) => `${page} is closed for you`,
  /** Below it. `name` is the keeper's. */
  noRightText: (name: string) =>
    `${name} looks after this page, and can let you in or change it for you.`,
  askKeeper: (name: string) => `Write to ${name}`,
  /** For a screen reader, while the page is on its way. */
  loading: "Loading the settings",
  /** The bar at the foot, for pages whose panels have `save="bar"`. */
  bar: {
    changes: (count: number | undefined) =>
      count === undefined
        ? "Not saved yet"
        : count === 1
          ? "1 change not saved"
          : `${count} changes not saved`,
    save: "Save",
    discard: "Take back",
    saved: "Saved",
    failed: "Nothing was saved. Try again.",
    invalid: (count: number) => (count === 1 ? "Look at 1 field" : `Look at ${count} fields`),
    show: "Show",
    discardTitle: "Take your changes back?",
    discardText: "Everything on this page goes back to how it was last saved.",
    leaveTitle: "Save before you go?",
    leaveText: "What you changed on this page is lost if you don’t.",
    keep: "Stay here",
  },
  /** The words of the sample page. */
  sample: {
    workspaceName: "Name",
    workspaceHandle: "Address",
    handleHint: "Old links go on working for 90 days.",
    changed: (when: string, by: string | undefined) =>
      `Last changed ${when}${by ? ` by ${by}` : ""}`,
    you: "you",
    save: "Save",
    saved: "This is a sample: nothing was saved.",
    nothing: "Nothing has changed",
    endAction: "Close it",
  },
};
