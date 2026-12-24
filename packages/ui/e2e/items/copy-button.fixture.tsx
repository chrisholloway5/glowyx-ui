import {
  Button,
  ButtonGroup,
  CopyButton,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  TooltipProvider,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const later = () =>
  new Promise<string>((resolve) => setTimeout(() => resolve("https://example.com/new"), 300));

function App() {
  return (
    <TooltipProvider delay={0}>
      <div style={{ padding: 80 }}>
        <input aria-label="Paste here" />
        <CopyButton value="first line" label="Copy the line" />
        <div data-testid="words" style={{ display: "flex", gap: 8 }}>
          {(["xs", "sm", "md", "lg"] as const).map((size) => (
            <CopyButton key={size} value={size} label={`Copy ${size}`} size={size} showLabel />
          ))}
        </div>
        <CopyButton value={later} label="Copy a new link" showLabel />
        <ButtonGroup aria-label="Address" data-testid="group">
          <Button variant="outline">Open</Button>
          <CopyButton value="x" label="Copy the address" variant="outline" />
        </ButtonGroup>
        <div data-testid="scroller" style={{ overflow: "auto", width: 200, height: 44 }}>
          <CopyButton value="x" label="Copy in a box" size="lg" />
        </div>
        <Dialog>
          <DialogTrigger render={<Button />}>Keys</DialogTrigger>
          <DialogContent>
            <DialogTitle>Keys</DialogTitle>
            <input aria-label="Paste in the dialog" />
            <CopyButton value="key 42" label="Copy the key" />
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
