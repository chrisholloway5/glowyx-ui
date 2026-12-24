import { Alert, AlertTitle, Badge, Button, Input, Kbd, ThemeScope } from "glowyx-ui";

const parts = [
  { contrast: "system", title: "Follows the system", note: "No class" },
  { contrast: "normal", title: "Never more", note: "contrast-normal" },
  { contrast: "more", title: "Always more", note: "contrast-more" },
] as const;

export default function ModeContrastAutomatic() {
  return (
    <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4">
      {parts.map(({ contrast, title, note }) => (
        <ThemeScope
          key={contrast}
          contrast={contrast}
          className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-4"
        >
          <div>
            <p className="font-medium">{title}</p>
            <p className="text-muted-foreground text-sm">{note}</p>
          </div>
          <Input aria-label={`A field, ${title}`} placeholder="Search" />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm">Book</Button>
            <Button size="sm" variant="secondary">
              Later
            </Button>
            <Kbd>B</Kbd>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="success">Paid</Badge>
            <Badge variant="warning">Late</Badge>
            <Badge variant="secondary">Draft</Badge>
          </div>
          <Alert variant="error" role="none">
            <AlertTitle>The card was refused</AlertTitle>
          </Alert>
        </ThemeScope>
      ))}
    </div>
  );
}
