import { ArtifactCard } from "glowyx-ui";
import { FileTextIcon, GlobeIcon, TableIcon } from "lucide-react";

export default function ArtifactCards() {
  return (
    <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
      <ArtifactCard title="Garden plan" kind="Document" version={2} active />
      <ArtifactCard
        title="What to sow, and when"
        kind="Table"
        icon={<TableIcon aria-hidden="true" />}
      />
      <ArtifactCard
        title="Watering reminder"
        kind="Page"
        status="running"
        lines={48}
        icon={<GlobeIcon aria-hidden="true" />}
      />
      <ArtifactCard
        title="Letter to the allotment office"
        kind="Document"
        status="error"
        icon={<FileTextIcon aria-hidden="true" />}
      />
    </div>
  );
}
