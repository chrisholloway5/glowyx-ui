import { DiffViewer } from "glowyx-ui";

const cities = [
  ["ams", "Amsterdam", "Europe/Amsterdam"],
  ["ath", "Athens", "Europe/Athens"],
  ["ber", "Berlin", "Europe/Berlin"],
  ["bog", "Bogotá", "America/Bogota"],
  ["cpt", "Cape Town", "Africa/Johannesburg"],
  ["del", "Delhi", "Asia/Kolkata"],
  ["hel", "Helsinki", "Europe/Helsinki"],
  ["lis", "Lisbon", "Europe/Lisbon"],
  ["lim", "Lima", "America/Lima"],
  ["nbo", "Nairobi", "Africa/Nairobi"],
  ["osa", "Osaka", "Asia/Tokyo"],
  ["osl", "Oslo", "Europe/Oslo"],
  ["per", "Perth", "Australia/Perth"],
  ["rey", "Reykjavík", "Atlantic/Reykjavik"],
  ["sea", "Seattle", "America/Los_Angeles"],
  ["seo", "Seoul", "Asia/Seoul"],
];
const write = (rows: string[][]) =>
  `[\n${rows.map(([id, name, zone]) => `  { "id": "${id}", "name": "${name}", "zone": "${zone}" }`).join(",\n")}\n]\n`;

const before = write(
  cities.flatMap((city) => [city, [`${city[0]}-2`, `${city[1]} North`, `${city[2]}`]]),
);
const after = before
  .replace('"Osaka", "zone": "Asia/Tokyo"', '"Osaka", "zone": "Asia/Tokyo", "closed": true')
  .replace('"Lima North"', '"Lima Old Town"');

export default function DiffViewerLongFile() {
  return <DiffViewer before={before} after={after} title="branches.json" layout="split" wrap />;
}
