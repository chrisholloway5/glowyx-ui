import { Button } from "glowyx-ui";
import { Plus } from "lucide-react";

const iconSizes = ["icon-xs", "icon-sm", "icon", "icon-lg"] as const;

export default function ButtonSizes() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm">sm</Button>
        <Button size="md">md</Button>
        <Button size="lg">lg</Button>
      </div>
      <div className="flex flex-wrap items-end gap-6">
        {iconSizes.map((size) => (
          <div key={size} className="flex flex-col items-center gap-2">
            <Button size={size} variant="outline" aria-label={`Add item, ${size}`}>
              <Plus aria-hidden="true" />
            </Button>
            <span className="text-muted-foreground text-xs">{size}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
