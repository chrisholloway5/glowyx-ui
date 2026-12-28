import type { ContactDetailOwnProps, ContactDetailsOwnProps, PlaceFacts } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const list: PropDocs<ContactDetailsOwnProps> = {
  place: {
    type: "PlaceFacts",
    description: "The record of the place. Its fields are below. A fact it lacks leaves no gap.",
  },
  show: {
    type: 'readonly ("phone" | "emergency" | "email" | "address" | "area" | "hours")[]',
    default: "all, in this order",
    description: "Which of the place's facts, in which order.",
  },
  notes: {
    type: "Partial<Record<ContactFact, ReactNode>>",
    description: "A line below a fact: when you answer an email, or what a call costs.",
  },
  layout: {
    type: '"rows" | "grid"',
    default: '"rows"',
    description:
      "One below the other, or beside each other: two in a line, and three or four where they have room.",
  },
  icons: {
    type: "boolean",
    default: "true",
    description: "Draws an icon for each. The words stand there with and without it.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The text, 14 or 16px." },
  copy: {
    type: "boolean",
    default: "true",
    description: "Shows the buttons that copy the email and the address of the place.",
  },
  from: {
    type: "string",
    description:
      'The country your visitors are in, such as "GB". Its name is left out of the address, as on a letter that stays inside it.',
  },
  directionsHref: {
    type: "string | false",
    default: "Google Maps",
    description: "Where the link below the address leads: to a map of your choice, or nowhere.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the country's name, the days and the times. By default the country is in English, and the hours are in the reader's own language.",
  },
  labels: {
    type: "Partial<ContactDetailsLabels>",
    default: "in English",
    description:
      "Your own words: phone, emergency, email, address, area, hours, call, directions, copyEmail and copyAddress.",
  },
  children: {
    type: "ReactNode",
    description: "More of them, as ContactDetails of your own, after those of the place.",
  },
};

const detail: PropDocs<ContactDetailOwnProps> = {
  kind: {
    type: '"phone" | "email" | "address" | "hours" | "chat" | "other"',
    default: '"other"',
    description:
      "What it is. A phone number and an email address as text become links, and the text of an address keeps its line breaks.",
  },
  term: { type: "ReactNode", default: "the kind's, in English", description: "The word above it." },
  note: { type: "ReactNode", description: "A line below it." },
  href: {
    type: "string",
    default: "to call or to write",
    description: "Where a press leads. An address stays text and gets a link below it.",
  },
  label: {
    type: "string",
    default: '"Call" and the number, "Get directions"',
    description: "What the link is called. Any other is called by its text.",
  },
  copy: {
    type: "boolean | string",
    default: "true for an email and an address",
    description: "A button that copies the text, or another one that you give.",
  },
  copyLabel: {
    type: "string",
    default: '"Copy email address", "Copy address", "Copy phone number"',
    description: "What that button is called.",
  },
  icon: { type: "ReactNode", description: "An icon in place of the kind's." },
};

const facts: PropDocs<PlaceFacts> = {
  name: { type: "string", required: true, description: "What the place is called." },
  kind: {
    type: '"restaurant" | "practice" | "shop" | "gym" | "hotel" | "service" | "venue"',
    required: true,
    description: "What it is. The list doesn't show it; search engines ask for it.",
  },
  url: { type: "string", required: true, description: "The place's own page." },
  phone: {
    type: "string",
    description:
      "In the groups it is read in. Without a calling code, the link takes that of the address.",
  },
  emergencyPhone: { type: "string", description: "For what can't wait until the place opens." },
  email: { type: "string", description: "The address people write to." },
  address: {
    type: "PlaceAddress",
    description:
      "lines (street and number, and what comes before the city), city, region, postcode and country, in two letters.",
  },
  area: { type: "readonly string[]", description: "Where you come to people, by name." },
  latitude: { type: "number", description: "With longitude, the exact place for the map." },
  longitude: { type: "number", description: "With latitude." },
  hours: {
    type: "WeeklyHours",
    description: "The time zone and the hours of the week, as Opening Hours takes them.",
  },
  timeZone: { type: "string", description: "Only needed without hours. The list doesn't show it." },
};

