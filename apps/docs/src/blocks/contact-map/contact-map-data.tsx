import type { PlaceFacts } from "glowyx-ui";
import { CarIcon, TrainFrontIcon } from "lucide-react";
import type { ReactNode } from "react";

export const text = {
  title: "Come by, the kettle is on",
  /** It says in words what the map shows, and it is the map's name for a screen reader too. */
  where: "The workshop is on Tern Street, between the station and the river.",
};

/** Everything about the place, once. Holidays are `overrides` of its hours. */
export const place: PlaceFacts = {
  name: "Wexcombe Joinery",
  kind: "shop",
  url: "https://wexcombe.example/",
  phone: "+44 1632 960 172",
  address: { lines: ["26 Tern Street"], city: "Brindlemoor", postcode: "ZZ4 7TN", country: "GB" },
  hours: {
    timeZone: "Europe/London",
    week: {
      1: [{ start: "08:00", end: "17:00" }],
      2: [{ start: "08:00", end: "17:00" }],
      3: [{ start: "08:00", end: "17:00" }],
      4: [{ start: "08:00", end: "19:00" }],
      5: [{ start: "08:00", end: "15:00" }],
    },
    overrides: [{ date: "2027-03-26", spans: [] }],
  },
};

export const locale = "en-GB";

/** A moment that stands still, so that our sample is always open. Delete it, and the reader's clock counts. */
export const at: string | null = "2027-03-11T14:20:00Z";

export interface StreetPlan {
  /** The width and the height of the drawing. 10 of its units are 1rem on the page. */
  size: readonly [width: number, height: number];
  /** Where your door is on it. Every width of the page keeps this point in sight. */
  door: readonly [x: number, y: number];
  /** The blocks between the streets, as one path. The streets are what is left free. */
  blocks?: string;
  /** Parks and squares. */
  green?: string;
  /** A river or a railway, as a line with its width. */
  water?: string;
  waterWidth?: number;
  /** The streets that go over it. */
  bridges?: string;
  names?: readonly { text: string; x: number; y: number; turn?: number }[];
  /** An `img` of a map in place of the paths, as large as `size` says. */
  picture?: ReactNode;
}

/**
 * Our town is made up. Draw your own in any vector program, or export a picture of a map, with some 480 units on either
 * side of your door, and 180 above and below.
 */
export const plan: StreetPlan | null = {
  size: [1080, 480],
  door: [590, 188],
  blocks: [
    "M0 0L69 0L67 70L0 75ZM87 0L138 0L141 65L85 70ZM156 0L259 0L257 59L159 65Z",
    "M277 0L327 0L330 56L275 59ZM345 0L436 0L435 52L348 56ZM454 0L519 0L515 51L453 52Z",
    "M537 0L627 0L624 50L533 51ZM645 0L710 0L707 51L642 50ZM728 0L762 0L763 52L725 51Z",
    "M780 0L883 0L881 55L781 52ZM901 0L978 0L976 58L899 55ZM996 0L1080 0L1080 62L994 59ZM0 93L67 88L66 110L0 111Z",
    "M85 88L141 83L142 109L84 110ZM159 83L257 77L255 108L160 109ZM275 77L330 74L333 108L273 108Z",
    "M348 74L435 70L434 109L351 108ZM453 70L515 69L510 111L452 109Z",
    "M533 69L624 68L621 115L528 111ZM642 68L707 69L704 118L639 115Z",
    "M725 69L763 70L764 121L722 118ZM899 73L975 76L973 133L897 127ZM993 77L1080 80L1080 141L991 134ZM0 129L66 128L64 184L0 188Z",
    "M84 128L142 127L145 181L82 184ZM160 127L255 126L253 178L163 181Z",
    "M273 126L333 126L337 176L271 178ZM351 126L434 127L433 176L355 176Z",
    "M452 127L510 129L506 177L451 176ZM528 129L621 133L619 180L524 177Z",
    "M639 133L704 136L701 183L637 180ZM722 136L764 139L765 186L719 183Z",
    "M782 139L879 145L876 178L783 186ZM897 145L972 150L971 172L894 176ZM990 151L1080 158L1080 172L989 171Z",
    "M82 202L145 199L148 272L80 270ZM163 199L253 196L250 274L166 272Z",
    "M271 196L337 194L342 275L268 274ZM355 194L433 194L432 275L360 275Z",
    "M451 194L506 195L499 270L450 275ZM524 195L619 198L615 237L517 265Z",
    "M166 290L250 292L247 309L168 308ZM633 309L698 291L694 350L630 352Z",
    "M716 287L766 282L768 347L712 350ZM784 282L874 276L871 343L786 347Z",
    "M0 369L60 376L59 396L0 399ZM448 373L494 373L491 389L448 389Z",
    "M512 373L612 370L610 390L509 389ZM630 370L694 368L692 392L628 390Z",
    "M712 368L768 365L768 394L710 392ZM786 365L871 361L869 397L786 394Z",
    "M889 361L967 357L966 401L887 397ZM985 356L1080 352L1080 406L984 402ZM989 270L1080 266L1080 334L986 338ZM0 417L59 414L57 480L0 480Z",
    "M170 411L246 409L244 480L172 480ZM264 409L348 407L352 480L262 480Z",
    "M366 407L430 407L428 480L370 480ZM448 407L491 407L486 480L446 480Z",
    "M509 407L610 408L607 480L504 480ZM628 408L692 410L688 480L625 480Z",
    "M710 410L768 412L770 480L706 480ZM786 412L869 415L867 480L788 480Z",
    "M887 415L965 419L963 480L885 480ZM983 420L1080 424L1080 480L981 480Z",
  ].join(""),
  green:
    "M781 70L881 73L879 127L782 121ZM0 206L64 202L62 270L0 268ZM892 276L970 271L968 339L889 343ZM77 414L152 411L154 480L75 480Z",
  water:
    "M0 330C20 332 80 341 120 344C160 347 200 349 240 348C280 347 320 344 360 338C400 332 440 324 480 314C520 304 560 291 600 280C640 269 680 256 720 246C760 236 800 228 840 222C880 216 920 213 960 212C1000 211 1040 211 1080 213",
  waterWidth: 52,
  bridges: "M71 295L69 383M351 296L356 384M626 229L622 317M886 172L883 260",
  names: [
    { text: "Tern Street", x: 450, y: 187 },
    { text: "Tern Street", x: 637, y: 190, turn: 2 },
    { text: "Market Way", x: 482, y: 64 },
    { text: "Old Quay", x: 455, y: 285 },
    { text: "Station", x: 672, y: 96, turn: 2 },
    { text: "River Arl", x: 236, y: 350, turn: 1 },
    { text: "River Arl", x: 800, y: 235, turn: -9 },
  ],
};

