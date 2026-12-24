import { Badge, Button, Input, ThemeScope, themeSettings } from "glowyx-ui";

export default function PresetGrayAll() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-2">
      {themeSettings.gray.map((gray) =>
        (["light", "dark"] as const).map((mode) => (
          <ThemeScope
            key={`${gray} ${mode}`}
            gray={gray}
            mode={mode}
            className="flex flex-col gap-3 rounded-lg border border-border p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">{gray}</p>
              <Badge variant="secondary">{mode}</Badge>
            </div>
            <div className="rounded-md border border-border bg-card p-4 text-card-foreground">
              <p className="text-sm">Ferry to the island</p>
              <p className="text-muted-foreground text-sm">Every hour until ten.</p>
              <div className="mt-3 flex gap-2">
                <Input aria-label={`Name, ${gray} ${mode}`} placeholder="Your name" />
                <Button variant="secondary">Book</Button>
              </div>
            </div>
          </ThemeScope>
        )),
      )}
    </div>
  );
}
