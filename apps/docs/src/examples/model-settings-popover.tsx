"use client";

import {
  IconButton,
  type ModelSettingEntry,
  ModelSettings,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "glowyx-ui";
import { SlidersHorizontalIcon } from "lucide-react";
import { useState } from "react";

const settings: ModelSettingEntry[] = [
  {
    id: "effort",
    label: "Effort",
    type: "choice",
    options: [
      { value: "low", label: "Low" },
      { value: "medium", label: "Medium" },
      { value: "high", label: "High" },
    ],
    default: "medium",
  },
  {
    id: "temperature",
    label: "Temperature",
    type: "range",
    min: 0,
    max: 1,
    step: 0.05,
    default: 1,
  },
  { id: "search", label: "Search the web", type: "switch" },
];

export default function ModelSettingsPopover() {
  const [value, setValue] = useState<Record<string, unknown>>({});
  const count = Object.keys(value).length;
  return (
    <PromptInput className="max-w-xl">
      <PromptInputTextarea placeholder="Describe the poster you need" />
      <PromptInputToolbar>
        <Popover>
          <PopoverTrigger
            render={
              <IconButton
                label="Model settings"
                size="sm"
                badge={count}
                badgeLabel={(count) => `${count} set`}
              >
                <SlidersHorizontalIcon />
              </IconButton>
            }
          />
          <PopoverContent align="start" className="w-80">
            <PopoverTitle className="mb-3">Model settings</PopoverTitle>
            <ModelSettings size="sm" settings={settings} value={value} onValueChange={setValue} />
          </PopoverContent>
        </Popover>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
