import { Button, Illustration } from "glowyx-ui";

export default function IllustrationBasic() {
  return (
    <div className="flex max-w-sm flex-col items-center gap-4 text-center">
      <Illustration>
        <rect
          x="64"
          y="22"
          width="80"
          height="100"
          rx="8"
          transform="rotate(7 104 72)"
          fill="var(--glowyx-art-soft)"
        />
        <rect x="56" y="26" width="80" height="100" rx="8" fill="var(--glowyx-art-surface)" />
        <path d="M70 46h26" stroke="var(--glowyx-art-accent)" />
        <path d="M70 62h52M70 76h52M70 90h30" />
        <circle cx="138" cy="112" r="17" fill="var(--glowyx-art-accent)" stroke="none" />
        <path d="M138 104v16M130 112h16" stroke="var(--glowyx-art-surface)" />
        <path data-detail="" d="M34 48h8M38 44v8M166 60h6M169 57v6M30 98h.01M172 88h.01" />
      </Illustration>
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">No invoices yet</h3>
        <p className="text-muted-foreground text-sm">
          Write your first one, and it stands here with the day it is due.
        </p>
      </div>
      <Button>New invoice</Button>
    </div>
  );
}
