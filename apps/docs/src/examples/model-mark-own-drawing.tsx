import { ModelMark } from "glowyx-ui";
import { Bird, Waves } from "lucide-react";

export default function ModelMarkOwnDrawing() {
  return (
    <div className="flex flex-wrap items-center gap-6 text-sm">
      <span className="flex items-center gap-3">
        <ModelMark name="Tern" tone="chart-2" shape="circle">
          <Bird aria-hidden="true" />
        </ModelMark>
        Tern
      </span>
      <span className="flex items-center gap-3">
        <ModelMark name="Harbour" tone="chart-4" shape="hexagon">
          <Waves aria-hidden="true" />
        </ModelMark>
        Harbour
      </span>
      {/* Nothing beside it says the name, so the mark does. */}
      <ModelMark name="Nova 3" decorative={false} />
    </div>
  );
}
