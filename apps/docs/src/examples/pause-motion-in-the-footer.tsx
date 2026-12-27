import { MotionScope, PauseMotionButton, Waves } from "glowyx-ui";

export default function PauseMotionInTheFooter() {
  return (
    // In your app the scope stands in the layout, around every page.
    <MotionScope storageKey="example-motion">
      <div className="flex w-full flex-col overflow-hidden rounded-lg border border-border">
        <div className="relative isolate overflow-hidden px-6 pt-10 pb-24">
          <Waves />
          <p className="max-w-xs text-balance font-semibold text-xl">
            The ferry runs every hour, in any weather
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-border border-t bg-card px-6 py-3 text-muted-foreground text-sm">
          <p>Come back tomorrow: it remembers your choice.</p>
          <PauseMotionButton />
        </div>
      </div>
    </MotionScope>
  );
}
