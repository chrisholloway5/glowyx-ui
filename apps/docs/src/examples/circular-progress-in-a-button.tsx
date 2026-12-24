import { Button, CircularProgress } from "glowyx-ui";

export default function CircularProgressInAButton() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <Button variant="outline">
        <CircularProgress value={62} size="xs" aria-label="Exported" />
        Cancel export
      </Button>
      <p className="flex items-center gap-2 text-sm">
        <CircularProgress value={null} size="xs" tone="default" aria-label="Syncing" />
        Syncing your changes
      </p>
    </div>
  );
}
