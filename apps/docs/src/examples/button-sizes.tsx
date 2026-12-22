import { Button } from "glowyx-ui";
import { Plus } from "lucide-react";

export default function ButtonSizes() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm">Small</Button>
      <Button>Medium</Button>
      <Button size="lg">Large</Button>
      <Button size="icon" variant="outline" aria-label="Add item">
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}
