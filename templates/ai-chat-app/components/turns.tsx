"use client";

import { memo } from "react";
import type { Turn } from "@/lib/types";
import { AnswerView } from "./answer-view";
import { QuestionCard } from "./question-card";

interface TurnViewProps {
  chat: string;
  turn: Turn;
  place: number;
  isNew: boolean;
}

const isSame = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((id, at) => id === other[at]);

/** One question with its answer. While an answer is written, only that one is drawn again. */
const TurnView = memo(
  function TurnView({ chat, turn, place, isNew }: TurnViewProps) {
    const { answer, answers } = turn;
    return (
      <>
        <QuestionCard chat={chat} turn={turn} place={place} />
        {answer && <AnswerView chat={chat} answer={answer} answers={answers} isNew={isNew} />}
      </>
    );
  },
  (before, after) =>
    before.chat === after.chat &&
    before.place === after.place &&
    before.turn.question === after.turn.question &&
    before.turn.answer === after.turn.answer &&
    isSame(before.turn.questions, after.turn.questions) &&
    isSame(before.turn.answers, after.turn.answers),
);

interface TurnsProps {
  chat: string;
  turns: readonly Turn[];
  /** When the page was opened: what came later is read out. */
  since: number;
}

export const Turns = memo(function Turns({ chat, turns, since }: TurnsProps) {
  return turns.map((turn, place) => (
    <TurnView
      // All ways in which a question was put are one card, so that the arrow between them keeps the focus. A new one
      // is a new card, which the view goes to.
      key={`${turn.questions[0]}-${turn.questions.length}`}
      chat={chat}
      turn={turn}
      place={place}
      isNew={(turn.answer?.at ?? 0) > since}
    />
  ));
});
