import type {
  PersonCardOwnProps,
  PersonLinksOwnProps,
  PersonMediaOwnProps,
  PersonNameOwnProps,
  PersonRoleOwnProps,
  PersonTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const person = {
  type: "Person",
  default: "that of the card",
  description: "Who it is about, outside of a card.",
} as const;

const labels = {
  type: "Partial<PersonLabels>",
  default: "in English",
  description:
    "The names of the links, as functions of the person's name and the link's label: email, phone, website and profile.",
} as const;

const cardProps: PropDocs<PersonCardOwnProps> = {
  person: {
    type: "Person",
    required: true,
    description:
      "Who it is: id and name, and if you have them role, text, pronouns, links, picture and href.",
  },
  layout: {
    type: '"top" | "start" | "over"',
    default: '"top"',
    description:
      "Where the picture is: above the words, beside them, or under them, with the name on the picture's foot.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the words, and of a picture that is round or beside them.",
  },
  ratio: {
    type: '"1/1" | "4/5" | "3/4"',
    default: '"4/5", and "1/1" beside the words',
    description: "The shape of the picture's box, which every photo is cut to.",
  },
  shape: {
    type: '"rounded" | "circle"',
    default: '"rounded"',
    description: "A circle is always 1/1, and has the words in the middle under it.",
  },
  show: {
    type: 'readonly ("role" | "text" | "links")[]',
    default: "all, and no text on a picture",
    description: "What stands in it besides the name.",
  },
  media: {
    type: "ReactNode",
    description: "A PersonMedia of your own in place of the picture. null for a card without one.",
  },
  href: {
    type: "string",
    default: "the person's href",
    description: "Makes the name a link whose surface covers the card.",
  },
  cover: {
    type: "boolean",
    default: "true",
    description:
      "The whole card opens the page. Without it only the name does, and people can select the text.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6 | null",
    default: "one below the title of its Section, else 3",
    description: "The level of the name. null makes it a paragraph, for a long list.",
  },
  labels,
};

const mediaProps: PropDocs<PersonMediaOwnProps> = {
  person,
  ratio: {
    type: '"1/1" | "4/5" | "3/4"',
    default: 'that of the card, else "4/5"',
    description: "The shape of the box.",
  },
  shape: {
    type: '"rounded" | "circle"',
    default: 'that of the card, else "rounded"',
    description: "A circle is always 1/1.",
  },
  priority: {
    type: "boolean",
    default: "false",
    description: "Loads the photo at once. For the first of a page.",
  },
};

const nameProps: PropDocs<PersonNameOwnProps> = {
  person,
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6 | null",
    default: "that of the card",
    description: "The level of the heading. null makes it a paragraph.",
  },
  href: {
    type: "string | null",
    default: "that of the card",
    description: "Where the name leads. null for nowhere.",
  },
};

const roleProps: PropDocs<PersonRoleOwnProps> = { person };

const textProps: PropDocs<PersonTextOwnProps> = {
  person,
  lines: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    description: "Cuts it after so many lines. By default it isn't cut.",
  },
};

const linksProps: PropDocs<PersonLinksOwnProps> = {
  person,
  links: {
    type: "readonly PersonLink[]",
    default: "those of the person",
    description: "Each has a kind and an href, and a label and an icon if you like.",
  },
  show: {
    type: '"icons" | "text"',
    default: '"icons"',
    description: "Buttons with an icon, or the address, the number and the site written out.",
  },
  labels,
};

