import { type Question, QuestionList } from "glowyx-ui";

const questions: readonly Question[] = [
  {
    id: "clay-clothes",
    question: "What should I wear?",
    answer: "Anything you would paint a fence in. Aprons hang by the door.",
  },
  {
    id: "clay-firing",
    question: "Who fires the pots?",
    answer:
      "We do, twice: once before you glaze them, and once after. They are ready in three weeks.",
  },
  {
    id: "clay-missed",
    question: "What if I miss an evening?",
    answer: "Come on another day of the same week. Every class has two wheels to spare.",
  },
  {
    id: "clay-age",
    question: "How old do I have to be?",
    answer:
      "Fourteen. Younger people are welcome on Saturday mornings, with somebody of their own.",
  },
];

export default function QuestionListOpen() {
  return (
    <div className="@container w-full">
      <QuestionList questions={questions} layout="open" className="grid @xl:grid-cols-2 gap-x-10" />
    </div>
  );
}
