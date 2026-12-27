import { type Question, QuestionList } from "glowyx-ui";

const questions: readonly Question[] = [
  {
    id: "camp-arrival",
    question: "When can I arrive, and by when do I have to leave?",
    answer: (
      <>
        <p>Pitches are free from 14:00, and we ask for them back by 11:00.</p>
        <ul>
          <li>Earlier: leave the car at the gate and have a swim.</li>
          <li>After 22:00: ring first, and walk your things in.</li>
        </ul>
      </>
    ),
    updated: "2026-04-02",
  },
  {
    id: "camp-dogs",
    question: "May I bring my dog?",
    answer: "Yes, on a lead, on the north meadow. The beach is theirs before ten in the morning.",
  },
  {
    id: "camp-power",
    question: "Is there power at the pitches?",
    answer: "At twelve of the thirty. Choose one with a plug on the map when you book.",
  },
  {
    id: "camp-rain",
    question: "What if it rains for the whole week?",
    answer: "Then you get half of it back. We measure it ourselves, in a bucket.",
  },
];

export default function QuestionListCards() {
  return (
    <QuestionList
      questions={questions}
      layout="cards"
      defaultValue={["camp-arrival"]}
      className="w-full max-w-2xl"
    />
  );
}
