import {
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "glowyx-ui";
import { AudioLines, Library, ListMusic, Mic, Radio } from "lucide-react";

const pages = [
  { name: "Recordings", icon: AudioLines },
  { name: "Live", icon: Radio },
  { name: "Playlists", icon: ListMusic },
  { name: "Archive", icon: Library },
];

export default function SidebarInset() {
  return (
    <SidebarProvider className="h-96 min-h-0 overflow-clip rounded-lg border border-border">
      <Sidebar variant="inset" label="Studio" width="14rem">
        <SidebarHeader className="flex-row items-center gap-2 px-5 pt-4 font-semibold text-sm">
          <Mic aria-hidden="true" className="size-4.5 text-primary" />
          Field Studio
        </SidebarHeader>
        <SidebarContent>
          <NavList label="Pages">
            {pages.map(({ name, icon: Icon }) => (
              <NavListItem key={name}>
                <NavListLink href="#" current={name === "Recordings"}>
                  <NavListIcon>
                    <Icon />
                  </NavListIcon>
                  {name}
                </NavListLink>
              </NavListItem>
            ))}
          </NavList>
        </SidebarContent>
      </Sidebar>
      {/* The page beside an inset sidebar becomes the sheet by itself. */}
      <main className="min-w-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">Recordings</h3>
        </div>
        <ul className="mt-3 divide-y divide-border text-sm">
          {[
            ["Rain on a tin roof", "12:40"],
            ["Harbour at dawn", "31:05"],
            ["Night train, platform 3", "4:18"],
          ].map(([title, length]) => (
            <li key={title} className="flex justify-between gap-4 py-3">
              <span className="min-w-0 wrap-anywhere">{title}</span>
              <span className="text-muted-foreground tabular-nums">{length}</span>
            </li>
          ))}
        </ul>
      </main>
    </SidebarProvider>
  );
}
