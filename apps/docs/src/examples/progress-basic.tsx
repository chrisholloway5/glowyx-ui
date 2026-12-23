import { Progress, ProgressLabel, ProgressValue } from "glowyx-ui";

export default function ProgressBasic() {
  return (
    <Progress value={60} className="w-full max-w-sm">
      <ProgressLabel>Uploading report</ProgressLabel>
      <ProgressValue />
    </Progress>
  );
}
