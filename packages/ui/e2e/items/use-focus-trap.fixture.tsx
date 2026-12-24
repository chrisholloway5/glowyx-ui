import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useFocusTrap,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const answers = { yes: "Yes", no: "No" };

function Panel({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [escapes, setEscapes] = useState(0);
  useFocusTrap(panel);
  return (
    <div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label="Panel"
      onKeyDown={(event) => event.key === "Escape" && setEscapes(escapes + 1)}
    >
      <p>Plain text</p>
      <Select items={answers} defaultValue="yes">
        <SelectTrigger aria-label="Answer">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="yes">Yes</SelectItem>
          <SelectItem value="no">No</SelectItem>
        </SelectContent>
      </Select>
      <button type="button" onClick={onClose}>
        Close
      </button>
      <output data-testid="escapes">{escapes}</output>
    </div>
  );
}

function Page() {
  const [open, setOpen] = useState(false);
  const [presses, setPresses] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setPresses(presses + 1)}>
        Beside
      </button>
      <span data-testid="presses">{presses}</span>
      <div style={{ height: 1500 }} />
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      {open && <Panel onClose={() => setOpen(false)} />}
      <button type="button">After</button>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
