import { type Question, QuestionList } from "glowyx-ui";

const questions: readonly Question[] = [
  {
    id: "box-arrival",
    question: "When does my box arrive?",
    answer:
      "Between eight and twelve on the day you chose. A message goes out when the van is ten minutes away.",
  },
  {
    id: "box-skip",
    question: "Can I skip a week?",
    answer: "Yes, until noon two days before. Open your calendar and press the week you are away.",
  },
  {
    id: "box-missing",
    question: "What if something is missing or bruised?",
    answer:
      "Send us a photo on the same day. We take it off the bill, or put it in your next box, as you like.",
  },
  {
    id: "box-empty",
    question: "What happens to the empty box?",
    answer: "Fold it flat and leave it by the door. We take it back with the next one.",
  },
  {
    id: "box-stop",
    question: "How do I stop?",
    answer: "Press Stop deliveries in your account. A box that you have paid for still comes.",
  },
];

export default function QuestionListBasic() {
  return <QuestionList questions={questions} className="w-full max-w-2xl" />;
}
