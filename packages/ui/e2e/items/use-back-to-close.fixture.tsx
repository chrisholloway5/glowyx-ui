// The browser's own history: a page that scrolls, with a panel, a dialog in it and a link to a place.
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  useBackToClose,
} from "glowyx-ui";
import { useState } from "react";

export function Layers() {
  const [panel, setPanel] = useState(false);
  const [dialog, setDialog] = useState(false);
  useBackToClose(panel, () => setPanel(false));
  useBackToClose(dialog, () => setDialog(false));
  return (
    <main style={{ height: 4000 }}>
      <div style={{ position: "fixed", top: 0, insetInlineStart: 0, padding: 16 }}>
        <button type="button" onClick={() => setPanel(!panel)}>
          Panel
        </button>
        {panel && (
          <section aria-label="Filters">
            <Dialog open={dialog} onOpenChange={setDialog}>
              <DialogTrigger>Colours</DialogTrigger>
              <DialogContent>
                <DialogTitle>Colours</DialogTitle>
                <DialogDescription>Moss, clay and slate.</DialogDescription>
              </DialogContent>
            </Dialog>
            <a href="#end">To the end</a>
          </section>
        )}
      </div>
      <p id="end" style={{ position: "absolute", top: 3000 }}>
        The end
      </p>
    </main>
  );
}
