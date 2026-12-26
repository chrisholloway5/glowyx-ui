import type {
  ReviewCardBodyOwnProps,
  ReviewCardFactsOwnProps,
  ReviewCardOwnProps,
  ReviewCardPhotosOwnProps,
  ReviewCardReplyOwnProps,
  ReviewCardVoteOwnProps,
  ReviewListOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const card: PropDocs<ReviewCardOwnProps> = {
  rating: { type: "number", description: "Required. From 0 to 5, in halves too." },
  title: { type: "string", description: "Their own headline. It names the review." },
  author: {
    type: "string",
    description: 'Who wrote it. Without a name it says "Anonymous".',
  },
  authorImage: {
    type: "string",
    description: "The address of their picture. Without one, their initials are drawn.",
  },
  date: {
    type: "string | number | Date",
    description:
      'When it was written. A day such as "2026-11-03" is that day for everybody; a moment is written in the reader\'s own zone.',
  },
  verified: {
    type: "ReactNode",
    default: "false",
    description:
      'Says "Verified purchase" with true. A node takes the place of the words, such as one that explains them.',
  },
  variant: {
    type: '"plain" | "card"',
    default: '"plain"',
    description: "Text alone, or a card with a border. A ReviewList sets it for all of its cards.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "14 or 15px text, and pictures of 56 or 72px.",
  },
  lang: {
    type: "string",
    description:
      'The language of the review, such as "de". It goes on their title and text only, so that a screen reader speaks those in it.',
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the title's heading.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the dates and numbers. Default: the visitor's.",
  },
  labels: {
    type: "Partial<ReviewCardLabels>",
    description:
      "The words, for another language: rating, verified, anonymous, review, readMore, readLess, translate, original, photo, more, moreName, helpful, votes, reply and failed.",
  },
  children: { type: "ReactNode", description: "The parts, the header first." },
};

const body: PropDocs<ReviewCardBodyOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "What they wrote. In a text, typed line breaks stay and a row of empty lines is one.",
  },
  maxLines: {
    type: "number",
    default: "6",
    description: 'How many lines show before "Read more".',
  },
  open: { type: "boolean", description: "Whether all of it shows, when you hold that yourself." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it begins open." },
  onOpenChange: {
    type: "(open: boolean, details: ShowMoreChangeDetails) => void",
    description: "Called when it opens or folds.",
  },
  translation: { type: "string", description: "The same in the reader's language." },
  translated: {
    type: "boolean",
    description: "Whether the translation shows, when you hold that yourself.",
  },
  defaultTranslated: {
    type: "boolean",
    default: "false",
    description: "Whether it shows at the start.",
  },
  onTranslatedChange: {
    type: "(translated: boolean) => void",
    description: "Runs when somebody goes to the translation or back.",
  },
  onTranslate: {
    type: "() => Promise<unknown> | unknown",
    description:
      "Fetches the translation when somebody asks for it. Put it in translation before the promise settles.",
  },
};

const photos: PropDocs<ReviewCardPhotosOwnProps> = {
  photos: {
    type: "readonly { src: string; alt: string }[]",
    description: "Required. Their pictures, small. Without any, nothing is drawn.",
  },
  maxVisible: {
    type: "number",
    default: "4",
    description: "How many show. The last one says how many more there are.",
  },
  onPhotoClick: {
    type: "(index: number, event) => void",
    description:
      "Runs with the number of the pressed photo, from 0. Without it the photos can't be pressed, and all of them show.",
  },
};

const facts: PropDocs<ReviewCardFactsOwnProps> = {
  facts: {
    type: "readonly { label: string; value: ReactNode }[]",
    description: "Required. What helps others to judge it, such as the size they bought.",
  },
};

