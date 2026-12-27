import { Gauge } from "glowyx-ui";

export default function GaugeBasic() {
  return (
    <Gauge label="Battery" showLabel value={72} caption="About four hours left" locale="en-US" />
  );
}
