import { Button, Indicator } from "glowyx-ui";
import { BellIcon } from "lucide-react";

export default function IndicatorBasic() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Indicator count={3} label="3 unread messages">
        <Button variant="outline">Messages</Button>
      </Indicator>
      <Indicator count={128} label="128 new notifications">
        <Button variant="outline" size="icon" aria-label="Notifications">
          <BellIcon />
        </Button>
      </Indicator>
    </div>
  );
}
