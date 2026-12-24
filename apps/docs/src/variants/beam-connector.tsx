import { BeamConnector, BeamConnectorLine, BeamConnectorNode } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type beamConnector from "../content/items/beam-connector.ts";

const box = "rounded-lg border border-border bg-card px-3 py-2 text-sm";

export default function BeamConnectorVariant({
  shape,
  flow,
  arrow,
  line,
}: CombinationOf<typeof beamConnector>) {
  return (
    <BeamConnector
      label={`A ${line} ${shape} line, light ${flow}, arrow ${arrow}`}
      className="flex h-24 w-56 justify-between"
    >
      <BeamConnectorNode id="mail" className={`self-start ${box}`}>
        Mail
      </BeamConnectorNode>
      <BeamConnectorNode id="hub" className={`self-end ${box}`}>
        Hub
      </BeamConnectorNode>
      <BeamConnectorLine
        from="mail"
        to="hub"
        shape={shape}
        flow={flow}
        arrow={arrow}
        dashed={line === "dashed"}
      />
    </BeamConnector>
  );
}
