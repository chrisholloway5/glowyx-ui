import { type FeedbackAnswer, FeedbackPrompt } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const why = () => ({ question: "Why?", tags: ["Slow", "Hard to find"] });

export function Prompts() {
  /** What has been sent. */
  const [sent, setSent] = useState<string[]>([]);
  const [asks, setAsks] = useState(false);
  const onSubmit = ({ value, comment }: FeedbackAnswer) =>
    setSent((all) => [...all, `${value}${comment && ` ${comment}`}`]);
  return (
    <div style={{ display: "grid", gap: 20, minHeight: 1500, alignContent: "start" }}>
      <FeedbackPrompt data-testid="score" scale="score" followUp={why} onSubmit={onSubmit} />
      <a href="#next">Next page</a>
      <output data-testid="sent">{sent.join(", ")}</output>
      <div style={{ maxWidth: 200 }}>
        <FeedbackPrompt data-testid="card" layout="card" scale="faces" followUp={why} />
      </div>
      <FeedbackPrompt data-testid="small" size="sm" scale="faces" followUp={why} />
      <button type="button" onClick={() => setAsks(true)}>
        Ask me
      </button>
      {asks && <FeedbackPrompt layout="floating" scale="faces" defaultOpen followUp={why} />}
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Prompts />);
