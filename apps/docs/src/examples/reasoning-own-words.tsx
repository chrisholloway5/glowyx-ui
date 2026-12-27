import { Reasoning, ReasoningContent, ReasoningTrigger } from "glowyx-ui";
import { ScaleIcon } from "lucide-react";

export default function ReasoningOwnWords() {
  return (
    <Reasoning variant="card" duration={8000} defaultOpen className="max-w-xl">
      <ReasoningTrigger icon={<ScaleIcon />}>Compared the two contracts</ReasoningTrigger>
      <ReasoningContent>
        <ol className="flex list-decimal flex-col gap-1.5 ps-5">
          <li>Both run for two years and end by themselves.</li>
          <li>The first may raise the rent once a year, by no more than 3%.</li>
          <li>The second says nothing about the rent, so the law applies.</li>
        </ol>
      </ReasoningContent>
    </Reasoning>
  );
}
