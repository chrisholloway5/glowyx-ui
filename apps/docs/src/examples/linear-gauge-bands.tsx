import { LinearGauge } from "glowyx-ui";

export default function LinearGaugeBands() {
  return (
    <LinearGauge
      label="Acidity of the pool"
      value={7.7}
      min={6}
      max={9}
      bands={[
        { to: 7, label: "Too acid", tone: "error" },
        { to: 7.6, label: "Good", tone: "success" },
        { to: 8, label: "Rather high", tone: "warning" },
        { to: 9, label: "Too high", tone: "error" },
      ]}
      target={7.3}
      size="lg"
      locale="en-US"
      className="max-w-md"
    />
  );
}
