"use client";

import {
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  Message,
  MessageActionCopy,
  MessageActionRetry,
  MessageActions,
  MessageContent,
  MessageFooter,
} from "glowyx-ui";
import { useState } from "react";

const models = ["Swift", "Balanced", "Thorough"];

export default function MessageActionsRetryWith() {
  const [model, setModel] = useState("Balanced");
  const answer = "A litre of water weighs one kilogram, at four degrees and at sea level.";
  return (
    <div className="w-full max-w-xl">
      <Message from="assistant">
        <MessageContent>{answer}</MessageContent>
        <MessageFooter className="-ms-2">
          <MessageActions>
            <MessageActionCopy text={answer} />
            <MessageActionRetry onRetry={() => setModel(model)}>
              <MenuGroup>
                <MenuGroupLabel>With another model</MenuGroupLabel>
                {models
                  .filter((name) => name !== model)
                  .map((name) => (
                    <MenuItem key={name} onClick={() => setModel(name)}>
                      {name}
                    </MenuItem>
                  ))}
              </MenuGroup>
            </MessageActionRetry>
          </MessageActions>
          <span>Written by {model}</span>
        </MessageFooter>
      </Message>
    </div>
  );
}
