import { NavRail, NavRailContent, NavRailItem, NavRailPanel, SidebarProvider } from "glowyx-ui";
import { FolderClosed, House, Inbox } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type navRail from "../content/items/nav-rail.ts";

export default function NavRailVariant({
  labels,
  size,
  side,
  panel,
}: CombinationOf<typeof navRail>) {
  const rail = (
    <NavRail
      labels={labels}
      size={size}
      side={side}
      path="/inbox/new"
      defaultPanelOpen={panel === "open"}
      panelWidth="6rem"
    >
      <NavRailContent>
        <NavRailItem href="/home" label="Home" icon={<House />} />
        <NavRailItem value="/inbox" label="Inbox" icon={<Inbox />} badge={3} />
        <NavRailItem href="/files" label="Files" icon={<FolderClosed />} />
      </NavRailContent>
      <NavRailPanel value="/inbox" label="Inbox">
        <p className="px-2 text-muted-foreground text-sm">Three new</p>
      </NavRailPanel>
    </NavRail>
  );
  return (
    <SidebarProvider
      hotkey={null}
      className="h-52 min-h-0 w-64 max-w-full overflow-clip rounded-lg border border-border"
    >
      {side === "start" && rail}
      <main className="min-w-0 flex-1 p-3 text-sm">Page</main>
      {side === "end" && rail}
    </SidebarProvider>
  );
}