/**
 * The map of a service, such as OpenStreetMap, in place of the drawn one. It is asked for nothing until somebody
 * presses.
 */
export interface MapService {
  /** The address that the service gives for embedding. */
  src: string;
  /** Your visitor has said yes already, in your cookie notice. */
  allowed?: boolean;
  onAllow?: () => void;
}
export const service: MapService | null = null;

export interface Way {
  icon?: ReactNode;
  title: string;
  text: ReactNode;
}

/** How people get there. */
export const ways: readonly Way[] = [
  {
    icon: <TrainFrontIcon />,
    title: "By train",
    text: "Six minutes on foot from Brindlemoor station: down Market Way, then the second on the left.",
  },
  {
    icon: <CarIcon />,
    title: "By car or bicycle",
    text: "Two places in the yard, behind the green gate. Bicycles stand under the roof.",
  },
];

/** Leave it `null` if you don't know, and people read that they can ask. */
export const stepFree: ReactNode = "Two steps at the front door. A ramp leads in from the yard.";

export const labels = {
  /** The name of the table with the hours. */
  hours: "Opening hours",
  way: "Show the way",
  call: "Call",
  /** The name of that button, with the number. */
  callNamed: (phone: string) => `Call ${phone}`,
  address: "Address",
  /** The name of the map: with what it shows, in a sentence. */
  map: (where: string) => `Map. ${where}`,
  /** On the pin of the map. */
  pin: "Here we are",
  ways: "How to get here",
  stepFree: "Step-free",
  ask: (phone: string | null) =>
    phone ? `Ask us on ${phone}, and we tell you what to expect.` : "Ask us before you come.",
  /** The button over a map that isn't loaded yet, and what a press does. */
  show: (name: string) => `Load the map: ${name}`,
  load: "Load the map",
  notice: (host: string) => `This loads content from ${host}, which then knows your address.`,
  /** The words of the opening hours: see OpeningHours. */
  open: (time: string, day?: string) =>
    day ? `Open, closes ${day} at ${time}` : `Open, closes at ${time}`,
  closesSoon: (time: string) => `Closes soon, at ${time}`,
  opens: (time: string, day?: string) =>
    day ? `Closed, opens ${day} at ${time}` : `Closed, opens at ${time}`,
  closed: "Closed",
  /** Behind the time, for a reader whose clock shows another one. */
  localTime: "local time",
  closedDay: "Closed",
  everyDay: "Every day",
  to: "to",
  /** Days in a row with the same hours. */
  range: (start: string, end: string) => `${start} to ${end}`,
};
