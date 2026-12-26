"use client";

import {
  Message,
  MessageActionRetry,
  MessageActions,
  MessageContent,
  MessageFooter,
  MessageVersions,
} from "glowyx-ui";
import { useState } from "react";

const models = ["the small model", "the large model"];
const texts = ["Harbour light", "The last boat home", "Salt on the window", "Eleven gulls"];

export default function MessageVersionsAskAgain() {
  const [titles, setTitles] = useState(["Harbour light"]);
  const [index, setIndex] = useState(0);

  async function askAgain() {
    // Your own request goes here.
    await new Promise((resolve) => setTimeout(resolve, 700));
    setTitles([...titles, texts[titles.length % texts.length] ?? ""]);
    setIndex(titles.length);
  }

  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>A title for my story, please.</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>{titles[index]}</MessageContent>
        <MessageFooter className="-ms-2">
          <MessageActions>
            <MessageVersions
              count={titles.length}
              index={index}
              onIndexChange={setIndex}
              describe={(at, count) => `${at + 1} of ${count}, by ${models[at % 2]}`}
            />
            <MessageActionRetry onRetry={askAgain} />
          </MessageActions>
        </MessageFooter>
      </Message>
    </div>
  );
}
