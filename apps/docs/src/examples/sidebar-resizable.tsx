import {
  NavList,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "glowyx-ui";

const notes = [
  "Questions for the surveyor",
  "Paint colours that worked in the hall",
  "What the neighbours said about the wall",
  "Measurements, all windows",
];

export default function SidebarResizable() {
  return (
    // saveAs keeps the width, and whether it is open, in a cookie of that name.
    <SidebarProvider
      saveAs="notes-sidebar"
      className="h-80 min-h-0 overflow-clip rounded-lg border border-border"
    >
      <Sidebar resizable label="Notes" minWidth="11rem" maxWidth="26rem">
        <SidebarContent>
          <NavList label="Notes" truncate>
            {notes.map((note, index) => (
              <NavListItem key={note}>
                <NavListLink href="#" current={index === 0}>
                  {note}
                </NavListLink>
              </NavListItem>
            ))}
          </NavList>
        </SidebarContent>
        <SidebarRail label="Resize the list of notes" />
      </Sidebar>
      <main className="min-w-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">Questions for the surveyor</h3>
        </div>
        <p className="mt-3 max-w-prose text-muted-foreground text-sm">
          Drag the line beside the list. A double click gives it its first width back, and a click
          folds it.
        </p>
      </main>
    </SidebarProvider>
  );
}
