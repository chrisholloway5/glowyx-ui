"use client";

import {
  Kbd,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";

export default function PromptInputModEnter() {
  return (
    <PromptInput
      variant="soft"
      submitOn="mod-enter"
      className="max-w-xl"
      defaultValue={
        "Write a letter to the neighbours:\n- the roof is mended from 4 to 8 May\n- please keep the yard free of cars"
      }
    >
      <PromptInputTextarea minRows={4} maxRows={12} />
      <PromptInputToolbar>
        <span className="flex items-center gap-1.5 px-2 text-muted-foreground text-sm">
          <Kbd>Ctrl</Kbd> + <Kbd>Enter</Kbd> to send
        </span>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
