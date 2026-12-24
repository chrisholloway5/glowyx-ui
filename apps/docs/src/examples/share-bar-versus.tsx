import { ShareBar } from "glowyx-ui";

const possession = [
  { team: "Harbour Rovers", minutes: 52 },
  { team: "Mill Valley", minutes: 38 },
];

export default function ShareBarVersus() {
  return (
    <ShareBar
      data={possession}
      index="team"
      series={{ key: "minutes", label: "Minutes with the ball" }}
      size="lg"
      labels
      format={{ style: "unit", unit: "minute" }}
      label="Minutes with the ball"
      showLabel
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
