import type {
  ReviewFormAspectOwnProps,
  ReviewFormOwnProps,
  ReviewFormPhotosOwnProps,
  ReviewFormRatingOwnProps,
  ReviewFormSubmitOwnProps,
  ReviewFormTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ReviewFormOwnProps> = {
  onSubmit: {
    type: "(review: ReviewFormValue, details: { signal, fields }) => Promise<ReviewFormAnswer | void>",
    description:
      "Sends the review: rating, title, text, aspects and photos, as files. Resolve with nothing when it has arrived, or with { errors, message }. When it rejects, the form says that nothing was sent.",
  },
  onError: {
    type: "(error: unknown) => void",
    description: "Called with what onSubmit threw. Without it, that goes to the console.",
  },
  product: {
    type: "{ name: string; image?: string }",
    description: "What the review is about. It stands above the stars and in the form's name.",
  },
  defaultValue: {
    type: "Partial<ReviewFormValue>",
    description:
      "What it begins with, such as a review that is changed, and goes back to when the form is reset. Without photos.",
  },
  onValueChange: {
    type: "(value: ReviewFormValue) => void",
    description: "Called at each change.",
  },
  draftKey: {
    type: "string",
    description:
      'Keeps what was begun in this browser under this name, such as "review-1042", for 14 days. Photos are left out. Without it nothing is kept.',
  },
  status: {
    type: '"idle" | "sending" | "sent" | "error"',
    description: "Where it stands, when you keep it yourself.",
  },
  message: { type: "string", description: 'What is wrong, with status="error".' },
  layout: {
    type: '"form" | "steps"',
    default: '"form"',
    description: "Everything on one page, or one question at a time with a way back.",
  },
  reveal: {
    type: "boolean",
    default: "true",
    description: "Shows the other questions only once there are stars.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The height of the fields and the size of the stars.",
  },
  moderated: {
    type: "boolean",
    default: "false",
    description: "Says after sending that you read a review before it is shown.",
  },
  thanks: {
    type: "ReactNode",
    description: "More in the answer, such as a link to the review.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "The level of the answer's title as a heading.",
  },
  labels: {
    type: "Partial<ReviewFormLabels>",
    description:
      "The words: form, optional, noRating, tooLong, tooShort, draft, restart, failed, step, next, back, sent and waits.",
  },
  children: {
    type: "ReactNode",
    description:
      "The parts in their order. Without them ReviewFormRating, ReviewFormText and ReviewFormSubmit. A button is added when there is none.",
  },
};

const rating: PropDocs<ReviewFormRatingOwnProps> = {
  label: { type: "ReactNode", default: '"Your rating"', description: "The question." },
  scores: {
    type: "string[]",
    default: '["Poor", "Fair", "Good", "Very good", "Great"]',
    description: "The word for each score, from one star on. There are as many stars as words.",
  },
  scoreLabel: {
    type: "(stars: number, score?: string) => string",
    description: 'What a screen reader reads for a star. By default "4 stars, Very good".',
  },
};

const aspect: PropDocs<ReviewFormAspectOwnProps> = {
  name: { type: "string", description: "The key of the answer in aspects. Required." },
  label: { type: "ReactNode", description: 'What is judged, such as "Size". Required.' },
  low: { type: "string", description: 'What the first step means, such as "Too small".' },
  high: { type: "string", description: 'What the last one means, such as "Too large".' },
  steps: { type: "number", default: "5", description: "How many steps there are." },
  required: { type: "boolean", default: "false", description: "Whether the review needs it." },
  requiredMessage: {
    type: "string",
    default: '"Choose an answer."',
    description: "What to say when it is required and has no answer.",
  },
};

const text: PropDocs<ReviewFormTextOwnProps> = {
  label: { type: "ReactNode", default: '"Your review"', description: "Above the field." },
  prompts: {
    type: "string[]",
    description: 'Short questions above the field that help to begin, such as "How does it fit?"',
  },
  withTitle: {
    type: "boolean",
    default: "false",
    description: "Asks for a headline too, in a field above.",
  },
  titleLabel: {
    type: "ReactNode",
    default: '"Headline"',
    description: "The label of that field.",
  },
  minLength: {
    type: "number",
    default: "0",
    description:
      "The fewest characters of a text that is begun. It is checked when the form is sent, and an empty text is right.",
  },
  maxLength: {
    type: "number",
    default: "2000",
    description:
      "The most characters, counted as people see them: an emoji is one. Longer texts can be typed, and aren't sent.",
  },
  placeholder: { type: "string", description: "What the empty field shows." },
};

const photos: PropDocs<ReviewFormPhotosOwnProps> = {
  label: { type: "ReactNode", default: '"Photos"', description: "Above the row." },
  max: { type: "number", default: "5", description: "The most photos there may be." },
  accept: {
    type: "string",
    default: '"image/*"',
    description: "What is taken, as an input's accept has it.",
  },
  maxSize: {
    type: "number",
    default: "10_000_000",
    description: "The most bytes that one photo may have. By default 10 MB.",
  },
  uploadLabels: {
    type: "Partial<FileUploadLabels>",
    description: "The words of the picker and of what it refuses, as in File Upload.",
  },
};

const submit: PropDocs<ReviewFormSubmitOwnProps> = {
  note: {
    type: "ReactNode",
    description: "Beside the button, such as what is shown of the person who writes.",
  },
  children: {
    type: "ReactNode",
    default: '"Send review"',
    description: "The words of the button.",
  },
};

const divNote = {
  text: "Also takes every attribute of",
  label: "a div",
  href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
};

export default {
  kind: "component",
  id: "review-form",
  title: "Review Form",
  description: "Lets a customer give stars, words and pictures, and saves what was begun.",
  category: "commerce",
  keywords: ["write a review", "product review", "feedback form", "star rating form"],
  imports: ["ReviewForm"],
  usage:
    'export function WriteReview() {\n  return (\n    <ReviewForm\n      product={{ name: "Oak side table" }}\n      onSubmit={async ({ rating, text }) => {\n        const body = JSON.stringify({ rating, text });\n        const answer = await fetch("/api/reviews", { method: "POST", body });\n        if (!answer.ok) return { message: "Your review could not be saved. Try again later." };\n      }}\n    />\n  );\n}',
  clientUsage: true,
  examples: ["review-form-basic", "review-form-fit", "review-form-steps", "review-form-draft"],
  exampleTitles: {
    "review-form-fit": "With scales for the fit, and photos",
    "review-form-steps": "One question at a time",
    "review-form-draft": "With a draft that comes back",
  },
  notes: [
    {
      id: "stars",
      title: "The stars come first",
      text: "One press is a whole review. The other questions open after it, and each says that it is optional. A second press on the same star keeps it, since many people press twice. A field of your own among the children is shown from the start.",
    },
    {
      id: "sending",
      title: "Sending",
      text: "`onSubmit` gets the review as one object, with the photos as files. Until its promise settles another press does nothing. If it rejects, or answers with a `message` or with `errors` by field, all that was filled in stays.",
      code: 'async function send({ photos, ...review }: ReviewFormValue) {\n  const data = new FormData();\n  data.set("review", JSON.stringify(review));\n  for (const photo of photos) data.append("photos", photo);\n  const answer = await fetch("/api/reviews", { method: "POST", body: data });\n  // The form says that nothing was sent.\n  if (answer.status >= 500) throw new Error("The server has a problem.");\n  if (!answer.ok) return { message: await answer.text() };\n}',
    },
    {
      id: "draft",
      title: "The draft",
      text: "With a `draftKey` the stars, the answers and the words are kept in this browser half a second after the last change, and are back after a reload, with a button to start again. Photos aren't kept. The draft goes when the review has arrived. Where the browser stores nothing, the form works without it. The draft is read once the page is hydrated, so the questions below the stars open then.",
    },
    {
      id: "check",
      title: "Check it on your server",
      text: "Limits here are a help for people and no protection. Look at the stars, the length and the photos again on your server, and at whether this customer has bought the product.",
    },
  ],
  props: [
    {
      component: "ReviewForm",
      rows: root,
      inherits: {
        ...everyPropOf("form", "Base UI Form"),
        text: "Also takes every prop but action, errors and onFormSubmit of",
      },
    },
    {
      component: "ReviewFormRating",
      rows: rating,
      inherits: divNote,
    },
    {
      component: "ReviewFormAspect",
      rows: aspect,
      inherits: divNote,
    },
    {
      component: "ReviewFormText",
      rows: { ...text, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "ReviewFormPhotos",
      rows: photos,
      inherits: divNote,
    },
    {
      component: "ReviewFormSubmit",
      rows: { ...submit, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  size: {
    limit: 5500,
    why: "It is a whole form in six parts, with a draft, steps and an answer.",
  },
  variants: {
    axes: {
      layout: ["form", "steps"],
      size: ["sm", "md"],
      state: ["empty", "stars given", "sending", "failed", "sent"],
    },
  },
  keyboard: [
    { keys: "Arrow keys", action: "Choose a star, or a step of a scale." },
    { keys: "Enter", action: "In the headline, sends the form, or goes on to the next question." },
  ],
  accessibility:
    'The form is named after the product. The stars are a radio group, "4 stars, Very good", and the word beside them is only for the eye. The short questions are read with the text field, and the characters that are left only near the limit. On sending, the focus goes to the first field that is wrong. With layout="steps" it goes to the next question, "Question 2 of 4", and once the review has arrived to the title of the answer.',
} as const satisfies Item;