export default {
  kind: "component",
  id: "contact-details",
  title: "Contact Details",
  description: "Phone, email, address and hours as facts people can press, copy and read.",
  category: "data-display",
  keywords: [
    "contact page",
    "phone number",
    "telephone",
    "email address",
    "directions",
    "business details",
    "footer",
  ],
  imports: ["ContactDetail", "ContactDetails"],
  usage: `<ContactDetails
  from="GB"
  place={{
    name: "Kelpworth Boats",
    kind: "shop",
    url: "https://kelpworth.example/",
    phone: "0117 496 0114",
    email: "yard@kelpworth.example",
    address: { lines: ["4 Quayside Row"], city: "Bristol", postcode: "BS1 4ST", country: "GB" },
  }}
>
  <ContactDetail term="Parking">Behind the yard, for three cars</ContactDetail>
</ContactDetails>`,
  examples: [
    "contact-details-rows",
    "contact-details-grid",
    "contact-details-two-places",
    "contact-details-own",
  ],
  exampleTitles: {
    "contact-details-rows": "All facts of one place",
    "contact-details-grid": "Beside each other",
    "contact-details-two-places": "Two places",
    "contact-details-own": "Facts of your own",
  },
  panel: {
    example: "contact-details-rows",
    controls: { ContactDetails: { notes: false, from: false, directionsHref: false } },
  },
  notes: [
    {
      id: "numbers",
      title: "Numbers that can be called",
      text: "The number stands there as you wrote it. Its link has no spaces and brackets, which some phones refuse, and it has the country's code, taken from the address where the number has none, so that people abroad reach you too. A text that isn't one number in digits is shown without a link, and the console says so while you build. For 0800 FLOWERS give the digits in `href`.",
      code: '<ContactDetail kind="phone" href="tel:08003569377">\n  0800 FLOWERS\n</ContactDetail>',
    },
    {
      id: "email",
      title: "The address itself",
      text: "An email link opens nothing on many computers at work. So the address always stands there to read, with a button that copies it. A long one breaks before the @ first.",
    },
    {
      id: "hours",
      title: "Open or closed",
      text: "The hours are an Opening Hours. The server's HTML has the hours of the week and doesn't say whether it is open: that comes with the first look at a clock, in the time zone of the place. Around it, a DateSettingsProvider with `now` tells the server the time too. For other words in that sentence, leave `hours` out of `show` and give an Opening Hours of your own.",
      code: '<ContactDetails place={place} show={["phone", "email", "address"]}>\n  <ContactDetail kind="hours" term="Öffnungszeiten">\n    <OpeningHours hours={place.hours} locale="de-DE" labels={labels} />\n  </ContactDetail>\n</ContactDetails>',
    },
    {
      id: "map",
      title: "The way there",
      text: "The link leads to the coordinates, or else to the address, on Google Maps, which phones open in its app. Nothing is asked of the map before somebody presses it. Give `directionsHref` for another map, or `false` for no link.",
    },
    {
      id: "server",
      title: "In a server component",
      text: "The list has no state and sends no code of its own. Only the copy buttons and the hours are drawn again in the browser.",
    },
  ],
  props: [
    { component: "ContactDetails", rows: list, inherits: partsNote },
    { component: "ContactDetail", rows: detail, inherits: partsNote },
    { component: "PlaceFacts", rows: facts },
  ],
  variants: {
    axes: { layout: ["rows", "grid"], icons: ["icons", "no icons"], size: ["sm", "md"] },
  },
  accessibility:
    "A real list of terms, `dl`, whose words stand there with and without an icon; the icons are hidden from screen readers. The link of a number reads “Call 0117 496 0114”, that of a map “Get directions: 4 Quayside Row”, so that two places can be told apart, and each copy button says what it copies. The address is an `address` element with a line each, and each line keeps its own direction. Numbers read from left to right on every page.",
  variables: [
    {
      name: "--glowyx-contact-details-gap",
      default: "1.5rem",
      description: "The space between two rows.",
    },
  ],
} as const satisfies Item;
