import { GITHUB_URL, sourceUrl } from "./site.ts";

/**
 * What people look for and has no page here. Search shows the note only while none of our names fits
 * what was typed. Once a piece goes by one of the names, dialog-rows.test.ts asks to take it out.
 * Plain data, for the browser too.
 */
export interface NotHere {
  /** What people type, as `normalise` writes it. */
  names: readonly string[];
  /** What to take instead. */
  note: string;
  /** Where that is, on the site or elsewhere. */
  href: string;
  /** What is there, behind “Go to”. */
  title: string;
}

const brands = ["apple", "facebook", "github", "google", "instagram", "linkedin", "youtube"];

export const notHere: readonly NotHere[] = [
  {
    names: ["rich text editor", "text editor", "wysiwyg", "markdown editor"],
    note: "There’s no editor for formatted text yet. A Textarea takes plain text, and grows with it.",
    href: "/docs/components/textarea/",
    title: "Textarea",
  },
  {
    names: ["tree view", "treeview", "file tree"],
    note: "There’s no ready-made tree yet. useTree holds the state and the keys for one of your own.",
    href: "/docs/hooks/use-tree/",
    title: "useTree",
  },
  {
    names: [
      "login",
      "login form",
      "login page",
      "sign in form",
      "sign in page",
      "sign up form",
      "sign up page",
      "register",
      "auth",
      "authentication",
    ],
    note: "There’s no login page to copy yet. A Form with an Email Field and a Password Field makes one.",
    href: "/docs/components/password-field/",
    title: "Password Field",
  },
  {
    names: [
      "pricing page",
      "pricing section",
      "pricing table",
      "hero section",
      "features section",
      "team section",
      "profile page",
    ],
    note: "There’s no such section to copy yet. Templates shows those that are there.",
    href: "/docs/blocks/",
    title: "Templates",
  },
  {
    names: ["event calendar", "calendar with events", "full calendar", "fullcalendar", "scheduler"],
    note: "There’s no calendar of events yet. Calendar chooses days, and can say something under each.",
    href: "/docs/components/calendar/",
    title: "Calendar",
  },
  {
    names: ["zod", "yup", "react hook form", "formik"],
    note: "Form needs no form library. A Field’s validate function may ask any, and FieldError shows what it says.",
    href: "/docs/components/form/",
    title: "Form",
  },
  {
    names: [
      "brand icons",
      "brand logos",
      "social icons",
      ...brands.flatMap((brand) => [`${brand} icon`, `${brand} logo`]),
    ],
    note: "Logos of brands aren’t among our icons. Simple Icons has them.",
    href: "https://simpleicons.org",
    title: "Simple Icons",
  },
  {
    names: ["changelog", "release notes", "releases"],
    note: "What each version changed is in the changelog, on GitHub.",
    href: sourceUrl("packages/ui/CHANGELOG.md"),
    title: "the changelog",
  },
  {
    names: ["license", "mit"],
    note: "Glowyx UI is free and MIT licensed, for paid work too.",
    href: sourceUrl("LICENSE"),
    title: "the licence",
  },
  {
    names: ["github", "repository"],
    note: "The source, the issues and the wiki are on GitHub.",
    href: GITHUB_URL,
    title: "GitHub",
  },
];
