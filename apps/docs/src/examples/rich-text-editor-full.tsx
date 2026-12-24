"use client";

import { IconButton, IconToggle, Separator } from "glowyx-ui";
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

const groups: { command: RichTextCommand; label: string; icon: LucideIcon }[][] = [
  [
    { command: "h2", label: "Heading", icon: Heading2Icon },
    { command: "h3", label: "Small heading", icon: Heading3Icon },
  ],
  [
    { command: "bold", label: "Bold", icon: BoldIcon },
    { command: "italic", label: "Italic", icon: ItalicIcon },
    { command: "underline", label: "Underline", icon: UnderlineIcon },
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
  const { isActive, run, canUndo, canRedo } = useRichText();
  return (
    <div className="flex flex-wrap items-center gap-0.5 border-border border-b p-1.5">
      {groups.map((group) => (
        <Fragment key={group[0]?.command}>
          {group.map(({ command, label, icon: Icon }) => (
            <IconToggle
              key={command}
              size="sm"
              shape="square"
              label={label}
              pressed={isActive(command) === true}
              onPressedChange={() => run(command)}
            >
              <Icon />
            </IconToggle>
          ))}
          <Separator orientation="vertical" className="mx-1 my-1.5" />
        </Fragment>
      ))}
      <IconButton size="sm" shape="square" label="Divider" onClick={() => run("divider")}>
        <MinusIcon />
      </IconButton>
      <IconButton
        size="sm"
        shape="square"
        label="Undo"
        disabled={!canUndo}
        onClick={() => run("undo")}
      >
        <UndoIcon />
      </IconButton>
      <IconButton
        size="sm"
        shape="square"
        label="Redo"
        disabled={!canRedo}
        onClick={() => run("redo")}
      >
        <RedoIcon />
      </IconButton>
    </div>
  );
}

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
      className="max-w-2xl"
    >
      <Bar />
      <RichTextContent />
    </RichTextEditor>
  );
}
