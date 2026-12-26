import { Heading, IconText } from "glowyx-ui";
import { CalendarIcon, MapPinIcon, TicketIcon } from "lucide-react";

export default function IconTextFacts() {
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Heading level={3} size="title-md">
        Repair evening
      </Heading>
      <ul className="grid gap-1.5 text-muted-foreground text-sm">
        <IconText render={<li />} icon={<CalendarIcon />}>
          Thursday 14 May, 18:00 to 21:00
        </IconText>
        <IconText render={<li />} icon={<MapPinIcon />}>
          Old Tram Depot, 3 Canal Row
        </IconText>
        <IconText render={<li />} icon={<TicketIcon />}>
          Free, bring your own lamp
        </IconText>
      </ul>
    </div>
  );
}
