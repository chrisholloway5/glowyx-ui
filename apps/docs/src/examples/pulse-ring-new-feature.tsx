import { IconButton, PulseRing } from "glowyx-ui";
import { Bell, CalendarDays, Search } from "lucide-react";

export default function PulseRingNewFeature() {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
      <IconButton label="Search" variant="ghost">
        <Search />
      </IconButton>
      <IconButton label="Messages" variant="ghost">
        <Bell />
      </IconButton>
      <PulseRing repeat={3}>
        <IconButton label="Calendar, new" variant="outline">
          <CalendarDays />
        </IconButton>
      </PulseRing>
    </div>
  );
}
