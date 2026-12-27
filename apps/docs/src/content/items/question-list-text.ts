import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "question-list-text",
  title: "Question List Text",
  description: "Finds words in questions and their answers, and gives an answer in plain words.",
  exports: ["matchQuestions", "Question", "QuestionHit", "questionText"],
} as const satisfies Item;
