import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
} from "glowyx-ui";

const steps = [
  { value: "file", title: "File" },
  { value: "columns", title: "Columns", status: "error" },
  { value: "rows", title: "Rows", status: "warning" },
  { value: "check", title: "Check", status: "loading" },
  { value: "import", title: "Import" },
] as const;

export default function StepperErrors() {
  return (
    <Stepper
      steps={steps.map(({ value }) => value)}
      defaultValue="check"
      linear
      label="Import members"
      className="max-w-2xl"
    >
      <StepperList>
        {steps.map((step) => (
          <StepperItem
            key={step.value}
            value={step.value}
            status={"status" in step ? step.status : undefined}
          >
            <StepperTrigger>
              <StepperIndicator />
              <StepperTitle>{step.title}</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  );
}
