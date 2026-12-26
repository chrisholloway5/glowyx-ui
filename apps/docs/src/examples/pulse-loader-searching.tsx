import { Button, PulseLoader } from "glowyx-ui";
import { BluetoothIcon } from "lucide-react";

export default function PulseLoaderSearching() {
  return (
    <div className="flex w-full max-w-md flex-wrap items-center gap-4 rounded-lg border border-border p-4">
      <PulseLoader variant="radar" size="xl" decorative>
        <BluetoothIcon />
      </PulseLoader>
      <div className="min-w-0 flex-1 basis-40">
        <p role="status" className="font-medium">
          Looking for devices
        </p>
        <p className="text-muted-foreground text-sm">Keep yours switched on and close by.</p>
      </div>
      <Button variant="outline" size="sm">
        Cancel
      </Button>
    </div>
  );
}
