import { Dialog, DialogContent, DialogTitle, useHotkey } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [heard, setHeard] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const native = useRef<HTMLDialogElement>(null);
  const hear = (what: string) => () => setHeard((before) => [...before, what]);
  useHotkey("/", () => search.current?.focus());
  useHotkey("mod+b", hear("bold"));
  useHotkey("mod+j", hear("jump"));
  useHotkey("k", hear("k"));
  useHotkey("g then k", hear("g-k"));
  useHotkey("o", () => setOpen(true));
  return (
    <>
      <input ref={search} aria-label="Search" />
      {/* biome-ignore lint/a11y/useSemanticElements: editable text is what this is about */}
      <div
        role="textbox"
        tabIndex={0}
        contentEditable
        suppressContentEditableWarning
        aria-label="Letter"
      >
        Dear all
      </div>
      <button type="button" onClick={() => native.current?.showModal()}>
        Open the browser's own
      </button>
      <dialog ref={native}>
        <button type="button" onClick={() => native.current?.close()}>
          Close the browser's own
        </button>
      </dialog>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Rename</DialogTitle>
        </DialogContent>
      </Dialog>
      <p data-testid="heard">{heard.join(" ") || "none"}</p>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
