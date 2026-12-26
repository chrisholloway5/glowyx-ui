"use client";

import { Message, MessageActions, MessageContent, MessageFooter, MessageVersions } from "glowyx-ui";
import { useState } from "react";

/** A changed question has an answer of its own, and all that follows. */
const turns = [
  { question: "Is the museum open?", answer: "Which one do you mean?" },
  {
    question: "Is the tile museum in Lisbon open on Monday?",
    answer: "No, it is closed on Mondays. On Tuesday it opens at ten.",
  },
];

export default function MessageVersionsPrompt() {
  const [index, setIndex] = useState(1);
  const turn = turns[index];

  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>{turn?.question}</MessageContent>
        {/* Always there, not only under the pointer: it says that the question was changed. */}
        <MessageFooter className="opacity-100">
          <MessageActions label="Your question" size="sm">
            <MessageVersions count={turns.length} index={index} onIndexChange={setIndex} />
          </MessageActions>
        </MessageFooter>
      </Message>
      <Message from="assistant">
        <MessageContent>{turn?.answer}</MessageContent>
      </Message>
    </div>
  );
}
