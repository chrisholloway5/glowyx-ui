// Tooltips with an arrow on every side, and buttons that say why they are disabled: tooltip-extras.spec.ts
// hovers, taps and leaves them.
import {
  Button,
  DirectionProvider,
  DisabledReason,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Tooltip,
  TooltipArrow,
  TooltipContent,
  TooltipTrigger,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const sides = ["top", "bottom", "left", "right", "inline-start", "inline-end"] as const;

function App() {
  const [title, setTitle] = useState("");
  const [sent, setSent] = useState(0);
  return (
    <main>
      <Tooltip>
        <TooltipTrigger render={<Button />}>At the edge</TooltipTrigger>
        <TooltipContent>
          No room above
          <TooltipArrow />
        </TooltipContent>
      </Tooltip>
      <div style={{ display: "grid", justifyItems: "center", gap: 48, paddingTop: 40 }}>
        {sides.map((side) => (
          <Tooltip key={side}>
            <TooltipTrigger render={<Button />}>{side}</TooltipTrigger>
            <TooltipContent side={side} variant={side === "top" ? "surface" : "inverted"}>
              Tooltip
              <TooltipArrow />
            </TooltipContent>
          </Tooltip>
        ))}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSent(sent + 1);
          }}
        >
          <DisabledReason reason={title === "" && "Add a title first."}>
            <Button type="submit">Publish</Button>
          </DisabledReason>
          <output>{sent}</output>
        </form>
        <button type="button" onClick={() => setTimeout(() => setTitle("Notes"), 500)}>
          Add a title soon
        </button>
        <Menu>
          <DisabledReason reason="There is nothing to export.">
            <MenuTrigger render={<Button />}>Export</MenuTrigger>
          </DisabledReason>
          <MenuContent>
            <MenuItem>As CSV</MenuItem>
          </MenuContent>
        </Menu>
        <p>Elsewhere</p>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <DirectionProvider direction={document.dir === "rtl" ? "rtl" : "ltr"}>
      <App />
    </DirectionProvider>,
  );
