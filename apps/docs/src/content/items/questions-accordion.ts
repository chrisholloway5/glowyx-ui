import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "questions-accordion",
  category: "website-templates",
  family: "questions",
  title: "Questions in One Column",
  description: "Six to ten common questions in a centred column, each opening to its answer.",
  keywords: ["faq", "frequently asked questions", "accordion", "help", "objections", "answers"],
  makeItYours: [
    {
      text: "The questions stand in `questions-accordion-data.tsx`. Take those that keep people from buying, and let each answer begin with the answer. More than ten are better off on a page of their own, in groups.",
    },
    {
      text: "An answer is a text, where an empty line begins a new paragraph, or paragraphs, lists and links of yours.",
    },
    {
      text: "A question's `id` is its address: a link to `#leave` opens it, from any page. Keep it when the words change.",
    },
    {
      text: '`look="cards"` puts each question on a card, which goes well with `tone="muted"`. `defaultOpen` names the ones that are open at first.',
      code: '<QuestionsAccordion look="cards" tone="muted" defaultOpen={["try"]} />',
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Goes from question to question, and through the links of open answers.",
    },
    { keys: "Enter or Space", action: "Opens or closes an answer." },
  ],
  accessibility:
    "Questions are headings one level below the section's title, each with a button that says whether it is open. Opening one closes no other and moves nothing above it, so people can compare two answers. All answers are in the server's HTML, and paper shows them all. A link that leads to a question opens it and gives it the focus.",
  motion: "An answer opens and closes in 150 ms, and at once with reduced motion.",
} as const satisfies Item;
