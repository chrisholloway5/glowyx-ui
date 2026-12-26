/** Set when the site stands below a path, such as "/paper". */
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The address of a path of this site. */
export const addressOf = (path: `/${string}`) => `${base}${path}`;

/**
 * True for as long as this is Varrowby, which doesn't exist: the front page then stands on its own day, and the
 * pages that say something legal say that they are samples. Set it to `false` with your first own piece.
 */
export const isSample = true;

interface Masthead {
  day: string;
  night?: string;
}

/** Who you are, here and nowhere else. */
export const paper = {
  name: "Varrowby",
  motto: "Things made, mended and kept",
  /** For search engines, and for whoever is sent a link: 41 to 169 letters. */
  description:
    "The magazine of a small harbour town: how things are made, how they are mended, who still can, and what went wrong.",
  /** Where it stands on the web: for the sitemap, the feeds, the mails, and for links that people share. */
  url: "https://varrowby.example",
  /** Of the pictures beside a shared link, and of the bar around the page on a phone. White words stand on it. */
  colour: "#0c4a5b",
  /** The language of the texts and dates, and the zone of your clock. */
  locale: "en-GB",
  timeZone: "Europe/London",
  /** The quotation marks of your language, double and single. Write straight ones, and the page sets these. */
  quotes: ["“", "”", "‘", "’"],
  email: "post@varrowby.example",
  /**
   * The name as a picture in public/pictures/, for the head of the mails, which load no type: 1200 by 336, and
   * one for programs that are dark. Without your own write `masthead: null`, and the name stands there in letters.
   */
  masthead: { day: "masthead.png", night: "masthead-night.png" } as Masthead | null,
  /** Who answers for what stands here. Many countries ask for a name and an address. */
  publisher: {
    name: "Varrowby Magazine",
    lines: ["12 Quay Street", "Varrowby VR1 4QS"],
    editor: "Ruth Ansbury",
  },
  /** The year of the first issue. The last one comes from the newest piece. */
  since: 2016,
  /** The issue that is out, and until when letters for the next one are read. */
  issue: {
    number: 56,
    months: "May and June",
    pages: 96,
    next: "2026-07-01",
    letters: "2026-06-19",
  },
  /**
   * How high the water stands in the name on the front page, from 0 at the foot of its letters to 1 at their
   * top, and what that means. Here it is the tide. It may as well be how full your next issue is.
   */
  level: { height: 0.44, says: "Low water at ten to five" },
} as const;

/**
 * When the front page was put together. Yours is the moment of the build, so let your host build the site anew
 * after each change, and once in the early morning if you like the day above the name to be right.
 */
export const now = isSample ? "2026-06-09T14:45" : new Date().toISOString();
