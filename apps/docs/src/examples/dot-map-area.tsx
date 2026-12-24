import { DotMap } from "glowyx-ui";

const africa = [-19, -36, 53, 38] as const;

const hubs = [
  { id: "dkr", name: "Dakar", note: "Open", longitude: -17.4, latitude: 14.7 },
  { id: "acc", name: "Accra", note: "Open", longitude: -0.2, latitude: 5.6 },
  { id: "cai", name: "Cairo", note: "Open", longitude: 31.2, latitude: 30 },
  {
    id: "kgl",
    name: "Kigali",
    note: "Opens in spring",
    longitude: 30.1,
    latitude: -1.9,
    tone: "warning",
  },
  { id: "jnb", name: "Johannesburg", note: "Open", longitude: 28, latitude: -26.2 },
] as const;

export default function DotMapArea() {
  return (
    <DotMap
      points={hubs}
      highlight={hubs.map(({ longitude, latitude }) => ({ longitude, latitude, radius: 600 }))}
      area={africa}
      dot="hexagon"
      label="Hubs in Africa, and what they reach in a day"
      showLabel
      size="lg"
      className="mx-auto"
    />
  );
}
