"use client";

import {
  Artifact,
  ArtifactActions,
  ArtifactContent,
  ArtifactCopy,
  ArtifactHeader,
  ArtifactTitle,
  ArtifactVersions,
  Button,
} from "glowyx-ui";
import { useState } from "react";

const drafts = [
  "Walk along the river to the mill, then take the bus back.",
  "Walk along the river to the mill, eat there, then take the bus back at four.",
  "Take the bus to the mill at eleven, eat there, and walk back along the river.",
];

export default function ArtifactVersionsExample() {
  const [versions, setVersions] = useState(drafts);

  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-3">
      <Artifact
        variant="card"
        title="Sunday at the mill"
        kind="Plan"
        versions={versions.length}
        onRestore={(version) => setVersions([...versions, versions[version] ?? ""])}
      >
        <ArtifactHeader>
          <ArtifactTitle level={3} />
          <ArtifactActions>
            <ArtifactVersions />
            <ArtifactCopy text={(version) => versions[version] ?? ""} />
          </ArtifactActions>
        </ArtifactHeader>
        <ArtifactContent className="min-h-24">{(version) => versions[version]}</ArtifactContent>
      </Artifact>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setVersions([...versions, `${drafts[2]} Bring an umbrella.`])}
      >
        Let the assistant add a version
      </Button>
    </div>
  );
}
