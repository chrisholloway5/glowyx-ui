"use client";

import {
  Button,
  IconButton,
  IconToggle,
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
  PromptInput,
  PromptInputAttach,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  TooltipProvider,
  usePromptInput,
} from "glowyx-ui";
import { ChevronDown, Globe, Mic } from "lucide-react";
import { useState } from "react";

function Dictate() {
  const { insertText, focus } = usePromptInput();
  return (
    <IconButton
      size="sm"
      label="Dictate"
      onClick={() => {
        focus();
        // Put in what your speech service heard.
        insertText("What is on at the cinema tonight?", { spaced: true });
      }}
    >
      <Mic />
    </IconButton>
  );
}

export default function PromptInputWithToolbar() {
  const [model, setModel] = useState("Balanced");
  return (
    <TooltipProvider>
      <PromptInput variant="elevated" size="lg" className="max-w-2xl" onFiles={() => {}}>
        <PromptInputTextarea placeholder="What would you like to know?" />
        <PromptInputToolbar>
          <PromptInputAttach />
          <IconToggle size="md" label="Search the web" defaultPressed>
            <Globe />
          </IconToggle>
          <div className="ms-auto flex items-center gap-1">
            <Menu>
              <MenuTrigger render={<Button variant="ghost" aria-label={`Model: ${model}`} />}>
                {model}
                <ChevronDown />
              </MenuTrigger>
              <MenuContent align="end">
                <MenuRadioGroup value={model} onValueChange={setModel}>
                  <MenuRadioItem value="Fast">Fast</MenuRadioItem>
                  <MenuRadioItem value="Balanced">Balanced</MenuRadioItem>
                  <MenuRadioItem value="Thorough">Thorough</MenuRadioItem>
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <Dictate />
            <PromptInputSubmit />
          </div>
        </PromptInputToolbar>
      </PromptInput>
    </TooltipProvider>
  );
}
