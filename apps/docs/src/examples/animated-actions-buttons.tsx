import { AnimatedCheckIcon, AnimatedFilterIcon, AnimatedPlusIcon, Button } from "glowyx-ui";

export default function AnimatedActionsButtons() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>
        <AnimatedPlusIcon />
        Add a guest
      </Button>
      <Button variant="outline">
        <AnimatedFilterIcon />
        Filter
      </Button>
      <Button variant="secondary">
        <AnimatedCheckIcon />
        Confirm the date
      </Button>
    </div>
  );
}
