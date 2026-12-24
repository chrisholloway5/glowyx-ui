"use client";

import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  ToolPicker,
  ToolPickerContent,
  ToolPickerItem,
  ToolPickerTrigger,
} from "glowyx-ui";
import { Code, FolderOpen, Globe } from "lucide-react";

export default function ToolPickerBasic() {
  return (
    <PromptInput className="max-w-xl">
      <PromptInputTextarea placeholder="What would you like to know?" />
      <PromptInputToolbar>
        <ToolPicker defaultValue={["web", "files"]} size="sm">
          <ToolPickerTrigger />
          <ToolPickerContent>
            <ToolPickerItem
              value="web"
              title="Web search"
              description="Finds pages and links to them"
              icon={<Globe />}
            />
            <ToolPickerItem
              value="files"
              title="Your files"
              description="Reads what you have uploaded"
              icon={<FolderOpen />}
            />
            <ToolPickerItem
              value="code"
              title="Run code"
              description="Works out sums and draws charts"
              icon={<Code />}
            />
          </ToolPickerContent>
        </ToolPicker>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
