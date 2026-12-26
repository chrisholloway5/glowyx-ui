import { JourneyCard } from "glowyx-ui";

export default function JourneyCardFlight() {
  return (
    <JourneyCard
      className="max-w-2xl"
      hourCycle={12}
      legs={[
        {
          mode: "plane",
          line: "GX 71",
          from: "Auckland",
          to: "Honolulu",
          leaves: "2026-12-28T23:55:00+13:00",
          arrives: "2026-12-28T09:40:00-10:00",
        },
        {
          mode: "plane",
          line: "GX 204",
          from: "Honolulu",
          to: "San Francisco",
          leaves: "2026-12-28T10:30:00-10:00",
          arrives: "2026-12-28T17:35:00-08:00",
        },
      ]}
      badges={["1 bag included"]}
      price="1120"
      currency="NZD"
    />
  );
}
