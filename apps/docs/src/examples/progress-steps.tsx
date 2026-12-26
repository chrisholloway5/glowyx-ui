import { Progress, ProgressLabel, ProgressValue } from "glowyx-ui";

export default function ProgressSteps() {
  return (
    <Progress value={2} steps={5} className="w-full max-w-sm">
      <ProgressLabel>Set up your shop</ProgressLabel>
      <ProgressValue />
    </Progress>
  );
}
