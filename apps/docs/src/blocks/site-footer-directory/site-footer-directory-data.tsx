import { SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface FooterLink {
  label: string;
  href: string;
}

export interface DirectoryGroup {
  heading: string;
  /** The first eight are shown, and the field finds the others too. */
  links: readonly FooterLink[];
  /** The page about all of it, as the last link: "All about schools". */
  all?: FooterLink;
}

export const text = {
  rights: "© 2026 Brindlemoor Council",
};

export const labels = {
  /** The name of the part with all groups, for a screen reader. */
  links: "Footer",
  /** What a screen reader hears after the name in the logo. */
  home: "Home",
  /** The field's name, and what stands in it while it is empty. */
  find: "Find a page",
  clear: "Clear the field",
  /** Below the field. */
  total: (pages: number) => `${pages} pages`,
  found: (pages: number, total: number) => `${pages} of ${total} pages`,
  /** In place of the groups. */
  nothing: (query: string) => `None of these pages is called “${query}”.`,
  /** The button after it, for a site with a search. */
  searchAll: "Search the whole site",
};

/** An `img` with the name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Brindlemoor" mark={10} />;

/** The page with every page, or `null`. */
export const siteMap: FooterLink | null = { label: "The full site map", href: "#site-map" };

const page = (label: string): FooterLink => ({
  label,
  href: `#${label.toLowerCase().replace(/[^a-z]+/g, "-")}`,
});

/** Six to twelve, in the order in which people ask for them. Call pages what people call them: "Bins", not "Waste". */
export const groups: readonly DirectoryGroup[] = [
  {
    heading: "Bins and recycling",
    links: [
      "Which bin, which day",
      "What goes in which bin",
      "A bin that wasn't emptied",
      "Order a new bin",
      "Large things and furniture",
      "Garden waste",
      "The two recycling yards",
    ].map(page),
    all: page("All about bins"),
  },
  {
    heading: "Council tax",
    links: [
      "Pay your bill",
      "Tell us that you are moving",
      "Pay less if you live alone",
      "Help when money is short",
      "What the tax pays for",
    ].map(page),
    all: page("All about council tax"),
  },
  {
    heading: "Schools",
    links: [
      "Find a school",
      "Apply for a place",
      "Term dates",
      "Free school meals",
      "The bus to school",
      "Help for special needs",
      "Change to another school",
      "After-school clubs",
      "School uniforms on loan",
      "Governors",
    ].map(page),
    all: page("All about schools"),
  },
  {
    heading: "Streets and parking",
    links: [
      "Report a hole in the road",
      "Report a street light",
      "A permit for residents",
      "Pay a parking fine",
      "Say why a fine is wrong",
      "Roadworks this week",
      "Snow and ice",
    ].map(page),
    all: page("All about streets"),
  },
  {
    heading: "Planning and building",
    links: [
      "Look up an application",
      "Comment on a plan",
      "Do I need permission?",
      "Trees that are protected",
      "Old and listed houses",
    ].map(page),
    all: page("All about planning"),
  },
  {
    heading: "Housing",
    links: [
      "Apply for a home",
      "Repairs in a council home",
      "Trouble with a landlord",
      "I am losing my home",
      "Empty houses",
    ].map(page),
    all: page("All about housing"),
  },
  {
    heading: "Libraries",
    links: [
      "Opening hours",
      "Join the library",
      "Renew a book",
      "Books that come to your door",
      "Computers and printing",
      "Reading groups",
    ].map(page),
    all: page("All about libraries"),
  },
  {
    heading: "Parks and sport",
    links: [
      "Parks and playgrounds",
      "Swimming times",
      "Rent a pitch",
      "Allotments",
      "Walks from the station",
    ].map(page),
    all: page("All about parks"),
  },
  {
    heading: "Births, deaths, weddings",
    links: [
      "Register a birth",
      "Register a death",
      "Book a wedding room",
      "Copies of certificates",
    ].map(page),
    all: page("All about registering"),
  },
  {
    heading: "Your council",
    links: [
      "Who speaks for your street",
      "Meetings you can come to",
      "Register to vote",
      "Work for us",
      "Complain, or say thank you",
      "How we spend money",
    ].map(page),
    all: page("All about the council"),
  },
];

/** Other sites of yours, in one line, or `null`. */
export const sisters: { heading: string; links: readonly FooterLink[] } | null = {
  heading: "Also run by us",
  links: [
    { label: "Brindlemoor Theatre", href: "#theatre" },
    { label: "The Mill Museum", href: "#museum" },
    { label: "Moor Lane Market", href: "#market" },
  ],
};

export const legal: readonly FooterLink[] = [
  { label: "Privacy", href: "#privacy" },
  { label: "Accessibility", href: "#accessibility" },
  { label: "Contact", href: "#contact" },
];
