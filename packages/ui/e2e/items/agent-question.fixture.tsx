import {
  AgentQuestion,
  AgentQuestionActions,
  type AgentQuestionAnswers,
  AgentQuestionItem,
  AgentQuestionOption,
  AgentQuestionOther,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [answers, setAnswers] = useState<AgentQuestionAnswers>();
  return (
    <main style={{ padding: 16 }}>
      <AgentQuestion variant="bar" onAnswer={setAnswers} sendOnSelect>
        <AgentQuestionItem name="town" title="Which town?">
          <AgentQuestionOption value="ghent" title="Ghent" />
          <AgentQuestionOption value="porto" title="Porto" />
          <AgentQuestionOther />
        </AgentQuestionItem>
        <AgentQuestionItem name="days" title="Which days?" multiple>
          {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day) => (
            <AgentQuestionOption key={day} value={day} title={day} description="The whole day" />
          ))}
        </AgentQuestionItem>
        <AgentQuestionActions />
      </AgentQuestion>
      <output>{JSON.stringify(answers)}</output>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
