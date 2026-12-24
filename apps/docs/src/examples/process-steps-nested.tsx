import {
  ProcessStep,
  ProcessStepContent,
  ProcessStepMeta,
  ProcessSteps,
  ProcessStepTitle,
} from "glowyx-ui";

const browsers = [
  { name: "Chrome", status: "done", meta: "212 tests" },
  { name: "Firefox", status: "running", progress: 64, meta: "136 of 212" },
  { name: "Safari", status: "running", progress: 31, meta: "66 of 212" },
] as const;

export default function ProcessStepsNested() {
  return (
    <ProcessSteps label="Checks" className="max-w-md">
      <ProcessStep status="done">
        <ProcessStepTitle>Types and style</ProcessStepTitle>
        <ProcessStepMeta>38s</ProcessStepMeta>
      </ProcessStep>
      <ProcessStep status="running">
        <ProcessStepTitle>Tests in three browsers</ProcessStepTitle>
        <ProcessStepContent>
          <ProcessSteps density="compact" label="Browsers">
            {browsers.map(({ name, meta, ...step }) => (
              <ProcessStep key={name} {...step}>
                <ProcessStepTitle>{name}</ProcessStepTitle>
                <ProcessStepMeta>{meta}</ProcessStepMeta>
              </ProcessStep>
            ))}
          </ProcessSteps>
        </ProcessStepContent>
      </ProcessStep>
      <ProcessStep status="waiting">
        <ProcessStepTitle>Approval by a second person</ProcessStepTitle>
      </ProcessStep>
      <ProcessStep>
        <ProcessStepTitle>Merge</ProcessStepTitle>
      </ProcessStep>
    </ProcessSteps>
  );
}
