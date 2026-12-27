import {
  Button,
  FloatingWindow,
  FloatingWindowBody,
  FloatingWindowContent,
  FloatingWindowControls,
  FloatingWindowHeader,
  FloatingWindowTitle,
  FloatingWindowTrigger,
} from "glowyx-ui";

const keys = [
  ["New invoice", "N"],
  ["Search", "/"],
  ["Mark as paid", "P"],
  ["Next one", "J"],
] as const;

export default function FloatingWindowRemembered() {
  return (
    <FloatingWindow
      rememberAs="shortcuts-window"
      initialPlacement="top-right"
      defaultSize={{ width: 280, height: 220 }}
    >
      <FloatingWindowTrigger render={<Button variant="outline" />}>Shortcuts</FloatingWindowTrigger>
      <FloatingWindowContent>
        <FloatingWindowHeader>
          <FloatingWindowTitle>Shortcuts</FloatingWindowTitle>
          <FloatingWindowControls />
        </FloatingWindowHeader>
        <FloatingWindowBody>
          <dl className="grid gap-2">
            {keys.map(([name, key]) => (
              <div key={name} className="flex justify-between gap-4">
                <dt>{name}</dt>
                <dd className="font-mono text-muted-foreground">{key}</dd>
              </div>
            ))}
          </dl>
        </FloatingWindowBody>
      </FloatingWindowContent>
    </FloatingWindow>
  );
}
