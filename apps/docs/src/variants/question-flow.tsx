import {
  ChoiceCardTitle,
  FlowActions,
  FlowProgress,
  FlowQuestion,
  FlowQuestionTitle,
  QuestionFlow,
  RadioCard,
  RadioGroup,
} from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/question-flow.ts";

export default function QuestionFlowVariant({
  size,
  align,
  progress,
  state,
}: CombinationOf<typeof item>) {
  const form = useRef<HTMLFormElement>(null);

  // All but the first state come after a press on the button.
  useEffect(() => {
    if (state === "question") return;
    const timer = setTimeout(() =>
      form.current?.querySelector<HTMLElement>("[type=submit]")?.click(),
    );
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <QuestionFlow
      ref={form}
      // Until the button has been pressed, this is all that tells the later states from the first.
      data-becomes={state === "question" ? undefined : state}
      aria-label="Survey"
      size={size}
      align={align}
      animation="none"
      defaultAnswers={state === "error" ? { days: "3" } : { days: "3", place: "Office" }}
      defaultStep="place"
      onComplete={() => (state === "sending" ? new Promise(() => {}) : undefined)}
      done={
        <p className={size === "lg" ? "font-semibold text-2xl" : "font-semibold text-xl"}>
          Thank you
        </p>
      }
      className="w-72"
    >
      {progress !== "none" && <FlowProgress variant={progress} />}
      <FlowQuestion name="days">
        <FlowQuestionTitle>How many days?</FlowQuestionTitle>
      </FlowQuestion>
      <FlowQuestion name="place" required>
        <FlowQuestionTitle>Where do you work?</FlowQuestionTitle>
        <RadioGroup>
          {["Office", "Home"].map((each) => (
            <RadioCard key={each} value={each} size={size}>
              <ChoiceCardTitle>{each}</ChoiceCardTitle>
            </RadioCard>
          ))}
        </RadioGroup>
      </FlowQuestion>
      <FlowActions />
    </QuestionFlow>
  );
}
