import { Link, LocatorMap, LocatorMapPin } from "glowyx-ui";

const offices = [
  ["Lisbon", "Head office", 38.72, -9.14, "Rua das Flores 41"],
  ["Amsterdam", "Design", 52.37, 4.9, "Prinsengracht 212"],
  ["Copenhagen", "Sales in the north", 55.68, 12.57, "Vesterbrogade 9"],
  ["Vienna", "Support", 48.21, 16.37, "Lindengasse 18"],
  ["Athens", "Workshop", 37.98, 23.73, "Ermou 77"],
] as const;

export default function LocatorMapOffices() {
  return (
    <LocatorMap label="Our offices" list="beside" defaultValue="Lisbon">
      {offices.map(([city, what, latitude, longitude, street]) => (
        <LocatorMapPin
          key={city}
          value={city}
          title={city}
          description={what}
          latitude={latitude}
          longitude={longitude}
        >
          {street} · <Link href={`#${city.toLowerCase()}`}>Directions</Link>
        </LocatorMapPin>
      ))}
    </LocatorMap>
  );
}
