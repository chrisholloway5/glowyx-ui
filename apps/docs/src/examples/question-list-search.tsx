"use client";

import {
  matchQuestions,
  type Question,
  QuestionItem,
  QuestionList,
  questionText,
  SearchField,
  SearchHighlight,
} from "glowyx-ui";
import { useState } from "react";

const questions: readonly Question[] = [
  {
    id: "library-card",
    question: "How do I get a card?",
    answer: "Bring a letter with your name and address to any desk. The card is free.",
  },
  {
    id: "library-late",
    question: "What does it cost to bring a book back late?",
    answer: "20 cents a day, and never more than 5 euros. Children's books cost nothing.",
    keywords: "fine, fee, overdue",
  },
  {
    id: "library-rooms",
    question: "Can I book a quiet room?",
    answer: "Yes, for two hours a day, with your card. The rooms are on the second floor.",
  },
  {
    id: "library-printer",
    question: "Is there a printer?",
    answer: "Beside the desk on every floor. A page costs 10 cents, and you pay with your card.",
  },
];

export default function QuestionListSearch() {
  const [query, setQuery] = useState("card");
  const hits = matchQuestions(questions, query);
  const count = hits.length === 1 ? "1 question" : `${hits.length} questions`;

  return (
    <div className="flex min-h-96 w-full max-w-2xl flex-col gap-3">
      <SearchField
        aria-label="Search the questions"
        placeholder="e.g. fine"
        value={query}
        onValueChange={setQuery}
        resultText={count}
      />
      <p className="text-muted-foreground text-sm">{count}</p>
      <QuestionList>
        {hits.map(({ question, inQuestion, inAnswer }) => (
          <QuestionItem
            key={question.id}
            question={question}
            heading={<SearchHighlight ranges={inQuestion}>{question.question}</SearchHighlight>}
            note={
              inAnswer.length > 0 && (
                <SearchHighlight ranges={inAnswer} excerpt={60}>
                  {questionText(question)}
                </SearchHighlight>
              )
            }
          />
        ))}
      </QuestionList>
    </div>
  );
}
