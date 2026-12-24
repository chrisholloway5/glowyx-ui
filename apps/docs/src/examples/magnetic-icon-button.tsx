import { Button, Magnetic } from "glowyx-ui";
import { ArrowDown } from "lucide-react";

export default function MagneticIconButton() {
  return (
    <Magnetic reach={24} distance={6}>
      <Button size="icon-lg" aria-label="Go to the next section">
        <ArrowDown aria-hidden="true" />
      </Button>
    </Magnetic>
  );
}
