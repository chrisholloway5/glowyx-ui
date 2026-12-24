import {
  CommandPalette,
  CommandPaletteContent,
  CommandPalettePage,
  CommandPaletteTrigger,
  Dialog,
  DialogContent,
  DialogTitle,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const items = [
  { label: "Invite somebody" },
  { label: "Change theme", page: "theme" },
  ...Array.from({ length: 30 }, (_, i) => ({ label: `Page ${i + 1}` })),
];

function Page() {
  const [inviting, setInviting] = useState(false);
  const [last, setLast] = useState("nothing");
  return (
    <main>
      <input aria-label="Note" />
      <CommandPalette>
        <CommandPaletteTrigger />
        <CommandPaletteContent
          items={items}
          itemToPage={(item) => ("page" in item ? item.page : undefined)}
          onItemClick={(item) => {
            if (item.label === "Invite somebody") setInviting(true);
            setLast(item.label);
          }}
          pages={
            <CommandPalettePage
              value="theme"
              title="Theme"
              items={["Light", "Dark"]}
              onItemClick={setLast}
            />
          }
        />
      </CommandPalette>
      <output>{last}</output>
      <Dialog open={inviting} onOpenChange={setInviting}>
        <DialogContent>
          <DialogTitle>Invite</DialogTitle>
          <input aria-label="Address" />
        </DialogContent>
      </Dialog>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
