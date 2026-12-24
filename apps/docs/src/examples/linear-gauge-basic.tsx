import { LinearGauge } from "glowyx-ui";

export default function LinearGaugeBasic() {
  return (
    <LinearGauge
      label="Share price between its lowest and highest of the year"
      value={41.8}
      min={28}
      max={56}
      format={{ style: "currency", currency: "USD" }}
      locale="en-US"
      className="max-w-md"
    />
  );
}
