// Texts that turn into fields, for inline-edit.spec.ts.
import {
  Button,
  InlineEdit,
  InlineEditActions,
  InlineEditInput,
  InlineEditPreview,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "glowyx-ui";
import { useState } from "react";

export function Heading() {
  return (
    <main style={{ width: 280, padding: 20 }}>
      <InlineEdit
        label="title"
        size="inherit"
        style={{ font: "600 24px/32px sans-serif", letterSpacing: "-0.01em" }}
        defaultValue="A bench by the pond, and room for bees"
      >
        {/* biome-ignore lint/a11y/useHeadingContent: the preview puts the text in the heading. */}
        <InlineEditPreview render={<h1 />} />
        <InlineEditInput />
      </InlineEdit>
      <p data-testid="below">What stands below it.</p>
    </main>
  );
}

export function Lines() {
  return (
    <main style={{ width: 300, padding: 20 }}>
      <InlineEdit label="note" multiline defaultValue={"Dig out the roots.\nThen the bench.\n"}>
        <InlineEditPreview />
        <InlineEditInput />
        <InlineEditActions />
      </InlineEdit>
    </main>
  );
}

export function FromMenu() {
  const [editing, setEditing] = useState(false);
  return (
    <main style={{ width: 300, padding: 20 }}>
      <InlineEdit
        label="title"
        defaultValue="Plans"
        editing={editing}
        onEditingChange={setEditing}
      />
      <Menu>
        <MenuTrigger render={<Button />}>More</MenuTrigger>
        <MenuContent finalFocus={false}>
          <MenuItem onClick={() => setEditing(true)}>Rename</MenuItem>
        </MenuContent>
      </Menu>
    </main>
  );
}
