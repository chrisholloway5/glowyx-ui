"use client";

import {
  ToolPicker,
  ToolPickerContent,
  ToolPickerGroup,
  ToolPickerItem,
  ToolPickerTrigger,
} from "glowyx-ui";
import { CalendarDays, FolderOpen, Globe, Mail } from "lucide-react";
import { useState } from "react";

export default function ToolPickerConnectedApps() {
  const [tools, setTools] = useState(["web", "calendar.read", "calendar.free"]);
  return (
    <ToolPicker value={tools} onValueChange={setTools} max={6}>
      <ToolPickerTrigger />
      <ToolPickerContent>
        <ToolPickerGroup title="Search">
          <ToolPickerItem value="web" title="Web search" icon={<Globe />} />
          <ToolPickerItem value="files" title="Your files" icon={<FolderOpen />} />
        </ToolPickerGroup>
        <ToolPickerGroup title="Your apps" showAll={false}>
          <ToolPickerItem
            value="calendar"
            title="Calendar"
            description="Work, and Family"
            icon={<CalendarDays />}
            tools={[
              { value: "calendar.read", title: "Read events" },
              { value: "calendar.free", title: "Find a free time" },
              { value: "calendar.write", title: "Add and move events", writes: true },
            ]}
          />
          <ToolPickerItem
            value="mail"
            title="Mail"
            description="The inbox of the shop"
            icon={<Mail />}
            tools={[
              { value: "mail.search", title: "Search messages" },
              {
                value: "mail.draft",
                title: "Write drafts",
                description: "Nothing is sent without you",
                writes: true,
              },
            ]}
          />
        </ToolPickerGroup>
      </ToolPickerContent>
    </ToolPicker>
  );
}
