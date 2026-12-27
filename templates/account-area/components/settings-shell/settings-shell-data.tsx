import {
  BellIcon,
  CircleUserRoundIcon,
  CreditCardIcon,
  DoorOpenIcon,
  LayersIcon,
  PaletteIcon,
  ShieldCheckIcon,
  UsersRoundIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { inside, type Page, site } from "@/content/site";
import type { Right } from "@/lib/rights";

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
  right?: Right;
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
  title: inside.settings.title,
  description: "What is yours, and what counts for everybody in your place.",
};

/** The page that lists all others. On a phone it is the way in. */
export const home = inside.settings.href;

/** The way out of the settings. */
export const leave = { label: "Back to the keys", href: inside.keys.href };

const page = ({ title, description, href }: Page) => ({ label: title, href, text: description });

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
        ...page(inside.profile),
        icon: <CircleUserRoundIcon />,
        places: [
          { label: "Picture", id: "picture", words: "photo avatar image" },
          { label: "Short name", id: "handle", words: "username handle" },
          { label: "Email address", id: "email", words: "mail login account" },
          { label: "Phone number", id: "phone", words: "mobile" },
          { label: "Close your account", id: "close", words: "delete remove cancel leave" },
        ],
      },
      {
        ...page(inside.appearance),
        icon: <PaletteIcon />,
        places: [
          { label: "Dark mode", id: "theme", words: "night light colour color" },
          { label: "Text size", id: "text-size", words: "bigger larger font letters" },
          { label: "Movement", id: "motion", words: "animation still reduced" },
          { label: "Time zone", id: "formats", words: "language date clock" },
        ],
      },
      {
        ...page(inside.notifications),
        icon: <BellIcon />,
        places: [
          { label: "Pause everything", id: "pause", words: "mute silence" },
          { label: "Quiet hours", id: "quiet", words: "night weekend summary" },
        ],
      },
      {
        ...page(inside.security),
        icon: <ShieldCheckIcon />,
        places: [
          { label: "Second step", id: "second-step", words: "two factor 2fa code app" },
          { label: "Password", id: "password", words: "change reset" },
          { label: "Devices", id: "devices", words: "sessions sign out everywhere logout" },
        ],
      },
    ],
  },
  {
    label: "Your place",
    scope: "For everybody in your place",
    icon: <DoorOpenIcon />,
    pages: [
      {
        ...page(inside.members),
        icon: <UsersRoundIcon />,
        places: [
          { label: "Invite people", id: "invite", words: "add user team mail" },
          { label: "Leave the place", id: "members", words: "quit exit" },
        ],
      },
      {
        ...page(inside.billing),
        icon: <CreditCardIcon />,
        right: "bills",
        ask: true,
        places: [
          { label: "Card", id: "card", words: "payment method credit debit" },
          { label: "What stands on the bills", id: "bill-to", words: "tax vat company address" },
          { label: "Bills", id: "bills", words: "invoice receipt" },
        ],
      },
      {
        ...page(inside.plan),
        icon: <LayersIcon />,
        right: "plan",
        ask: true,
        places: [
          { label: "Number of people", id: "seats", words: "seats users more" },
          { label: "End the plan", id: "plans", words: "cancel stop subscription" },
        ],
      },
    ],
  },
];

/** What waits for somebody on a page, by its address. The page passes what the server says. */
export const marks: Readonly<Record<string, string>> = {};

/** Whom to ask for a page that one may not open. The page passes an owner. */
export const keeper = { name: "An owner", href: inside.keys.href };

/** What stands in a page that has nothing in it yet. No page of ours is like that. */
export const samplePage = {};

/** The language of the dates, and whose clock they go by. */
export const locale = site.locale;
export const timeZone = site.timeZone;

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
  /** The words of the sample page, which none of ours is. */
  sample: {},
};
