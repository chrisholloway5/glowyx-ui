import { Badge, Button, Input, Progress, ThemeScope, themeSettings } from "glowyx-ui";

export default function PresetNightAll() {
  return (
    <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-4">
      {themeSettings.night.map((night) => (
        <ThemeScope
          key={night}
          mode="dark"
          night={night}
          className="flex flex-col gap-4 rounded-xl border border-border p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium capitalize">{night}</p>
            <Badge variant="secondary">23:40</Badge>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground">
            <div>
              <p className="font-medium text-sm">Harbour at six</p>
              <p className="text-muted-foreground text-sm">Field recordings, part 3</p>
            </div>
            <Progress value={38} aria-label={`Played, ${night}`} />
            <Input aria-label={`Note, ${night}`} placeholder="Add a note" />
            <Button size="sm">Play</Button>
          </div>
        </ThemeScope>
      ))}
    </div>
  );
}
