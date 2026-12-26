import { type Question, QuestionList } from "glowyx-ui";
import { useId } from "react";
import type { CombinationOf } from "../content/item.ts";
import type questionList from "../content/items/question-list.ts";

export default function QuestionListVariant({ layout, state }: CombinationOf<typeof questionList>) {
  const id = useId();
  const questions: readonly Question[] = [
    {
      id: `${id}-skip`,
      question: "Can I skip a week?",
      answer: "Yes, until noon two days before.",
    },
    {
      id: `${id}-stop`,
      question: "How do I stop?",
      answer: "Press Stop deliveries in your account.",
    },
  ];
  return (
    <QuestionList
      questions={questions}
      layout={layout}
      defaultValue={state === "open" ? [`${id}-skip`] : []}
      className="w-80 max-w-full"
    />
  );
}
