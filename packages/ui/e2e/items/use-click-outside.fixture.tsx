import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useClickOutside,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const answers = { yes: "Yes", no: "No" };

function Page() {
  const panel = useRef<HTMLDivElement>(null);
  const [calls, setCalls] = useState<string[]>([]);
  const [focus, setFocus] = useState(false);
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState(0);
  const insideProps = useClickOutside(
    panel,
    (event) => {
      setCalls((before) => [...before, event.type]);
      setOpen(false);
    },
    { focus },
  );
  return (
    <>
      <div ref={panel} {...insideProps}>
        <p data-testid="text">Text to select from</p>
        <button type="button">Inside</button>
        <Select items={answers} defaultValue="yes">
          <SelectTrigger aria-label="Answer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="yes">Yes</SelectItem>
            <SelectItem value="no">No</SelectItem>
          </SelectContent>
        </Select>
        {/* What folds away moves the rest of the page up. */}
        {open && <div style={{ height: 120 }}>Panel</div>}
      </div>
      <button type="button" onClick={() => setSaved(saved + 1)}>
        Save
      </button>
      <iframe title="Map" srcDoc="<button>In the frame</button>" style={{ height: 60 }} />
      <p>
        <button type="button" onClick={() => setFocus(true)}>
          Watch the focus
        </button>
      </p>
      <p data-testid="calls">{calls.join(" ") || "none"}</p>
      <p data-testid="saved">{saved}</p>
      <div data-testid="scroller" style={{ height: 100, width: 200, overflow: "auto" }}>
        <div style={{ height: 1000 }}>A long list</div>
      </div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