const vote: PropDocs<ReviewCardVoteOwnProps> = {
  helpful: {
    type: "number",
    default: "0",
    description: "How many found it helpful, the visitor included if they did. 0 shows no number.",
  },
  voted: {
    type: "boolean",
    default: "false",
    description: "Whether the visitor did, as your server has it.",
  },
  onVotedChange: {
    type: "(voted: boolean) => Promise<unknown> | unknown",
    description:
      "Runs when somebody votes, and when they take it back. A promise that is rejected puts the button and its number back.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
};

const reply: PropDocs<ReviewCardReplyOwnProps> = {
  author: { type: "string", description: "Who answers, such as the shop." },
  date: { type: "string | number | Date", description: "When, as on ReviewCard." },
  children: { type: "ReactNode", description: "What they say." },
};

const list: PropDocs<ReviewListOwnProps> = {
  label: {
    type: "string",
    default: '"Reviews"',
    description: "The name of the list, for screen readers.",
  },
  controls: {
    type: "ReactNode",
    description: "Stands above the list, such as a Select that sorts it.",
  },
  emptyLabel: {
    type: "ReactNode",
    default: '"No reviews yet."',
    description: "What stands there without a review.",
  },
  onLoadMore: {
    type: "({ signal }) => Promise<unknown>",
    description: "Fetches the next reviews. With it there is a button below the list.",
  },
  hasMore: { type: "boolean", default: "false", description: "Whether there are more." },
  loaded: { type: "number", description: "How many are there." },
  total: {
    type: "number",
    description: 'How many there are in all. With it a line says "3 of 5".',
  },
  loadMoreLabels: {
    type: "Partial<LoadMoreLabels>",
    description: "The words of the button that loads more.",
  },
  variant: card.variant,
  size: card.size,
  locale: card.locale,
  labels: card.labels,
  children: { type: "ReactNode", description: "A ReviewCard for each review, with a key." },
};

export default {
  kind: "component",
  id: "review-card",
  title: "Review Card",
  description: "One customer's review: stars, words, pictures, what they bought and a reply.",
  category: "commerce",
  keywords: [
    "product review",
    "customer review",
    "testimonial",
    "rating",
    "helpful vote",
    "verified purchase",
    "review list",
  ],
  imports: ["ReviewCard", "ReviewCardHeader", "ReviewCardBody", "ReviewCardVote"],
  usage: `<ReviewCard rating={4} title="Warm without the weight" author="Mara K." date="2026-11-03" verified>
  <ReviewCardHeader />
  <ReviewCardBody>I wear it on the bike from October on, and it keeps the wind out.</ReviewCardBody>
  <ReviewCardVote helpful={12} />
</ReviewCard>`,
  examples: [
    "review-card-basic",
    "review-card-photos",
    "review-card-facts",
    "review-card-reply",
    "review-card-list",
  ],
  exampleTitles: {
    "review-card-basic": "One review",
    "review-card-photos": "Photos that open large",
    "review-card-facts": "What they bought, on a card",
    "review-card-reply": "Another language, and the shop's reply",
    "review-card-list": "A list that is sorted, with more to load",
  },
  notes: [
    {
      id: "strangers",
      title: "Strangers' words",
      text: "What people wrote is always drawn as text: markup in it is shown and not run, and addresses in it don't become links. If you turn it into elements yourself, that care is yours.",
    },
    {
      id: "language",
      title: "Reviews in another language",
      text: "Give the review its `lang`. With a `translation` there is a button that goes to it and back. To translate only when somebody asks, pass `onTranslate`, put what comes back into `translation`, and let the promise settle.",
      code: "<ReviewCardBody translation={english} onTranslate={async () => setEnglish(await translate(id))}>\n  {review.text}\n</ReviewCardBody>",
    },
    {
      id: "votes",
      title: "The vote and its number",
      text: "`helpful` and `voted` are what your server has, and the number includes the visitor's own vote. The button answers at once and moves the number by one. Hand both back changed when the vote is saved, or leave them until the page is loaded again.",
      code: "<ReviewCardVote\n  helpful={review.helpful}\n  voted={review.voted}\n  onVotedChange={(voted) => saveVote(review.id, voted)}\n/>",
    },
    {
      id: "notes",
      title: "Reported, or waiting",
      text: "A review that waits for a check, or that somebody has reported, says so in a Badge of its own or as one of the facts. Leave the vote out until it is published.",
    },
  ],
  props: [
    { component: "ReviewCard", rows: card, inherits: partsNote },
    { component: "ReviewCardHeader", rows: { render: renderRow, className: classNameRow } },
    { component: "ReviewCardBody", rows: body, inherits: renderNote("div") },
    { component: "ReviewCardPhotos", rows: photos },
    { component: "ReviewCardFacts", rows: facts },
    { component: "ReviewCardVote", rows: vote },
    { component: "ReviewCardReply", rows: reply },
    { component: "ReviewList", rows: { ...list, className: classNameRow } },
  ],
  variants: {
    axes: {
      variant: ["plain", "card"],
      size: ["sm", "md"],
      state: ["short", "folded", "open", "stars only", "with a reply", "translated"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves through the photos and the buttons." },
    { keys: "Enter / Space", action: "Opens a photo, unfolds the text, votes or takes it back." },
  ],
  accessibility:
    'Each review is an article with the name of its title, or "Review by Mara K." without one, so that people can go from one to the next. The stars are read as "Rated 4 out of 5". The names of the buttons end in the review\'s name, since a page has ten called "Helpful". The vote is a toggle button with its number in its name; a photo is "Photo 2 of 5 by Mara K.". The reply is a group within the review and no review of its own.',
  motion:
    "A long text opens in 200 ms, as in Show More; with reduced motion at once. Nothing else moves.",
  size: {
    limit: 4600,
    why: "Eight parts in one file, with votes that go back when they fail and translations that are fetched.",
  },
  variables: [
    {
      name: "--glowyx-review-card-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of a review with a frame.",
    },
    {
      name: "--glowyx-review-card-pad",
      default: "1.25rem",
      description: "The space inside a review with a frame.",
    },
    {
      name: "--glowyx-review-card-photo-size",
      default: "4.5rem",
      description: "How large the customer's pictures are.",
      part: "review-card-photo-image",
    },
    {
      name: "--glowyx-review-card-gap",
      default: "1rem",
      description:
        "The space between two reviews of a list, or on both sides of the line between them.",
      part: "review-list-item",
    },
  ],
} as const satisfies Item;
