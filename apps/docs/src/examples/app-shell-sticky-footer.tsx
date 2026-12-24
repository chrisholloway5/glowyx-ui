import {
  AppShell,
  AppShellBody,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  Button,
  Field,
  FieldLabel,
  Input,
} from "glowyx-ui";

const fields = [
  ["Name", "Harbour Books"],
  ["Street", "8 Quay Street"],
  ["Town", "Falmouth"],
  ["Telephone", "01326 555 0142"],
  ["Opening hours", "Tuesday to Saturday, 10 to 6"],
];

export default function AppShellStickyFooter() {
  return (
    // The shell scrolls here, as the window does in an app.
    <AppShell className="h-96 min-h-0 overflow-y-auto rounded-lg border border-border">
      <AppShellHeader>
        <h3 className="font-semibold">Your shop</h3>
      </AppShellHeader>
      <AppShellBody>
        <AppShellMain width="sm">
          <div className="grid gap-5">
            {fields.map(([label, value]) => (
              <Field key={label}>
                <FieldLabel>{label}</FieldLabel>
                <Input defaultValue={value} />
              </Field>
            ))}
          </div>
        </AppShellMain>
      </AppShellBody>
      <AppShellFooter sticky className="flex justify-end gap-2">
        <Button variant="ghost">Cancel</Button>
        <Button>Save</Button>
      </AppShellFooter>
    </AppShell>
  );
}
