import { JourneyCard } from "glowyx-ui";

export default function JourneyCardDelayed() {
  return (
    <JourneyCard
      className="max-w-2xl"
      defaultOpen
      legs={[
        {
          mode: "train",
          line: "IC 118",
          from: "Zurich",
          to: "Milan",
          toDetail: "Platform 14",
          leaves: "2026-12-28T14:33:00+01:00",
          arrives: "2026-12-28T17:50:00+01:00",
          delay: 25,
        },
        {
          mode: "bus",
          line: "Coach 7",
          from: "Milan Bus Station",
          to: "Genoa",
          leaves: "2026-12-28T18:20:00+01:00",
          arrives: "2026-12-28T20:15:00+01:00",
        },
      ]}
    />
  );
}
