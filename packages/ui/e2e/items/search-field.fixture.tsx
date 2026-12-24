import { Dialog, DialogContent, DialogTitle, DialogTrigger, SearchField } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ display: "grid", gap: 20, justifyItems: "start", padding: 20 }}>
    <div style={{ display: "none" }}>
      <SearchField aria-label="Hidden" shortcut="/" />
    </div>
    <div style={{ width: 300 }}>
      <SearchField aria-label="Orders" shortcut="/" defaultValue="Blue mug" />
    </div>
    <div style={{ width: 120 }}>
      <SearchField aria-label="Narrow" shortcut="mod+k" />
    </div>
    <Dialog>
      <DialogTrigger>Add a person</DialogTrigger>
      <DialogContent>
        <DialogTitle>People</DialogTitle>
        <SearchField aria-label="People" />
      </DialogContent>
    </Dialog>
  </main>,
);
