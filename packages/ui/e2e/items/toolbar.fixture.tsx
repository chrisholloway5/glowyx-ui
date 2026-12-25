import {
  Dialog,
  DialogContent,
  DialogTitle,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Toolbar,
  ToolbarButton,
  ToolbarInput,
  type ToolbarProps,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

/** Bold makes the selected text large, so a test sees what a tool found selected. */
function Editor(props: Partial<ToolbarProps>) {
  const text = useRef<HTMLTextAreaElement>(null);
  const [done, setDone] = useState("");
  const tell = () => {
    const field = text.current;
    if (field) setDone(field.value.slice(field.selectionStart, field.selectionEnd));
  };
  return (
    <section data-testid="editor">
      <Toolbar label="Text" keepSelection {...props}>
        <ToolbarButton tooltip="Mark" onClick={tell}>
          M
        </ToolbarButton>
        <ToolbarButton onClick={tell}>Quote</ToolbarButton>
      </Toolbar>
      <textarea ref={text} aria-label="Note" defaultValue="one two three" />
      <output>{done}</output>
    </section>
  );
}

const names = ["Undo", "Redo", "Cut", "Copy", "Paste", "Find"];

/** The tool without room opens a dialog. */
function Settings(props: Partial<ToolbarProps>) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ width: 150 }}>
      <Toolbar label="Page" overflow="menu" {...props}>
        <ToolbarButton>Paragraph</ToolbarButton>
        <ToolbarButton>Quotation</ToolbarButton>
        <ToolbarButton onClick={() => setOpen(true)}>Settings</ToolbarButton>
      </Toolbar>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Settings of the page</DialogTitle>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Scene() {
  return (
    <>
      <Editor />
      <section data-testid="narrow" style={{ width: 300 }}>
        <Toolbar label="Edit" overflow="menu" variant="framed">
          {names.slice(0, 3).map((name) => (
            <ToolbarButton key={name}>{name}</ToolbarButton>
          ))}
          <ToolbarSeparator />
          {names.slice(3).map((name) => (
            <ToolbarToggle key={name}>{name}</ToolbarToggle>
          ))}
          <ToolbarSpacer />
          <ToolbarToggleGroup label="View" priority={2} defaultValue={["a"]}>
            <ToolbarToggle value="a">A</ToolbarToggle>
            <ToolbarToggle value="b">B</ToolbarToggle>
          </ToolbarToggleGroup>
        </Toolbar>
      </section>
      {/* The menu and the field both stay, and leave no room for the button of the rest. */}
      <section data-testid="tight" style={{ width: 240 }}>
        <Toolbar label="Tight" overflow="menu" variant="framed">
          <ToolbarButton>Undo</ToolbarButton>
          <ToolbarButton>Redo</ToolbarButton>
          <Menu>
            <ToolbarButton render={<MenuTrigger />}>Insert</ToolbarButton>
            <MenuContent>
              <MenuItem>Table</MenuItem>
            </MenuContent>
          </Menu>
          <ToolbarInput label="Search" />
        </Toolbar>
      </section>
      <section data-testid="upright">
        <Toolbar label="Canvas" orientation="vertical">
          <Menu>
            <ToolbarButton render={<MenuTrigger />}>Insert</ToolbarButton>
            <MenuContent side="inline-end">
              <MenuItem>Table</MenuItem>
            </MenuContent>
          </Menu>
          <ToolbarButton tooltip="Take it back">Undo it</ToolbarButton>
        </Toolbar>
      </section>
      <section data-testid="field">
        <Toolbar label="Table">
          <ToolbarButton>Export</ToolbarButton>
          <ToolbarInput label="Filter" defaultValue="ab" />
        </Toolbar>
      </section>
      <section data-testid="scroll" style={{ width: 160 }}>
        <Toolbar label="Long" overflow="scroll">
          {names.map((name) => (
            <ToolbarButton key={name}>{name}</ToolbarButton>
          ))}
        </Toolbar>
      </section>
      {/* Mounted at each width, a row must find out at once what fits. A loop would leave nothing. */}
      {Array.from({ length: 24 }, (_, index) => 60 + index * 11).map((width) => (
        <div key={width} data-testid="any" style={{ width }}>
          <Toolbar label={`${width}`} overflow="menu">
            <ToolbarButton>One</ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton priority={1}>Two two</ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton>Three</ToolbarButton>
          </Toolbar>
        </div>
      ))}
      <section data-testid="settings">
        <Settings />
      </section>
      <section data-testid="settings of a text">
        <Settings keepSelection />
        <textarea aria-label="Text" />
      </section>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
