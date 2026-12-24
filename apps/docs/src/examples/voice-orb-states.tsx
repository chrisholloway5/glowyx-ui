import { VoiceOrb } from "glowyx-ui";

const states = ["idle", "connecting", "listening", "thinking", "speaking", "muted"] as const;

export default function VoiceOrbStates() {
  return (
    <ul className="grid w-full max-w-lg grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
      {states.map((state) => (
        <li key={state} className="flex flex-col items-center gap-3 text-sm">
          <VoiceOrb state={state} className="size-24" />
          <span className="text-muted-foreground first-letter:uppercase">{state}</span>
        </li>
      ))}
    </ul>
  );
}
