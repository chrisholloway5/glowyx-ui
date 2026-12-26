import {
  Artifact,
  ArtifactActions,
  ArtifactContent,
  ArtifactCopy,
  ArtifactHeader,
  ArtifactTab,
  ArtifactTabs,
  ArtifactTitle,
  ArtifactVersions,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/artifact.ts";

export default function ArtifactVariant({ variant, status, size }: CombinationOf<typeof item>) {
  return (
    <div className="h-64 w-lg max-w-full">
      <Artifact
        title="Garden plan"
        kind="Document"
        versions={2}
        onClose={() => {}}
        onRetry={() => {}}
        {...{ variant, status, size }}
      >
        <ArtifactHeader>
          <ArtifactTitle level={3} />
          <ArtifactTabs>
            <ArtifactTab value="preview">Preview</ArtifactTab>
            <ArtifactTab value="source">Source</ArtifactTab>
          </ArtifactTabs>
          <ArtifactActions>
            <ArtifactVersions />
            <ArtifactCopy text={() => "Beans by the fence, peas behind them."} />
          </ArtifactActions>
        </ArtifactHeader>
        <ArtifactContent value="preview">Beans by the fence, peas behind them.</ArtifactContent>
        <ArtifactContent value="source">Beans by the fence, peas</ArtifactContent>
      </Artifact>
    </div>
  );
}
