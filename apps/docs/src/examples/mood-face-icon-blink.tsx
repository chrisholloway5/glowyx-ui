import { MoodFaceIcon } from "glowyx-ui";

export default function MoodFaceIconBlink() {
  return (
    <div className="grid max-w-64 justify-items-center gap-3 text-center text-sm">
      <MoodFaceIcon blink value={0.7} size={64} weight="light" className="text-primary" />
      <p className="font-medium">Nothing to do today</p>
      <p className="text-muted-foreground">New tasks show up here as soon as somebody adds one.</p>
    </div>
  );
}
