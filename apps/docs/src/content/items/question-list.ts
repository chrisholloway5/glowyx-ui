import type { QuestionItemOwnProps, QuestionListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const listProps: PropDocs<QuestionListOwnProps> = {
  questions: {
    type: "readonly Question[]",
    description:
      "The questions with their answers: id, question and answer, and if you have them text, keywords, group and updated. QuestionItem children take their place.",
  },
  layout: {
    type: '"lines" | "cards" | "open"',
    default: '"lines"',
    description:
      "Hairlines between the questions, or a card for each. open shows every answer, for short ones, and has nothing to press.",
  },
  multiple: {
    type: "boolean",
    default: "true",
    description: "Lets several answers show at once, so that none closes while it is compared.",
  },
  value: {
    type: "readonly string[]",
    description: "The ids of the open questions. Use it with onValueChange to control the list.",
  },
  defaultValue: {
    type: "readonly string[]",
    default: "[]",
    description: "The ids of those that are open at first. For the first one, pass its id.",
  },
  onValueChange: {
    type: "(ids: string[], details) => void",
    description:
      "Called with the ids of the open questions when one opens or closes, also when the address opens it.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "one below the section's title",
    description: "The level of the questions as headings.",
  },
  linkable: {
    type: "boolean",
    default: 'true, and false with layout="open"',
    description: "A button beside an open answer that copies the link to it.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: '"en-US"',
    description: "The language that the dates are written in.",
  },
  labels: {
    type: "Partial<QuestionListLabels>",
    default: "in English",
    description:
      "The words that it writes itself: copyLink, linkCopied, linkNotCopied and updated.",
  },
};

const itemProps: PropDocs<QuestionItemOwnProps> = {
  question: {
    type: "Question",
    required: true,
    description: "The question with its answer.",
  },
  heading: {
    type: "ReactNode",
    default: "the words of the question",
    description: "What stands for them, such as the same words with those marked that were found.",
  },
  note: {
    type: "ReactNode",
    description: "A line under a closed question, such as the place in its answer that was found.",
  },
};

export default {
  kind: "component",
  id: "question-list",
  title: "Question List",
  description: "Questions that open to their answers, with an address for each one.",
  category: "data-display",
  keywords: ["faq", "frequently asked questions", "help page", "accordion", "deep link", "support"],
  imports: ["QuestionList"],
  usage: `const questions = [
  { id: "skip", question: "Can I skip a week?", answer: "Yes, until noon two days before." },
  { id: "stop", question: "How do I stop?", answer: "Press Stop deliveries in your account." },
];

export function Questions() {
  return <QuestionList questions={questions} />;
}`,
  picture: { press: "Can I skip a week?" },
  examples: [
    "question-list-basic",
    "question-list-cards",
    "question-list-open",
    "question-list-linked",
    "question-list-search",
  ],
  exampleTitles: {
    "question-list-cards": "Cards, with the first one open",
    "question-list-open": "All answers visible",
    "question-list-linked": "A link that opens an answer",
    "question-list-search": "With a search",
  },
  notes: [
    {
      id: "address",
      title: "An address for each answer",
      text: "The `id` of a question is its place in the address. A link that ends in `#ferry-refund` opens that answer, brings its question below a header that sticks, and gives it the focus: when the page loads, and later. Opening a question by hand writes nothing into the address, or every one would be a step back. So choose ids that nothing else on the page has, and keep them, since people send these links around.",
      code: '<a href="/help#ferry-refund">How you get your money back</a>',
    },
    {
      id: "open-or-closed",
      title: "Open or closed",
      text: 'Each closed answer costs its reader a decision and a press. When answers have one or two sentences, `layout="open"` is faster to read, in two columns if you like: the class goes on the list. A question that is alone in its list shows its answer, without a button.',
      code: '<QuestionList questions={questions} layout="open" className="grid gap-x-10 sm:grid-cols-2" />',
    },
    {
      id: "answers",
      title: "What an answer holds",
      text: "A text, in which an empty line begins a new paragraph, or elements: paragraphs, lists and links are spaced and marked as such. `updated` writes the day of the last change below it. For a search, `questionText` reads the words out of the elements, but not those that a component of yours writes itself. Then give the answer as `text` too.",
    },
    {
      id: "finding",
      title: "Finding questions",
      text: "`matchQuestions` gives the questions that have every word of a query, in any case and with or without accents, those with the words in the question first. Each hit tells where the words are, for the `ranges` of a SearchHighlight. `keywords` holds the words that people look for and that you don't use: fine, for a late fee.",
      code: 'const hits = matchQuestions(questions, "late fine");',
    },
    {
      id: "markup",
      title: "Markup for search engines",
      text: "The list writes no FAQ markup. Since 2023 Google shows such results only for well-known health and government sites. All answers are in the HTML, so a search engine reads them as they are. If yours is such a site, write the markup from the same data. `questionText` works on a server too.",
      code: 'const markup = {\n  "@context": "https://schema.org",\n  "@type": "FAQPage",\n  mainEntity: questions.map((question) => ({\n    "@type": "Question",\n    name: question.question,\n    acceptedAnswer: { "@type": "Answer", text: questionText(question) },\n  })),\n};\n\n<script\n  type="application/ld+json"\n  dangerouslySetInnerHTML={{ __html: JSON.stringify(markup).replaceAll("<", "\\\\u003c") }}\n/>',
    },
  ],
  props: [
    { component: "QuestionList", rows: listProps, inherits: partsNote },
    { component: "QuestionItem", rows: itemProps },
  ],
  size: {
    limit: 3100,
    why: "It goes to the question that an address names once its answer has its height, and shows every answer on paper and where no scripts run, which takes more than an accordion.",
  },
  variants: {
    axes: { layout: ["lines", "cards", "open"], state: ["closed", "open"] },
    except: [
      { when: { layout: ["open"], state: ["closed"] }, why: "This layout shows every answer." },
    ],
  },
  panel: {
    stage: "wide",
    controls: { QuestionList: { headingLevel: false } },
  },
  keyboard: [
    { keys: "Enter or Space", action: "Opens or closes the focused question." },
    { keys: "Tab", action: "Moves to the next question, or into an open answer." },
  ],
  accessibility:
    "Each question is a button inside a heading, one level below the section's title, and an open answer is a region with the question as its name. Closed answers stay in the page, hidden until found, so the browser's find in page opens them, and paper and pages without a script show them all. The button beside an answer is named after its question, such as Copy link to: How do I stop?, and says when the link is copied. With layout open there are headings and text and nothing else. Leave at least 8px free at each side of the list: a question's focus ring reaches that far past its words.",
  motion:
    "An answer opens and closes over 150 ms, and the arrow turns; with reduced motion both happen at once. An answer that a link leads to is open at once.",
  variables: [
    {
      name: "--glowyx-question-list-gap",
      default: "0.5rem",
      description: "The space between two questions without a line between them.",
    },
  ],
} as const satisfies Item;
