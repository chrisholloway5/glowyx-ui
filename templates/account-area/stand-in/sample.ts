import type { SecurityEvent } from "@/components/settings-security/settings-security-data";
import { site } from "@/content/site";
import type { Database, Person } from "./database";
import { markOf } from "./secrets";
import { VERSION } from "./version";

/** Everybody in the sample has this one. It stands in the code for all to read, and so it is none. */
export const samplePassword = "four keys on one ring";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const at = new URL(site.url).hostname;

type Row = [id: string, name: string, role: string, job: string, lastActive: number | null];
const rows: readonly Row[] = [
  ["odile", "Odile Varnham", "owner", "Runs the yard", 0],
  ["bram", "Bram Kettlestone", "admin", "Potter", 40 * MINUTE],
  ["imke", "Imke Brandsholt", "bookkeeping", "Does the books", 3 * DAY],
  ["tobiah", "Tobiah Kestrelman", "guest", "Repairs clocks", 6 * HOUR],
  ["nour", "Nour Abensaleh", "holder", "Bookbinder", 2 * HOUR],
  ["friederike", "Friederike Schweinsteiger-Oberländerhausen", "holder", "Builds harps", DAY],
  ["kwesi", "Kwesi Ampadu-Larne", "holder", "Joiner", 5 * HOUR],
  ["maren", "Maren Tollefsby", "holder", "Weaver", 9 * DAY],
  ["li", "Li Fenwright", "holder", "Prints with lead", null],
];

const personOf = (mark: string, now: number, [id, name, , job]: Row): Person => ({
  id,
  profile: {
    picture: null,
    name,
    nickname: name.split(" ")[0] ?? name,
    handle: id,
    job,
    about: "",
    links: [],
  },
  email: `${id}@${at}`,
  waiting: null,
  others: [],
  phone: null,
  mark,
  passwordChangedAt: now - 200 * DAY,
  app: id === "odile" ? 1 : null,
  codes: id === "odile" ? { batch: 1, used: [0, 1] } : null,
  events: [],
});

const eventsOf = (now: number): SecurityEvent[] =>
  [
    {
      id: "e4",
      text: "Signed in on Tablet, Firefox",
      place: "Leeds",
      at: now - 9 * HOUR,
      isOdd: true,
    },
    { id: "e3", text: "Signed in on Phone, Safari", place: "Bristol", at: now - 2 * DAY },
    { id: "e2", text: "New recovery codes made", place: "Bristol", at: now - 60 * DAY },
    { id: "e1", text: "Password changed", place: "Bristol", at: now - 200 * DAY },
  ].map((event) => ({ ...event, at: new Date(event.at).toISOString() }));

/** The yard as it is at first. Its days count from today, so that it never looks old. */
export async function sampleDatabase(): Promise<Database> {
  const now = Date.now();
  const mark = await markOf(samplePassword);
  const people = rows.map((row) => personOf(mark, now, row));
  const [odile] = people;
  if (odile) {
    odile.events = eventsOf(now);
    odile.phone = "+441174960123";
    odile.profile.about = "Ask me about the gate, the kiln and the rota.";
    odile.others = [{ address: `yard@${at}`, isConfirmed: true }];
  }
  const visit = {
    person: "odile",
    endsAt: now + 30 * DAY,
    provenAt: now - DAY,
    remembers: true,
  };
  return {
    version: VERSION,
    made: now,
    count: 100,
    people,
    visits: [
      {
        ...visit,
        id: "s1",
        device: "This computer",
        app: "Browser",
        kind: "computer",
        place: "Bristol",
        address: "192.0.2.14",
        lastActiveAt: now,
      },
      {
        ...visit,
        id: "s2",
        device: "Phone",
        app: "Safari",
        kind: "phone",
        place: "Bristol",
        address: "192.0.2.77",
        lastActiveAt: now - 3 * HOUR,
      },
      {
        ...visit,
        id: "s3",
        device: "Tablet",
        app: "Firefox",
        kind: "tablet",
        place: "Leeds",
        address: "198.51.100.8",
        lastActiveAt: now - 9 * HOUR,
      },
    ],
    errands: [],
    places: [
      {
        id: "yard",
        name: "Quillet Yard",
        members: rows.map(([person, , role, , last]) => ({
          person,
          role,
          status: "active",
          lastActiveAt: last === null ? null : now - last,
        })),
        invited: [
          { id: "i1", email: `anselm@${at}`, role: "holder", by: "odile", until: now + 5 * DAY },
          { id: "i2", email: `rosalba@${at}`, role: "guest", by: "bram", until: now - 2 * DAY },
        ],
        keys: [
          { id: "gate", name: "Gate to the lane", holder: null, since: null, for: "tobiah" },
          {
            id: "kiln",
            name: "Kiln room",
            holder: "bram",
            since: new Date(now - 26 * HOUR).toISOString(),
          },
          {
            id: "press",
            name: "Press room",
            holder: "li",
            since: new Date(now - 4 * DAY).toISOString(),
          },
          { id: "loft", name: "Loft", holder: null, since: null },
          {
            id: "store",
            name: "Timber store",
            holder: "kwesi",
            since: new Date(now - 5 * HOUR).toISOString(),
          },
          {
            id: "bench",
            name: "Workshop 6",
            holder: "tobiah",
            since: new Date(now - 30 * DAY).toISOString(),
            for: "tobiah",
          },
          { id: "cellar", name: "Cellar", holder: null, since: null },
          { id: "van", name: "Van", holder: "nour", since: new Date(now - 2 * HOUR).toISOString() },
        ],
      },
    ],
    tries: {},
    post: [],
    pretending: {},
  };
}
