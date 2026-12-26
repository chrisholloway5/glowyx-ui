/** What people can choose from. The words for them stand in `labels.kinds`. */
export type Kind = "page" | "help" | "news" | "file" | "person";

export interface Result {
  title: string;
  /** Where it leads, such as "/waste/missed". The parts of it stand below the title. */
  href: string;
  kind: Kind;
  /** As much of the page as you have. Two lines round the first word that was found are shown. */
  text: string;
  /** The day, where it matters: "2026-08-24". */
  date?: string;
  /** Of a file, in bytes. */
  size?: number;
}

/** An answer that you have written yourself, for what is asked most. */
export interface BestAnswer {
  title: string;
  text: string;
  link: { label: string; href: string };
}

export interface Answer {
  /** Those of this page, the best first. */
  results: readonly Result[];
  /** How many there are of each kind, for these words, whichever kind is chosen. */
  counts: Partial<Record<Kind, number>>;
  /** The words that were looked for, if they aren't those that were typed: they are marked. */
  words?: readonly string[];
  best?: BestAnswer | null;
  /** When nothing is found: other words that find something. */
  near?: readonly string[];
}

export type Search = (
  query: string,
  asked: { kind: Kind | null; page: number; signal: AbortSignal },
) => Promise<Answer>;

/** The language of the numbers and the days. */
export const locale = "en-GB";

/** What the sample has looked for. Set it to "": your page begins with the words in its address. */
export const startWith = "bins";

/** How many stand on a page. Your `search` has to give as many. */
export const perPage = 10;

export const text = {
  title: "Search",
};

/** For somebody who has found nothing. */
export const popular: readonly { label: string; href: string }[] = [
  { label: "Pay your council tax", href: "/council-tax/pay" },
  { label: "Parking permits", href: "/parking/permits" },
  { label: "Report a hole in the road", href: "/roads/report" },
  { label: "School holidays", href: "/schools/holidays" },
];

export const ask = {
  text: "Our desk knows who can help, on weekdays from 9 to 5.",
  links: [
    { label: "01632 960 018", href: "tel:+441632960018" },
    { label: "desk@brindlemoor.example", href: "mailto:desk@brindlemoor.example" },
  ],
};

/** Words that somebody has put into quotes get no second ones. */
const quoted = (words: string) => (/^["“„«].*["“”»]$/.test(words) ? words : `“${words}”`);

export const labels = {
  /** Stands above the field. */
  field: "What are you looking for?",
  clear: "Clear the words",
  searching: "Searching",
  /** Names the chips. */
  kindsLabel: "Show",
  all: "Everything",
  /** What a chip says, and what a single one of them is. Leave out what you don't have. */
  kinds: {
    page: { all: "Pages", one: "Page" },
    help: { all: "Help", one: "Help" },
    news: { all: "News", one: "News" },
    file: { all: "Files", one: "File" },
    person: { all: "People", one: "Person" },
  } as Partial<Record<Kind, { all: string; one: string }>>,
  /** `count` is written already, `number` is for the plural. */
  found: (count: string, words: string, number: number) =>
    `${count} ${number === 1 ? "result" : "results"} for ${quoted(words)}`,
  /** The title of the browser's tab. */
  tab: (words: string) => `${words} – Search – Brindlemoor Council`,
  best: "Best answer",
  file: (kind: string, size: string | null) => (size ? `${kind}, ${size}` : kind),
  empty: "Pages that many people look for",
  short: "Type one letter more",
  nothing: (words: string) => `Nothing found for ${quoted(words)}`,
  nothingIn: (kind: string, words: string) => `Nothing for ${quoted(words)} in ${kind}`,
  showAll: (count: string) => `Show all ${count}`,
  near: "These words find something",
  popular: "Or go to a page that many people look for",
  ask: "Or ask a person",
  failed: "The search doesn’t answer",
  failedText: "Your words are still in the field. Try again in a moment.",
  retry: "Try again",
  pages: "Pages of results",
  previous: "Previous",
  next: "Next",
  page: (page: string) => `Page ${page}`,
  morePages: "More pages",
};
