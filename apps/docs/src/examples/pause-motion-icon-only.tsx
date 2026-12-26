import { MotionScope, Particles, PauseMotionButton } from "glowyx-ui";

export default function PauseMotionIconOnly() {
  return (
    <MotionScope>
      <div className="relative isolate flex min-h-64 w-full items-center justify-center overflow-hidden rounded-lg border border-border px-6 text-center">
        <Particles />
        <p className="max-w-sm text-balance font-bold text-3xl">Nights that are still dark</p>
        <PauseMotionButton iconOnly variant="outline" className="absolute end-3 bottom-3" />
      </div>
    </MotionScope>
  );
}
