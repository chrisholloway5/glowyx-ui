import { DotMap } from "glowyx-ui";

const offices = [
  { id: "sfo", name: "San Francisco", note: "Head office", longitude: -122.4, latitude: 37.8 },
  { id: "nyc", name: "New York", note: "Sales", longitude: -74, latitude: 40.7 },
  { id: "gru", name: "São Paulo", note: "Support", longitude: -46.6, latitude: -23.6 },
  { id: "ber", name: "Berlin", note: "Engineering", longitude: 13.4, latitude: 52.5 },
  { id: "nbo", name: "Nairobi", note: "Support", longitude: 36.8, latitude: -1.3 },
  { id: "sin", name: "Singapore", note: "Operations", longitude: 103.8, latitude: 1.4 },
];

export default function DotMapBasic() {
  return (
    <DotMap points={offices} label="Our six offices" size="lg" density="fine" className="mx-auto" />
  );
}
