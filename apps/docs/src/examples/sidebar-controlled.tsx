"use client";

import {
  Button,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
  useSidebar,
} from "glowyx-ui";
import { useState } from "react";

const lessons = ["The first cut", "Sanding with the grain", "Oil or wax"];

/** Below the provider, `useSidebar` opens the column of a wide window and the drawer of a phone. */
function ShowNotes() {
  const { open, drawer, drawerOpen, toggle } = useSidebar("notes");
  return (
    <Button variant="outline" onClick={toggle} aria-expanded={drawer ? drawerOpen : open}>
      Notes
    </Button>
  );
}

export default function SidebarControlled() {
  const [open, setOpen] = useState(false);
  return (
    <SidebarProvider
      open={{ notes: open }}
      onOpenChange={setOpen}
      className="h-80 min-h-0 overflow-clip rounded-lg border border-border"
    >
      <main className="min-w-0 flex-1 overflow-y-auto p-4">
        <h3 className="font-semibold text-lg">Making a spoon</h3>
        <ol className="my-3 list-decimal ps-5 text-sm">
          {lessons.map((lesson) => (
            <li key={lesson} className="py-1">
              {lesson}
            </li>
          ))}
        </ol>
        <ShowNotes />
      </main>
      <Sidebar name="notes" side="end" label="Notes" width="14rem">
        <SidebarHeader className="px-4 pt-4 font-semibold text-sm">Notes</SidebarHeader>
        <SidebarContent className="px-4 text-sm">
          <p>Lime is soft and has no smell, so it is the wood to begin with.</p>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}
