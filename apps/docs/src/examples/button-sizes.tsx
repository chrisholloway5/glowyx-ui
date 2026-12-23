import { Button } from "glowyx-ui";
import { Plus } from "lucide-react";

export default function ButtonSizes() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm">Small</Button>
        <Button>Medium</Button>
        <Button size="lg">Large</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="icon-xs" variant="outline" aria-label="Add item, 24px">
          <Plus aria-hidden="true" />
        </Button>
        <Button size="icon-sm" variant="outline" aria-label="Add item, 32px">
          <Plus aria-hidden="true" />
        </Button>
        <Button size="icon" variant="outline" aria-label="Add item, 40px">
          <Plus aria-hidden="true" />
        </Button>
        <Button size="icon-lg" variant="outline" aria-label="Add item, 44px">
          <Plus aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
