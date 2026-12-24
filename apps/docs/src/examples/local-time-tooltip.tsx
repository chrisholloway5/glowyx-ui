import { LocalTime } from "glowyx-ui";

const teams = ["America/Los_Angeles", "Europe/London", "Australia/Sydney"];

export default function LocalTimeTooltip() {
  return (
    <p className="max-w-md text-sm">
      The servers are updated on <LocalTime value="2027-02-06T22:00:00Z" zones={teams} /> and may be
      away for ten minutes.
    </p>
  );
}
