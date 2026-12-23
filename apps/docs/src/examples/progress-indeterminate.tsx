import { Progress, ProgressLabel } from "glowyx-ui";

export default function ProgressIndeterminate() {
  return (
    <Progress value={null} className="w-full max-w-sm">
      <ProgressLabel>Preparing your download</ProgressLabel>
    </Progress>
  );
}
