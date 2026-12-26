import { hash } from "../seeded-random";
import type { Customer } from "../types";

/** Places that are on no map. Their customers are put together by rule, and nobody is meant. */
const towns = [
  "Osterfen",
  "Kelpworth",
  "Pellingrove",
  "Marrowick",
  "Thistlehythe",
  "Brackenfold",
  "Saltrey Quay",
  "Fennimere",
  "Quarrelby",
  "Oxmantle",
  "Wendlecote",
  "Gorsewick",
  "Hollinsea",
  "Yarrowdene",
  "Pikestead",
  "Ternhallow",
  "Dunmarrow",
  "Little Averne",
];

const kinds = [
  ["Cycles", "Shop"],
  ["Bike Works", "Workshop"],
  ["Wheel Room", "Workshop"],
  ["Repair Bench", "Workshop"],
  ["Cargo Bikes", "Shop"],
  ["Cycle Hire", "Hire"],
  ["Riders Club", "Club"],
  ["Bike Kitchen", "Workshop"],
  ["Frame & Fork", "Shop"],
] as const;

const streets = [
  "Tannery Lane",
  "Lock Street",
  "Station Yard",
  "Mill Bank",
  "Cooper's Row",
  "Long Quay",
  "Chapel Field",
  "Foundry Road",
];

const firstNames = [
  "Ilse",
  "Tomasz",
  "Nadia",
  "Corin",
  "Marit",
  "Yusuf",
  "Petra",
  "Emeka",
  "Saoirse",
  "Luca",
  "Hanne",
  "Ravi",
  "Odile",
  "Bram",
  "Zofia",
  "Idris",
];
const lastNames = [
  "Varrowby",
  "Kestelman",
  "Oduyale",
  "Lindqvarn",
  "Marchetto",
  "Hollenrake",
  "Szelag",
  "Fairbourne",
  "Ndlela",
  "Okkerse",
  "Tamblynd",
  "Brisenholt",
];

const pick = <T>(list: readonly T[], share: number) => list[Math.floor(share * list.length)] as T;
const plain = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, "-");

export function sampleCustomers(): Customer[] {
  return towns.flatMap((town, t) =>
    kinds.map(([word, kind], k): Customer => {
      const at = t * kinds.length + k;
      const contact = `${pick(firstNames, hash(at, 21))} ${pick(lastNames, hash(at, 22))}`;
      const postcode = 1000 + t * 173 + k;
      return {
        id: `C${String(1001 + at)}`,
        name: `${town} ${word}`,
        kind,
        town,
        address: `${1 + Math.floor(hash(at, 23) * 88)} ${pick(streets, hash(at, 24))}, ${postcode} ${town}`,
        contact,
        email: `${plain(contact.split(" ")[0] ?? "")}@${plain(`${town} ${word}`)}.example`,
        // 555 is kept free for made-up numbers.
        phone: `555 01${String(10 + (at % 90))} ${String(100 + ((at * 37) % 900))}`,
        since: `${2016 + Math.floor(hash(at, 25) * 9)}-${String(1 + (at % 12)).padStart(2, "0")}-${String(1 + ((at * 7) % 28)).padStart(2, "0")}`,
        note: at % 11 === 0 ? "Rings the bell twice: the workshop is at the back." : "",
      };
    }),
  );
}
