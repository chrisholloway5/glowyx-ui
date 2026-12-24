import { Button, Input } from "glowyx-ui";

const styles = [
  "focus-style-ring",
  "focus-style-double",
  "focus-style-block",
  "focus-style-inset",
  "focus-style-glow",
];

export default function PresetFocusAll() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <p className="text-muted-foreground text-sm">Press Tab to go from one to the next.</p>
      {styles.map((name) => (
        <div
          key={name}
          className={`${name} grid items-center gap-3 sm:grid-cols-[11rem_minmax(0,1fr)]`}
        >
          <p className="font-mono text-muted-foreground text-xs">{name}</p>
          <div className="flex gap-3">
            <Input className="min-w-0" aria-label={`Field with ${name}`} placeholder="Search" />
            <Button>Search</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
