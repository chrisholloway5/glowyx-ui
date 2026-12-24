import { CircularProgress, CircularProgressLabel, CircularProgressValue } from "glowyx-ui";

const files = [
  { name: "budget.xlsx", value: 100, status: "complete" },
  { name: "floor-plan.pdf", value: 72, status: "error" },
  { name: "photos.zip", value: 34, status: "running" },
] as const;

export default function CircularProgressOutcomes() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-8">
      {files.map(({ name, value, status }) => (
        <CircularProgress key={name} value={value} status={status} size="lg">
          <CircularProgressValue />
          <CircularProgressLabel>{name}</CircularProgressLabel>
        </CircularProgress>
      ))}
    </div>
  );
}
