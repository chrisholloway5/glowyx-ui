// Fields that offer names, for mentions-input.spec.ts.
import {
  Dialog,
  DialogContent,
  DialogTitle,
  MentionsInput,
  type MentionsInputProps,
  MentionText,
} from "glowyx-ui";
import { useState } from "react";

const people = [
  { id: "user:12", label: "Ada Moreau", description: "Design" },
  { id: "user:13", label: "Adam Keller", description: "Finance" },
  { id: "user:14", label: "Mina Sato", description: "Support" },
  { id: "user:15", label: "Noor Hale", description: "Sales" },
];

function Named(props: Partial<MentionsInputProps>) {
  const [stored, setStored] = useState(props.defaultValue ?? "");
  return (
    <>
      <MentionsInput
        aria-label="Comment"
        triggers={[{ char: "@", items: people }]}
        onValueChange={setStored}
        {...props}
      />
      <output>{stored}</output>
    </>
  );
}

export function Plain() {
  return (
    <div style={{ width: 400, padding: 20 }}>
      <Named />
    </div>
  );
}

/** Two, to copy from one into the other. */
export function Two() {
  const [text, setText] = useState("");
  return (
    <div style={{ width: 400, padding: 20 }}>
      <Named defaultValue="Ask @[Ada Moreau](user:12) today" />
      <MentionsInput
        aria-label="Reply"
        triggers={[{ char: "@", items: people }]}
        value={text}
        onValueChange={setText}
      />
      <MentionText value={text} data-testid="shown" />
    </div>
  );
}

export function InDialog() {
  return (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Answer</DialogTitle>
        <Named />
      </DialogContent>
    </Dialog>
  );
}

/** At the lower edge of the window. */
export function Bottom() {
  return (
    <div style={{ position: "fixed", bottom: 10, left: 10, width: 300 }}>
      <Named rows={1} maxRows={4} />
    </div>
  );
}

const long = [
  "Thanks @[Ada Moreau](user:12), the new screens look right to me, and so says @[Mina Sato](user:14).",
  "",
  "https://example.org/a-very-long-address/that/has/no/space/in/it/and/goes/on/for-more-than-a-line?and=on",
  "\tA tab, two  spaces and, at the end of a line, a mention of @[Noor Hale](user:15)",
  "東京の@[Adam Keller](user:13)さんに聞いてください。",
  "",
].join("\n");

/** What a page may say of its text, and a text box takes over or not. */
const said = {
  letterSpacing: "0.05em",
  wordSpacing: "0.2em",
  hyphens: "auto",
  textWrap: "balance",
  textRendering: "geometricPrecision",
  textTransform: "uppercase",
  textIndent: "2em",
} as const;

export function Long() {
  return (
    <div lang="en" style={{ width: "min(17rem, 100%)", ...said }}>
      <Named defaultValue={long} maxRows={40} />
    </div>
  );
}
