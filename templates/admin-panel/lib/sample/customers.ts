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

/** What a workshop is called after, where it isn't the town or the family. */
const places = [
  "the Boathouse",
  "the Old Dairy",
  "the Tannery",
  "Platform Two",
  "the Lock Gate",
  "the Grain Store",
  "the Ropewalk",
  "Gate Four",
  "the Coach House",
  "the Weighbridge",
  "the Smokehouse",
  "the Bandstand",
  "the Malt House",
  "the Kiln",
  "the Depot",
  "the Viaduct",
  "the Ferry Steps",
  "the Long Shed",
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
/** Families that nobody belongs to: with a real one, a first name soon makes somebody who is there. */
const lastNames = [
  "Varrowby",
  "Kestelmere",
  "Oduvare",
  "Lindqvarn",
  "Marchettune",
  "Hollenrake",
  "Szelwinek",
  "Fairbrisk",
  "Ndlevane",
  "Okkerdal",
  "Tamblynd",
  "Brisenholt",
  "Aldermoss",
  "Cawthrell",
  "Demirvank",
  "Eskerby",
  "Falkenrook",
  "Gwynnard",
  "Harrowgill",
  "Ivarsund",
  "Jelinvara",
  "Lorrimond",
  "Mbatera",
  "Pennerby",
  "Quennerby",
];

const pick = <T>(list: readonly T[], share: number) => list[Math.floor(share * list.length)] as T;
const plain = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, "-");

export function sampleCustomers(): Customer[] {
  return towns.flatMap((town, t) =>
    kinds.map(([word, kind], k): Customer => {
      const at = t * kinds.length + k;
      // Each family once for each kind of place, since 25 and 7 have nothing in common.
      const family = lastNames[(t * 7 + k * 3) % lastNames.length] ?? "";
      const contact = `${pick(firstNames, hash(at, 21))} ${family}`;
      const way = (t * 4 + k * 7) % 9;
      const name =
        way < 3 ? `${town} ${word}` : way < 7 ? `${family} ${word}` : `${word} at ${places[t]}`;
      const postcode = 1000 + t * 173 + k;
      return {
        id: `C${String(1001 + at)}`,
        name,
        kind,
        town,
        address: `${1 + Math.floor(hash(at, 23) * 88)} ${pick(streets, hash(at, 24))}, ${postcode} ${town}`,
        contact,
        email: `${plain(contact.split(" ")[0] ?? "")}@${plain(name)}.example`,
        // 555 is kept free for made-up numbers.
        phone: `555 01${String(10 + (at % 90))} ${String(100 + ((at * 37) % 900))}`,
        since: `${2016 + Math.floor(hash(at, 25) * 9)}-${String(1 + (at % 12)).padStart(2, "0")}-${String(1 + ((at * 7) % 28)).padStart(2, "0")}`,
        note: at % 11 === 0 ? "Rings the bell twice: the workshop is at the back." : "",
      };
    }),
  );
}
