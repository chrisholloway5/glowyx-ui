import { type PlaceFacts, SampleLogo } from "glowyx-ui";
import type { ReactNode } from "react";

export interface FooterLink {
  label: string;
  href: string;
}

export const text = {
  /** When somebody answers. A promise, so only one that you keep. */
  replies: "Somebody answers until six, and after that the machine does.",
  /** Where the door is, in words: what the plan shows. */
  where: "On Mill Lane, near the bridge. Ring at the blue door.",
  /** The year as text: a clock would write another one on the server than in the browser each New Year's Eve. */
  rights: "© 2027 Wexcombe Electrics",
};

/**
 * One record for the hours, the address and the ways to reach you. Hand it to the page that says where you are too, and
 * the two always agree. A lunch break is a day with two spans, and a holiday one of the `overrides`: it stands below the week in the seven days before.
 */
export const place: PlaceFacts = {
  name: "Wexcombe Electrics",
  kind: "service",
  url: "https://wexcombe-electrics.example/",
  phone: "+44 1632 960 118",
  email: "bench@wexcombe-electrics.example",
  address: { lines: ["11 Mill Lane"], city: "Wexcombe", postcode: "ZZ9 3QF", country: "GB" },
  hours: {
    timeZone: "Europe/London",
    week: {
      1: [
        { start: "08:00", end: "12:30" },
        { start: "13:30", end: "18:00" },
      ],
      2: [
        { start: "08:00", end: "12:30" },
        { start: "13:30", end: "18:00" },
      ],
      3: [
        { start: "08:00", end: "12:30" },
        { start: "13:30", end: "18:00" },
      ],
      4: [
        { start: "08:00", end: "12:30" },
        { start: "13:30", end: "18:00" },
      ],
      5: [{ start: "08:00", end: "14:00" }],
    },
    overrides: [{ date: "2027-03-26", spans: [], label: "Good Friday" }],
  },
};

/** Your other doors, each with its own record. Their hours stand on their own pages. */
export const others: readonly PlaceFacts[] = [];

export const locale = "en-GB";

/** A moment that stands still, so that our sample always says the same. Delete it, and the reader's clock counts. */
export const at: string | null = "2027-03-23T10:40:00Z";

/** An `img` with the company's name as its `alt` does as well. */
export const brand: ReactNode = <SampleLogo name="Wexcombe" mark={5} size="sm" />;

/** What the law asks for in your country. */
export const legal: readonly FooterLink[] = [
  { label: "Terms", href: "#terms" },
  { label: "Privacy", href: "#privacy" },
  { label: "Accessibility", href: "#accessibility" },
];

export interface SmallPlan {
  /** The width and the height of the drawing. 10 of its units are 1rem on the page. */
  size: readonly [width: number, height: number];
  /** Where your door is on it. It stands in the middle of what is seen. */
  door: readonly [x: number, y: number];
  /** The blocks between the streets, as one path. */
  blocks: string;
  green?: string;
  /** A river as a line, with its width. */
  water?: string;
  waterWidth?: number;
  bridges?: string;
  names?: readonly { text: string; x: number; y: number; turn?: number }[];
}

/** A plan of your streets, drawn with the page: no map service, and so no question about cookies. Ours is made up. */
export const plan: SmallPlan | null = {
  size: [640, 360],
  door: [330, 190],
  blocks: [
    "M0 0L82 0L83 43L0 36ZM100 0L156 0L153 48L101 43ZM174 0L242 0L241 54L171 48Z",
    "M260 0L289 0L292 56L259 54ZM307 0L381 0L383 59L310 56ZM399 0L480 0L478 41L401 58Z",
    "M498 0L578 0L572 28L496 38ZM596 0L640 0L640 26L590 27ZM0 54L83 61L83 84L0 71Z",
    "M101 61L153 66L149 90L101 86ZM171 66L241 72L241 88L167 91ZM313 156L385 140L387 178L316 176Z",
    "M403 136L477 130L476 178L405 178ZM495 130L567 131L561 177L494 178Z",
    "M585 131L640 131L640 176L579 177ZM0 174L84 181L85 228L0 220Z",
    "M102 181L146 186L142 231L103 228ZM164 186L241 191L240 236L160 231Z",
    "M259 191L298 194L302 236L258 236ZM579 195L640 194L640 221L574 227Z",
    "M0 238L85 246L85 284L0 284ZM103 246L142 249L139 284L103 284Z",
    "M160 249L240 254L240 285L157 284ZM258 254L302 254L304 287L258 285Z",
    "M320 254L388 253L390 290L322 287ZM406 253L475 250L473 293L408 290Z",
    "M493 250L556 245L550 297L491 293ZM574 245L640 239L640 301L568 297Z",
    "M0 302L85 302L86 360L0 360ZM103 302L139 302L135 360L104 360Z",
    "M157 302L240 303L239 360L153 360ZM258 303L304 305L308 360L257 360Z",
    "M322 305L390 308L392 360L326 360ZM408 308L473 311L472 360L410 360Z",
    "M491 311L550 315L545 360L490 360ZM568 315L640 319L640 360L563 360Z",
  ].join(""),
  green:
    "M316 194L387 196L388 235L320 236ZM405 196L476 196L475 232L406 235ZM494 196L561 195L556 227L493 232Z",
  water:
    "M0 110C13 112 53 120 80 123C107 126 133 129 160 130C187 131 213 130 240 127C267 125 293 120 320 115C347 110 373 104 400 98C427 92 453 85 480 80C507 75 533 71 560 68C587 66 627 66 640 65",
  waterWidth: 52,
  bridges: "M92 80L93 168M302 74L306 162M585 23L577 111",
  names: [
    { text: "Mill Lane", x: 208, y: 181, turn: 3 },
    { text: "Mill Lane", x: 448, y: 186 },
    { text: "River Wex", x: 180, y: 129 },
    { text: "Smith Row", x: 200, y: 243, turn: 3 },
  ],
};

export const labels = {
  hours: "Opening hours",
  reach: "Reach us",
  visit: "Where we are",
  other: "Also here",
  /** The two large buttons of a phone. */
  ring: "Ring",
  ringNamed: (phone: string) => `Ring ${phone}`,
  way: "Way there",
  /** The name of that link, with the street. */
  wayNamed: (street: string) => `Way there, to ${street}`,
  phone: "Phone",
  email: "Email",
  copyEmail: "Copy email address",
  address: "Address",
  /** The name of the plan: what it shows, in a sentence. */
  map: (where: string) => `Map. ${where}`,
  legal: "Legal",
  /** The words of the hours: see OpeningHours. */
  closedDay: "Closed",
  everyDay: "Every day",
  to: "to",
  /** Days in a row with the same hours. */
  range: (start: string, end: string) => `${start} to ${end}`,
  home: "Home",
};
