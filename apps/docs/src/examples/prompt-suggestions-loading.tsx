"use client";

import { Button, PromptSuggestion, PromptSuggestions } from "glowyx-ui";
import { useEffect, useState } from "react";

const sets = [
  ["Which plants cope with shade?", "How often do I water them?", "What can I sow in March?"],
  ["Which of them are safe for cats?", "What does a fern need?", "When do I repot?"],
];

export default function PromptSuggestionsLoading() {
  const [turn, setTurn] = useState(0);
  const [loading, setLoading] = useState(false);

  // Ask your server here for what fits the last answer.
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setTurn((last) => last + 1);
      setLoading(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <div className="w-full max-w-md space-y-3">
      <PromptSuggestions
        layout="stack"
        loading={loading}
        onSuggestionClick={() => setLoading(true)}
      >
        {sets[turn % sets.length]?.map((question) => (
          <PromptSuggestion key={question} value={question} />
        ))}
      </PromptSuggestions>
      <Button variant="ghost" size="sm" loading={loading} onClick={() => setLoading(true)}>
        Other questions
      </Button>
    </div>
  );
}
