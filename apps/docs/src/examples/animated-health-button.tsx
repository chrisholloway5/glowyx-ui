import { AnimatedHeartPulseIcon, AnimatedPawIcon, Button } from "glowyx-ui";

export default function AnimatedHealthButton() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button>
        <AnimatedHeartPulseIcon />
        Book a check-up
      </Button>
      <Button variant="outline">
        <AnimatedPawIcon />
        Register a pet
      </Button>
    </div>
  );
}
