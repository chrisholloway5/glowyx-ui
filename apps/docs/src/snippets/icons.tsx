import { Button } from "glowyx-ui";
import { CalendarIcon } from "glowyx-ui/icons/calendar";
import { TruckDuotoneIcon } from "glowyx-ui/icons/truck";

export function Delivery() {
  return (
    <div className="flex flex-col items-start gap-4">
      <p className="flex items-center gap-2 text-lg">
        <TruckDuotoneIcon className="text-primary" />
        Arrives on Friday
      </p>
      <Button variant="outline">
        <CalendarIcon />
        Choose another day
      </Button>
    </div>
  );
}
