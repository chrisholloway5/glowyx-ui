import { Illustration } from "glowyx-ui";

const tones = [
  ["primary", "Primary"],
  ["neutral", "Neutral"],
  ["warm", "Warm"],
] as const;

export default function IllustrationTones() {
  return (
    <div className="flex flex-wrap justify-center gap-6">
      {tones.map(([tone, name]) => (
        <figure key={tone} className="flex flex-col items-center gap-2">
          <Illustration tone={tone}>
            <rect x="38" y="26" width="124" height="94" rx="10" fill="var(--glowyx-art-surface)" />
            <path d="M38 46h124" />
            <path data-detail="" d="M50 36h.01M58 36h.01M66 36h.01" strokeWidth="4" />
            <rect x="54" y="82" width="16" height="24" rx="3" fill="var(--glowyx-art-soft)" />
            <rect x="80" y="70" width="16" height="36" rx="3" fill="var(--glowyx-art-soft)" />
            <rect
              x="106"
              y="58"
              width="16"
              height="48"
              rx="3"
              fill="var(--glowyx-art-accent)"
              stroke="none"
            />
            <rect x="132" y="76" width="16" height="30" rx="3" fill="var(--glowyx-art-soft)" />
          </Illustration>
          <figcaption className="text-muted-foreground text-sm">{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}
