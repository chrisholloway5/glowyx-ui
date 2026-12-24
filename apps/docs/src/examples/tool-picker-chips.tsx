"use client";

import {
  type ChatStatus,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  ToolPicker,
  ToolPickerContent,
  ToolPickerItem,
  ToolPickerTrigger,
  useTimeout,
} from "glowyx-ui";
import { Code, FolderOpen, Globe, ImagePlus } from "lucide-react";
import { useState } from "react";

export default function ToolPickerChips() {
  const [status, setStatus] = useState<ChatStatus>("idle");
  // Stands for the answer of your server.
  useTimeout(() => setStatus("idle"), status === "idle" ? null : 5000);
  return (
    <PromptInput
      className="max-w-xl"
      status={status}
      onStop={() => setStatus("idle")}
      onSubmit={() => setStatus("streaming")}
    >
      <PromptInputTextarea placeholder="Ask, or have something made" />
      <PromptInputToolbar>
        <ToolPicker defaultValue={["web", "pictures"]} size="sm" running={status === "streaming"}>
          <ToolPickerTrigger variant="chips" />
          <ToolPickerContent>
            <ToolPickerItem value="web" title="Web search" icon={<Globe />} />
            <ToolPickerItem value="files" title="Your files" icon={<FolderOpen />} />
            <ToolPickerItem value="pictures" title="Pictures" icon={<ImagePlus />} />
            <ToolPickerItem value="code" title="Run code" icon={<Code />} />
          </ToolPickerContent>
        </ToolPicker>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
