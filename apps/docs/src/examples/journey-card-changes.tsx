import { JourneyCard } from "glowyx-ui";

export default function JourneyCardChanges() {
  return (
    <JourneyCard
      className="max-w-2xl"
      defaultOpen
      showDate
      legs={[
        {
          mode: "train",
          line: "RJX 42",
          carrier: "Alpine Rail",
          from: "Vienna",
          fromDetail: "Platform 4",
          to: "Linz",
          leaves: "2026-12-28T21:10:00+01:00",
          arrives: "2026-12-28T22:25:00+01:00",
        },
        {
          mode: "train",
          line: "NJ 490",
          carrier: "Night Lines",
          from: "Linz",
          fromDetail: "Platform 1",
          to: "Hamburg",
          leaves: "2026-12-28T22:50:00+01:00",
          arrives: "2026-12-29T08:25:00+01:00",
          note: "Seat reservation needed",
        },
      ]}
      price="79.00"
      currency="EUR"
      priceNote="Couchette, 1 adult"
    />
  );
}
