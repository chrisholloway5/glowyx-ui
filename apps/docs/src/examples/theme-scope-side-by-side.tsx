import { Badge, Button, ThemeScope, type ThemeScopeProps } from "glowyx-ui";

const looks: { name: string; scope: ThemeScopeProps }[] = [
  { name: "Light", scope: { mode: "light" } },
  { name: "Dark", scope: { mode: "dark" } },
  { name: "Wireframe", scope: { mode: "light", wireframe: true } },
];

export default function ThemeScopeSideBySide() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      {looks.map(({ name, scope }) => (
        <ThemeScope
          key={name}
          {...scope}
          className="flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-4"
        >
          <Badge variant="secondary">{name}</Badge>
          <p className="font-semibold">Quarterly report</p>
          <p className="text-muted-foreground text-sm">Ready for you to read and sign.</p>
          <Button size="sm">Open</Button>
        </ThemeScope>
      ))}
    </div>
  );
}
