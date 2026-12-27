import { PromptSuggestion, PromptSuggestions } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const questions = [
  "Will it rain?",
  "Where can I rent a bike?",
  "Which museums are open late?",
  "A quiet café near the station",
  "When does the last train leave?",
];
const long =
  "Which of the museums in the old town are open late on a Thursday, let children in for free and have a café where one can sit outside?";

function Page() {
  return (
    <main style={{ padding: 16 }}>
      <div style={{ width: 320 }}>
        <PromptSuggestions layout="scroll" label="Row">
          {questions.map((question) => (
            <PromptSuggestion key={question} value={question} />
          ))}
        </PromptSuggestions>
        <PromptSuggestions label="Long">
          <PromptSuggestion value={long} />
          <PromptSuggestion value="Short" />
        </PromptSuggestions>
        <PromptSuggestions label="Long row" layout="scroll">
          <PromptSuggestion value={long} />
          <PromptSuggestion value="Next" />
        </PromptSuggestions>
      </div>
      <PromptSuggestions layout="grid" label="Cards">
        {questions.slice(0, 4).map((question, index) => (
          <PromptSuggestion
            key={question}
            value={question}
            description={index === 3 ? long : undefined}
          />
        ))}
      </PromptSuggestions>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