export default {
  kind: "component",
  id: "person-parts",
  title: "Person Parts",
  description: "A colleague's picture, name, role and links, for team pages of every shape.",
  category: "data-display",
  keywords: ["team", "staff", "member", "profile card", "about us", "people", "employee", "crew"],
  imports: ["PersonCard"],
  usage: `const person = {
  id: "ines",
  name: "Ines Farrow",
  role: "Head of boats",
  picture: "/team/ines.jpg",
  focalPoint: { x: 0.5, y: 0.3 },
  links: [{ kind: "email", href: "ines@kelpworth.example" }],
} as const;

export function Head() {
  return <PersonCard person={person} />;
}`,
  examples: [
    "person-parts-basic",
    "person-parts-over",
    "person-parts-without-picture",
    "person-parts-linked",
    "person-parts-rows",
    "person-parts-one",
  ],
  exampleTitles: {
    "person-parts-over": "Name on the picture",
    "person-parts-without-picture": "Somebody without a picture",
    "person-parts-linked": "A card that opens a page",
    "person-parts-rows": "A long list",
    "person-parts-one": "One person alone",
  },
  notes: [
    {
      id: "pictures",
      title: "Pictures",
      text: "Every photo is cut to the shape of the box, so photos of different shapes don't pull a row apart. `focalPoint` says where the face is, so that it isn't cut off. For the image of your framework put an element in `picture`: it fills the box. Somebody without a picture gets their initials in a box of the same size, and so does somebody whose photo can't be loaded.",
      code: '<PersonCard\n  person={{ ...person, picture: <Image src="/team/ines.jpg" alt="" fill sizes="20rem" /> }}\n/>',
    },
    {
      id: "addresses",
      title: "Addresses",
      text: "An email address and a number stand in the page as you give them, and a bare one becomes a link by itself. A script that hides them from robots hides them from people too, first of all from those who use a keyboard or a screen reader. If you get too much mail, give an address for the whole team.",
    },
    {
      id: "networks",
      title: "Networks",
      text: "The library has no company's mark, so a `profile` shows a plain icon with its `label` beside it. Give the link the mark as its `icon`, and it is an icon button like the others, with the label in its name and its tooltip.",
      code: '{ kind: "profile", href: "https://social.example/@ines", label: "Harbour Social", icon: <HarbourMark /> }',
    },
    {
      id: "in-a-list",
      title: "In a list",
      text: "Several people are a list: put a `ul` around the cards and pass each `render={<li />}`. With thirty people or more, `headingLevel={null}` keeps their names out of the list of headings, which people use to find their way on a page.",
      code: "<ul>\n  {people.map((person) => (\n    <PersonCard key={person.id} person={person} render={<li />} headingLevel={null} />\n  ))}\n</ul>",
    },
    {
      id: "your-own-order",
      title: "An order of your own",
      text: "Children take the place of all the words. Keep the name first. `media` takes the place of the picture. A `Person` also has room for `team`, `place`, `timeZone`, `languages` and `bio`, which no part draws by itself: write them where your page needs them.",
      code: '<PersonCard person={person}>\n  <PersonName />\n  <PersonRole>\n    {person.role}, {person.place}\n  </PersonRole>\n  <PersonLinks show="text" />\n</PersonCard>',
    },
  ],
  props: [
    { component: "PersonCard", rows: cardProps, inherits: partsNote },
    { component: "PersonMedia", rows: mediaProps },
    { component: "PersonName", rows: nameProps },
    { component: "PersonRole", rows: roleProps },
    { component: "PersonText", rows: textProps },
    { component: "PersonLinks", rows: linksProps },
  ],
  variants: {
    axes: {
      layout: ["top", "start", "over"],
      size: ["sm", "md", "lg"],
      ratio: ["1/1", "4/5", "3/4"],
      shape: ["rounded", "circle"],
    },
    except: [
      { when: { shape: ["circle"], ratio: ["4/5", "3/4"] }, why: "A circle is always 1/1." },
      {
        when: { layout: ["over"], shape: ["circle"] },
        why: "The foot of a circle has no room for a name.",
      },
      {
        when: { layout: ["over"], size: ["sm"] },
        why: "A name on a picture needs the picture's width.",
      },
    ],
  },
  panel: {
    stage: "center",
    controls: {
      PersonCard: { cover: false, headingLevel: false },
      PersonMedia: { ratio: false, shape: false, priority: false },
      PersonName: { headingLevel: false, href: false },
      PersonText: { lines: false },
      PersonLinks: { show: false },
    },
  },
  accessibility:
    "The name is a heading one level below the title of the section, and comes first, though the eye sees the picture first. The picture has an empty alt, since the name says who it is. Each link has the person in its name, such as Write to Ines Farrow, so that a list of links makes sense; the buttons are 32px, and 44px where a finger points. They are always there, never only under a mouse. When the card opens a page, its one link is in the name and covers the card, and the other links lie above it. The price is that text under the cover can't be selected with a mouse: `cover={false}` gives that back. White words on a picture lie on a veil that keeps them readable on a white photo, and in forced colours on a plain ground. Names are marked so that browsers don't translate them.",
  size: {
    limit: 4000,
    why: "It is six parts that only make sense together, with the addresses, the names and the icons of four kinds of links.",
  },
  variables: [
    {
      name: "--glowyx-person-parts-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description:
        "The corner of a picture that isn't a circle, and of the ring round a card that is a link.",
      part: "person-media",
    },
  ],
} as const satisfies Item;
