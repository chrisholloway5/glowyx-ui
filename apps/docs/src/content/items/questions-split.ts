import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "questions-split",
  category: "website-templates",
  family: "questions",
  title: "Questions with a Person",
  description:
    "Questions at one side, and at the other the title and somebody to ask, who stays in view.",
  keywords: [
    "faq",
    "questions and answers",
    "help section",
    "accordion",
    "contact person",
    "two columns",
    "sticky sidebar",
  ],
  makeItYours: [
    {
      text: "Questions and the person stand in `questions-split-data.tsx`. Begin each answer with the answer: “Yes, at the start of any month”. Keep the `id` of a question when its words change, as it stands in its address.",
    },
    {
      text: "Put a real person there, with their own picture, who does get the message. Without one pass `colleague={null}`.",
      code: "<QuestionsSplit colleague={null} />",
    },
    {
      text: "`hours` is a plain line. Pass an Opening Hours with your hours and your time zone there, and it says whether somebody is in right now.",
    },
    {
      text: "`defaultOpen` opens questions from the start, by their ids. On a page of its own the most common one may be open.",
      code: '<QuestionsSplit defaultOpen={["price"]} />',
    },
  ],
  keyboard: [
    {
      keys: "Tab",
      action: "Goes from question to question, and then to the button of the person.",
    },
    {
      keys: "Enter or Space on a question",
      action: "Opens its answer, or closes it. The others stay as they are.",
    },
  ],
  accessibility:
    "Each question is a heading with a button in it that says whether its answer is open. The person comes after the questions, for Tab and for a screen reader at every width, and on a phone for the eye as well. In a low window, and with large text, they don't stay in view but scroll with the page, so nothing of them is out of reach. Closed answers are in the server's HTML, so a search in the page finds them.",
  motion: "An answer unfolds in a moment. With reduced motion it is there at once.",
} as const satisfies Item;
