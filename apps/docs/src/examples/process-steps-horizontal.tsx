import { ProcessStep, ProcessStepMeta, ProcessSteps, ProcessStepTitle } from "glowyx-ui";

const steps = [
  { title: "Ordered", when: "Monday", status: "done" },
  { title: "Packed", when: "Tuesday", status: "done" },
  { title: "On its way", when: "Since 8:40", status: "running" },
  { title: "At your door", when: "Wednesday", status: "pending" },
] as const;

export default function ProcessStepsHorizontal() {
  return (
    <ProcessSteps orientation="horizontal" label="Your order">
      {steps.map(({ title, when, status }) => (
        <ProcessStep key={title} status={status}>
          <ProcessStepTitle>{title}</ProcessStepTitle>
          <ProcessStepMeta>{when}</ProcessStepMeta>
        </ProcessStep>
      ))}
    </ProcessSteps>
  );
}
