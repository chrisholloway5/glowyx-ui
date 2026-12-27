"use client";

import {
  DialogHost,
  promptText,
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
  ToolbarToggle,
} from "glowyx-ui";
import {
  type RichTextCommand,
  RichTextContent,
  RichTextEditor,
  useRichText,
} from "glowyx-ui/rich-text-editor";
import {
  BoldIcon,
  CodeIcon,
  CodeXmlIcon,
  Heading2Icon,
  Heading3Icon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  type LucideIcon,
  MinusIcon,
  QuoteIcon,
  RedoIcon,
  StrikethroughIcon,
  UnderlineIcon,
  UndoIcon,
} from "lucide-react";
import { Fragment } from "react";

interface Tool {
  command: RichTextCommand;
  label: string;
  icon: LucideIcon;
  shortcut?: string;
}

const groups: Tool[][] = [
  [
    { command: "h2", label: "Heading", icon: Heading2Icon },
    { command: "h3", label: "Small heading", icon: Heading3Icon },
  ],
  [
    { command: "bold", label: "Bold", icon: BoldIcon, shortcut: "mod+b" },
    { command: "italic", label: "Italic", icon: ItalicIcon, shortcut: "mod+i" },
    { command: "underline", label: "Underline", icon: UnderlineIcon, shortcut: "mod+u" },
    { command: "strike", label: "Strikethrough", icon: StrikethroughIcon },
    { command: "code", label: "Code", icon: CodeIcon },
  ],
  [
    { command: "bullets", label: "Bulleted list", icon: ListIcon },
    { command: "numbers", label: "Numbered list", icon: ListOrderedIcon },
    { command: "quote", label: "Quote", icon: QuoteIcon },
    { command: "codeblock", label: "Code block", icon: CodeXmlIcon },
  ],
];

function Bar() {
  const { isActive, run, link, canUndo, canRedo } = useRichText();
  return (
    <Toolbar label="Format" size="sm" keepSelection className="w-full border-border border-b p-1.5">
      {groups.map((group) => (
        <Fragment key={group[0]?.command}>
          {group.map(({ command, label, icon: Icon, shortcut }) => (
            <ToolbarToggle
              key={command}
              tooltip={label}
              shortcut={shortcut}
              pressed={isActive(command) === true}
              // Only a part of the selection has it.
              aria-pressed={isActive(command)}
              onPressedChange={() => run(command)}
            >
              <Icon />
            </ToolbarToggle>
          ))}
          <ToolbarSeparator />
        </Fragment>
      ))}
      <ToolbarButton
        tooltip={link ? "Change link" : "Link"}
        shortcut="mod+k"
        onClick={() => run("link")}
      >
        <LinkIcon />
      </ToolbarButton>
      <ToolbarButton tooltip="Divider" onClick={() => run("divider")}>
        <MinusIcon />
      </ToolbarButton>
      <ToolbarButton
        tooltip="Undo"
        shortcut="mod+z"
        disabled={!canUndo}
        onClick={() => run("undo")}
      >
        <UndoIcon />
      </ToolbarButton>
      <ToolbarButton
        tooltip="Redo"
        shortcut="mod+shift+z"
        disabled={!canRedo}
        onClick={() => run("redo")}
      >
        <RedoIcon />
      </ToolbarButton>
    </Toolbar>
  );
}

const askAddress = (address: string | null) =>
  promptText({
    title: address ? "Change the link" : "Add a link",
    description: address ? "Leave it empty to take the link away." : undefined,
    label: "Address",
    placeholder: "example.com",
    defaultValue: address ?? "",
    action: "Save",
    required: !address,
  });

const article = `<h2>A bench by the pond</h2>
<p>We build it from <strong>two old doors</strong>, and it takes <em>one weekend</em>. The plan is on <a href="https://example.com/bench">our page of drawings</a>.</p>
<h3>What you need</h3>
<ul><li>Two doors of oak or larch</li><li>Screws<ul><li>16 of 5 × 80 mm</li><li>8 of 4 × 40 mm</li></ul></li></ul>
<h3>How it goes</h3>
<ol><li>Saw the seat to 140 cm.</li><li>Sand every edge <s>twice</s> until it is smooth.</li></ol>
<blockquote>Measure twice, and leave the good saw at home when it rains.</blockquote>
<pre><code>seat   140 × 45 cm
back   140 × 60 cm</code></pre>
<hr>
<p>Bring gloves.</p>`;

export default function RichTextEditorFull() {
  return (
    <RichTextEditor
      aria-label="Article"
      defaultValue={article}
      placeholder="Write the article"
      maxHeight="28rem"
      onLinkRequest={askAddress}
      className="max-w-2xl"
    >
      <Bar />
      <RichTextContent />
      <DialogHost />
    </RichTextEditor>
  );
}
