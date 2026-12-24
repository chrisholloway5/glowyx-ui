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
  SidebarHeader,
  SidebarTrigger,
} from "glowyx-ui";

const facts = [
  ["Taken", "4 May, 06:12"],
  ["Lens", "35 mm"],
  ["Size", "24 MB"],
];

export default function AppShellDetails() {
  return (
    <AppShell
      scroll="main"
      defaultOpen={{ main: false }}
      className="h-96 rounded-lg border border-border"
    >
      <AppShellHeader>
        <SidebarTrigger label="Toggle albums" />
        <h3 className="min-w-0 flex-1 font-semibold">Harbour at dawn</h3>
        <SidebarTrigger sidebar="details" label="Toggle details" />
      </AppShellHeader>
      <AppShellBody>
        <Sidebar label="Albums" width="11rem">
          <SidebarContent>
            <NavList label="Albums">
              {["Coast", "Trains", "Winter"].map((name) => (
                <NavListItem key={name}>
                  <NavListLink href="#" current={name === "Coast"}>
                    {name}
                  </NavListLink>
                </NavListItem>
              ))}
            </NavList>
          </SidebarContent>
        </Sidebar>
        <AppShellMain label="Photo">
          <div
            role="img"
            aria-label="The harbour before sunrise, with two boats going out"
            className="aspect-3/2 rounded-lg bg-linear-to-b from-sky-300 via-orange-200 to-slate-600"
          />
          <p className="mt-3 text-muted-foreground text-sm">
            Two boats going out before sunrise, seen from the old pier.
          </p>
        </AppShellMain>
        <Sidebar name="details" side="end" label="Details" width="13rem">
          <SidebarHeader className="px-4 pt-4 font-semibold text-sm">Details</SidebarHeader>
          <SidebarContent className="px-4">
            <dl className="grid gap-3 text-sm">
              {facts.map(([name, value]) => (
                <div key={name}>
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </SidebarContent>
        </Sidebar>
      </AppShellBody>
    </AppShell>
  );
}
