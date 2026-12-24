import { CopyCheckIcon } from "glowyx-ui";

export default function CopyCheckIconShapes() {
  return (
    <div className="flex flex-wrap gap-3">
      {(["sheets", "link", "clipboard"] as const).map((shape) => (
        <div
          key={shape}
          className="flex items-center gap-4 rounded-lg border border-border bg-card p-4"
        >
          <CopyCheckIcon shape={shape} size="lg" on={false} label={`${shape}, not copied`} />
          <CopyCheckIcon shape={shape} size="lg" on label={`${shape}, copied`} />
        </div>
      ))}
    </div>
  );
}
