import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
} from "glowyx-ui";

const steps = [
  { value: "account", title: "Account", description: "Your name and mail" },
  { value: "team", title: "Team", description: "Who works with you", optional: true },
  { value: "plan", title: "Plan", description: "Pay by month or year" },
];

export default function StepperBar() {
  return (
    <Stepper
      steps={steps.map(({ value }) => value)}
      defaultValue="team"
      variant="bar"
      label="Set up"
      className="max-w-xl"
    >
      <StepperList>
        {steps.map(({ value, title, description, optional }) => (
          <StepperItem key={value} value={value} optional={optional}>
            <StepperTrigger>
              <StepperIndicator />
              <StepperTitle>{title}</StepperTitle>
              <StepperDescription>{description}</StepperDescription>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  );
}
