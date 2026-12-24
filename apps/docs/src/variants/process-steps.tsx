import { ProcessStep, ProcessStepMeta, ProcessSteps, ProcessStepTitle } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type processSteps from "../content/items/process-steps.ts";

export default function ProcessStepsVariant({
  orientation,
  density,
  status,
}: CombinationOf<typeof processSteps>) {
  return (
    <div className={orientation === "horizontal" ? "w-[26rem] max-w-full" : "w-64 max-w-full"}>
      <ProcessSteps
        orientation={orientation}
        density={density}
        label={`${orientation}, ${density}, ${status}`}
      >
        <ProcessStep status="done">
          <ProcessStepTitle>Fetch</ProcessStepTitle>
          <ProcessStepMeta>3s</ProcessStepMeta>
        </ProcessStep>
        <ProcessStep status={status}>
          <ProcessStepTitle>Build</ProcessStepTitle>
        </ProcessStep>
        <ProcessStep>
          <ProcessStepTitle>Publish</ProcessStepTitle>
        </ProcessStep>
      </ProcessSteps>
    </div>
  );
}
