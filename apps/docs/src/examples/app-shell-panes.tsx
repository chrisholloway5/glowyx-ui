import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  NavList,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarRail,
  SidebarTrigger,
} from "glowyx-ui";

const letters = [
  { from: "Mira Okafor", about: "The shelves for the back room", at: "09:41" },
  { from: "Print shop", about: "Your posters are ready", at: "09:02" },
  { from: "Jonas Lind", about: "Reading on Thursday", at: "Yesterday" },
  { from: "Priya Raman", about: "Two boxes came damaged", at: "Yesterday" },
  { from: "Tomás Vidal", about: "A question about the lease", at: "Monday" },
  { from: "Aiko Mori", about: "Photos from the fair", at: "Monday" },
  { from: "Lena Hartmann", about: "The new opening hours", at: "Sunday" },
  { from: "City library", about: "Books on loan", at: "2 May" },
];

export default function AppShellPanes() {
  return (
    <AppShell
      layout="header-first"
      scroll="main"
      regionKey="f6"
      className="h-96 rounded-lg border border-border"
    >
      <AppShellHeader className="justify-between">
        <SidebarTrigger />
        <h3 className="font-semibold">Inbox</h3>
        <span className="text-muted-foreground text-sm tabular-nums">{letters.length} letters</span>
      </AppShellHeader>
      <AppShellBody>
        <Sidebar label="Post" resizable width="11rem" minWidth="9rem" maxWidth="18rem">
          <SidebarContent>
            <NavList label="Folders">
              {["Inbox", "Drafts", "Sent", "Archive"].map((name) => (
                <NavListItem key={name}>
                  <NavListLink href="#" current={name === "Inbox"}>
                    {name}
                  </NavListLink>
                </NavListItem>
              ))}
            </NavList>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>
        <AppShellMain label="Letters" padding={0}>
          <ul className="divide-y divide-border text-sm">
            {letters.map(({ from, about, at }) => (
              <li key={about} className="grid grid-cols-[1fr_auto] gap-x-4 px-4 py-3">
                <span className="font-medium">{from}</span>
                <span className="text-muted-foreground tabular-nums">{at}</span>
                <span className="text-muted-foreground">{about}</span>
              </li>
            ))}
          </ul>
        </AppShellMain>
      </AppShellBody>
    </AppShell>
  );
}
