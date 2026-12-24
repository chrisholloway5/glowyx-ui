import {
  AppShell,
  AppShellBody,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  Button,
} from "glowyx-ui";

export default function AppShellWithoutSidebar() {
  return (
    <AppShell scroll="main" className="h-96 rounded-lg border border-border">
      <AppShellHeader>
        <span className="font-semibold">Lantern Cinema</span>
        <Button size="sm" variant="outline" className="ms-auto">
          Tickets
        </Button>
      </AppShellHeader>
      <AppShellBody>
        <AppShellMain width="prose" label="About">
          <h3 className="font-semibold text-xl">One screen, ninety seats</h3>
          <p className="mt-3 text-muted-foreground">
            The Lantern opened in 1931 as a dance hall. Since 1974 it has shown one film each night,
            with an interval in which the projectionist makes tea.
          </p>
          <p className="mt-3 text-muted-foreground">
            The box office opens an hour before the film. Seats aren't numbered, so come early for
            the balcony.
          </p>
        </AppShellMain>
      </AppShellBody>
      <AppShellFooter className="text-muted-foreground text-sm">
        12 Mill Lane, open from Tuesday to Sunday
      </AppShellFooter>
    </AppShell>
  );
}
