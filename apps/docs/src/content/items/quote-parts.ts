import type {
  TestimonialFigureOwnProps,
  TestimonialPersonOwnProps,
  TestimonialSourceOwnProps,
  TestimonialTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const quote = {
  type: "Testimonial",
  default: "that of the figure",
  description: "What was said and by whom, outside of a figure.",
} as const;

const figureProps: PropDocs<TestimonialFigureOwnProps> = {
  quote: {
    type: "Testimonial",
    required: true,
    description:
      "What was said and by whom: id, text and person, and if you have them highlight, source, date, lang, disclosure and sample.",
  },
  align: {
    type: '"start" | "center"',
    default: '"start"',
    description: "Where the words stand. In the centre the portrait is above the name.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the words. lg is for one quote alone on the page.",
  },
  surface: {
    type: '"plain" | "card" | "muted"',
    default: '"plain"',
    description: "What it stands on: the page, a card, or a quiet ground.",
  },
  marks: {
    type: '"none" | "language"',
    default: '"none"',
    description: "Quotation marks around the words, those of their language.",
  },
  maxLines: {
    type: "number",
    description: "Cuts the words after so many lines, and adds a button that shows the rest.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: '"en-US"',
    description: "The language that the date is written in.",
  },
  labels: {
    type: "Partial<TestimonialLabels>",
    default: "in English",
    description: "The words that it writes itself: sample, more, less, quoteBy and separator.",
  },
};

const textProps: PropDocs<TestimonialTextOwnProps> = {
  quote,
  marks: {
    type: '"none" | "language"',
    default: "that of the figure",
    description: "Quotation marks around the words, those of their language.",
  },
  maxLines: {
    type: "number",
    default: "that of the figure",
    description: "Cuts the words after so many lines, and adds a button that shows the rest.",
  },
};

const personProps: PropDocs<TestimonialPersonOwnProps> = {
  quote,
  picture: {
    type: '"start" | "top" | "none"',
    default: '"start", and "top" in the centre',
    description: "Where the portrait stands: before the name, or above it.",
  },
};

const sourceProps: PropDocs<TestimonialSourceOwnProps> = {
  quote,
  locale: {
    type: "Intl.LocalesArgument",
    default: "that of the figure",
    description: "The language that the date is written in.",
  },
};

export default {
  kind: "component",
  id: "quote-parts",
  title: "Quote Parts",
  description: "A customer's words with who said them, where and when, and a mark on sample text.",
  category: "data-display",
  keywords: ["testimonial", "customer quote", "review", "social proof", "reference", "praise"],
  imports: ["TestimonialFigure"],
  usage: `const quote = {
  id: "kelpworth",
  text: "Name what was hard before, in the customer's own words.",
  person: { name: "Customer name", role: "Head chef", company: "Kelpworth" },
  sample: true,
} as const;

export function Customer() {
  return <TestimonialFigure quote={quote} />;
}`,
  examples: [
    "quote-parts-basic",
    "quote-parts-large",
    "quote-parts-cards",
    "quote-parts-highlight",
    "quote-parts-long",
    "quote-parts-disclosure",
  ],
  exampleTitles: {
    "quote-parts-large": "One quote alone",
    "quote-parts-cards": "A row of cards",
    "quote-parts-highlight": "The sentence that matters",
    "quote-parts-long": "A long quote",
    "quote-parts-disclosure": "A customer who was given something",
  },
  notes: [
    {
      id: "samples",
      title: "Samples",
      text: "Praise by people who don't exist is the easiest thing to forget on a new page, and in many countries it is against the law. So the quotes here praise nothing: they say what a good one has in it. Each has `sample: true`, which writes the word Sample on the page until somebody deletes that line, whatever parts you put into the figure. `SampleNotice` is the same word for anything else that isn't real yet.",
      code: "<TestimonialFigure quote={{ ...quote, sample: true }} />",
    },
    {
      id: "highlight",
      title: "The highlight",
      text: "A `highlight` is a passage of the text, word for word. One that isn't in the text is left out, and the console says so while you develop: a mark can't say more than the customer did.",
    },
    {
      id: "portraits",
      title: "Portraits",
      text: "`picture` is the address of a photo, or an element that fills the box, such as the image of your framework. A photo that can't be loaded leaves the initials in its place. Without a `picture` there is no portrait and no gap.",
      code: 'person: { name: "Customer name", picture: "/customers/kelpworth.jpg" }',
    },
    {
      id: "your-own-order",
      title: "An order of your own",
      text: "Children place the parts themselves. TestimonialPerson is the caption that names the figure, and browsers only take it for one when it comes first or last. So put the source inside it.",
      code: "<TestimonialFigure quote={quote}>\n  <TestimonialPerson>\n    <TestimonialSource />\n  </TestimonialPerson>\n  <TestimonialText maxLines={6} />\n</TestimonialFigure>",
    },
  ],
  props: [
    { component: "TestimonialFigure", rows: figureProps, inherits: partsNote },
    { component: "TestimonialText", rows: textProps },
    { component: "TestimonialPerson", rows: personProps },
    { component: "TestimonialSource", rows: sourceProps },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      surface: ["plain", "card", "muted"],
      align: ["start", "center"],
      marks: ["none", "language"],
    },
    except: [
      {
        when: { size: ["lg"], surface: ["card", "muted"] },
        why: "Words of this size stand alone on the page.",
      },
    ],
  },
  panel: { controls: { TestimonialFigure: { maxLines: { range: [0, 6, 1] } } } },
  accessibility:
    "A figure that its caption names, around a `blockquote` with the customer's words and nothing else. `cite` holds the address of the source, and a visible link leads there. With `lang` a screen reader reads the words in their own voice. The portrait has an empty alt, since the name stands beside it. Sample is a word, not a colour, and so is what a customer was given: neither hides in a tooltip. The button under a cut text says whose words it opens. Without a script all of the text shows.",
} as const satisfies Item;
