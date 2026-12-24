import { Button, SendStopIcon } from "glowyx-ui";

const states = [
  ["voice", "Speak"],
  ["send", "Send"],
  ["waiting", "Stop, before the first word"],
  ["stop", "Stop"],
] as const;

export default function SendStopIconBasic() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      {states.map(([state, name]) => (
        <Button key={state} size="icon" className="rounded-full" aria-label={name}>
          <SendStopIcon state={state} size="md" />
        </Button>
      ))}
    </div>
  );
}
