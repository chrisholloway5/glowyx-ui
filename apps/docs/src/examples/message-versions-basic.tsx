"use client";

import {
  Message,
  MessageActionCopy,
  MessageActions,
  MessageContent,
  MessageFooter,
  MessageVersions,
} from "glowyx-ui";
import { useState } from "react";

const answers = [
  "Take the train at 7:40. You change once, in Porto, and you are there before lunch.",
  "The bus is the cheapest: it leaves at 8:15 and stops at every village. Take something to read.",
  "Drive, if you are three or more. It is two hours, and the last part along the river is worth it.",
];

export default function MessageVersionsBasic() {
  const [index, setIndex] = useState(1);
  const answer = answers[index] ?? "";

  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>How do I get to Pinhão?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>{answer}</MessageContent>
        <MessageFooter className="-ms-2">
          <MessageActions>
            <MessageVersions count={answers.length} index={index} onIndexChange={setIndex} />
            <MessageActionCopy text={answer} />
          </MessageActions>
        </MessageFooter>
      </Message>
    </div>
  );
}
