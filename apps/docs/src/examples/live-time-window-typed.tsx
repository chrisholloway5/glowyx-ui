import { LiveTimeWindow } from "glowyx-ui";

export default function LiveTimeWindowTyped() {
  return (
    <LiveTimeWindow
      defaultValue={{ last: 5400 }}
      choices={[900, 3600, 86400]}
      max={7 * 86400}
      locale="en-US"
      variant="ghost"
      size="sm"
    />
  );
}
