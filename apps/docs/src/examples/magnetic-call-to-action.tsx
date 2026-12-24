import { Button, Magnetic } from "glowyx-ui";

export default function MagneticCallToAction() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Magnetic>
        <Button size="lg">Start for free</Button>
      </Magnetic>
      <Magnetic>
        <Button size="lg" variant="outline">
          Talk to us
        </Button>
      </Magnetic>
    </div>
  );
}
