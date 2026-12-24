import { Button, HoverFill } from "glowyx-ui";

export default function HoverFillButton() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" size="lg" className="relative isolate">
        <HoverFill />
        Plan a visit
      </Button>
      <Button variant="outline" size="lg" className="relative isolate">
        <HoverFill shape="edge" />
        See the rooms
      </Button>
    </div>
  );
}
