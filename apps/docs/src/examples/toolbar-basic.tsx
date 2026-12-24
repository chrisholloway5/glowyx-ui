"use client";

import {
  Textarea,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
  useHotkey,
} from "glowyx-ui";
import { BoldIcon, CodeIcon, ItalicIcon, LinkIcon, ListIcon, QuoteIcon } from "lucide-react";
import { useRef, useState } from "react";

const start = "The garden opens at nine. Bring boots, as the lower path is wet.";

export default function ToolbarBasic() {
  const text = useRef<HTMLTextAreaElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(start);

  /** Writes marks around what is selected, and leaves it selected. */
  const wrap = (before: string, after = before) => {
    const field = text.current;
    if (!field) return;
    const { selectionStart: from, selectionEnd: to } = field;
    field.setRangeText(before + value.slice(from, to) + after, from, to);
    field.setSelectionRange(from + before.length, to + before.length);
    setValue(field.value);
  };
  useHotkey("mod+b", () => wrap("**"), { target: text });
  useHotkey("mod+i", () => wrap("_"), { target: text });
  // The keys for it in most editors.
  useHotkey("alt+f10", () => tools.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus(), {
    target: text,
  });

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <Toolbar ref={tools} label="Text" variant="framed" keepSelection>
        <ToolbarGroup label="Style">
          <ToolbarButton tooltip="Bold" shortcut="mod+b" onClick={() => wrap("**")}>
            <BoldIcon />
          </ToolbarButton>
          <ToolbarButton tooltip="Italic" shortcut="mod+i" onClick={() => wrap("_")}>
            <ItalicIcon />
          </ToolbarButton>
          <ToolbarButton tooltip="Code" onClick={() => wrap("`")}>
            <CodeIcon />
          </ToolbarButton>
        </ToolbarGroup>
        <ToolbarSeparator />
        <ToolbarButton tooltip="Link" onClick={() => wrap("[", "](https://)")}>
          <LinkIcon />
        </ToolbarButton>
        <ToolbarButton tooltip="List" onClick={() => wrap("\n- ", "\n")}>
          <ListIcon />
        </ToolbarButton>
        <ToolbarButton tooltip="Quote" onClick={() => wrap("\n> ", "\n")}>
          <QuoteIcon />
        </ToolbarButton>
      </Toolbar>
      <Textarea
        ref={text}
        aria-label="Note"
        rows={4}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </div>
  );
}
