import { Illustration } from "glowyx-ui";

function Moon() {
  return (
    <Illustration label="A window with the moon behind it">
      <rect x="52" y="20" width="96" height="104" rx="10" fill="var(--glowyx-art-surface)" />
      <path
        d="M122 62a22 22 0 1 1-24-24 17 17 0 0 0 24 24z"
        fill="var(--glowyx-art-accent)"
        stroke="none"
      />
      <path data-detail="" d="M128 38v6M125 41h6M72 38h.01M76 88h.01M130 84h.01" />
      <path d="M52 100h96" />
      <rect x="42" y="120" width="116" height="10" rx="5" fill="var(--glowyx-art-soft)" />
    </Illustration>
  );
}

export default function IllustrationInDarkMode() {
  return (
    <div className="flex flex-wrap justify-center gap-4">
      <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-background p-6 text-foreground">
        <Moon />
        <p className="text-muted-foreground text-sm">In the mode of the page</p>
      </div>
      <div className="dark flex flex-col items-center gap-2 rounded-xl border border-border bg-background p-6 text-foreground">
        <Moon />
        <p className="text-muted-foreground text-sm">Always in dark mode</p>
      </div>
    </div>
  );
}
