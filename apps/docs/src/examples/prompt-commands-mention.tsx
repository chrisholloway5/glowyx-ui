"use client";

import {
  Avatar,
  AvatarFallback,
  IconButton,
  PromptCommands,
  PromptCommandsItem,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  TooltipProvider,
  usePromptCommands,
} from "glowyx-ui";
import { AtSign, FileSpreadsheet, FileText } from "lucide-react";

const people = [
  { label: "Ines Duarte", description: "Harbour office", initials: "ID" },
  { label: "Tomasz Lis", description: "Accounts", initials: "TL" },
];
const files = [
  { label: "berths.csv", description: "Changed yesterday", icon: <FileSpreadsheet /> },
  { label: "tide-tables.pdf", description: "Changed in May", icon: <FileText /> },
];

/** For those who don't know the sign, or have no keyboard. */
function MentionButton() {
  const { openList } = usePromptCommands();
  return (
    <IconButton size="sm" label="Mention a person or a file" onClick={() => openList("@")}>
      <AtSign />
    </IconButton>
  );
}

export default function PromptCommandsMention() {
  return (
    <TooltipProvider>
      <PromptInput label="Ask the team's assistant" className="max-w-xl">
        <PromptCommands
          trigger="@"
          label="People and files"
          items={[
            { label: "People", items: people },
            { label: "Files", items: files },
          ]}
        >
          {(item) =>
            "icon" in item ? (
              <PromptCommandsItem />
            ) : (
              <PromptCommandsItem
                icon={
                  <Avatar size="xs">
                    <AvatarFallback>{item.initials}</AvatarFallback>
                  </Avatar>
                }
              />
            )
          }
        </PromptCommands>
        <PromptInputTextarea placeholder="Type @ to mention somebody" />
        <PromptInputToolbar>
          <MentionButton />
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </TooltipProvider>
  );
}
