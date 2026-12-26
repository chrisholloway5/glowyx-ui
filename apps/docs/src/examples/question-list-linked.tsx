import { type Question, QuestionList } from "glowyx-ui";

const questions: readonly Question[] = [
  {
    id: "ferry-bicycle",
    question: "Can I take a bicycle?",
    answer: "Yes, without booking. Push it on after the cars and tie it to the rail.",
  },
  {
    id: "ferry-weather",
    question: "Do you sail in bad weather?",
    answer: (
      <p>
        Up to wind force seven. When we don't, <a href="#ferry-refund">you get your money back</a>.
      </p>
    ),
  },
  {
    id: "ferry-refund",
    question: "How do I get my money back?",
    answer: "You don't have to ask. It goes back to your card on the next working day.",
  },
];

export default function QuestionListLinked() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <p className="text-sm">
        A crossing was cancelled?{" "}
        <a href="#ferry-refund" className="text-primary underline underline-offset-4">
          Read how you get your money back
        </a>
        .
      </p>
      <QuestionList questions={questions} />
    </div>
  );
}
