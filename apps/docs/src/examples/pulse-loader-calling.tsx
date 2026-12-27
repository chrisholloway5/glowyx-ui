import { Avatar, AvatarFallback, Button, PulseLoader } from "glowyx-ui";
import { PhoneOffIcon } from "lucide-react";

export default function PulseLoaderCalling() {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <PulseLoader rings={3} className="size-36" label="Calling Priya Raman">
        <Avatar className="size-full text-2xl">
          <AvatarFallback>PR</AvatarFallback>
        </Avatar>
      </PulseLoader>
      <div>
        <p className="font-semibold text-lg">Priya Raman</p>
        {/* The loader says it to screen readers. */}
        <p aria-hidden="true" className="text-muted-foreground text-sm">
          Calling
        </p>
      </div>
      <Button variant="destructive">
        <PhoneOffIcon /> Hang up
      </Button>
    </div>
  );
}
