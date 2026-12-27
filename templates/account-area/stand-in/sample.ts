import { notifications as firstNotifications } from "@/components/settings-notifications/settings-notifications-data";
import type { SecurityEvent } from "@/components/settings-security/settings-security-data";
import { site } from "@/content/site";
import type { Database, KeptBill, Person } from "./database";
import { dayOf, monthsBefore, periodAfter } from "./plan-sum";
import { markOf } from "./secrets";
import { VERSION } from "./version";
import { samplePassword } from "./words";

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

const sampleBills = (now: number): KeptBill[] => {
  const today = dayOf(now - 12 * DAY);
  return Array.from({ length: 9 }, (_, at) => ({
    number: `SNK-${String(31 - at).padStart(4, "0")}`,
    date: monthsBefore(today, at),
    lines: [{ text: `Terrace for ${at > 5 ? 8 : 10} people`, amount: at > 5 ? 2400 : 3000 }],
    status: at === 4 ? "refunded" : "paid",
  }));
};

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
  apps: id === "odile" ? 1 : 0,
  codes: id === "odile" ? { batch: 1, used: [0, 1] } : null,
  events: [],
  appearance: null,
  notifications: structuredClone(firstNotifications),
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
  // Paid twelve days ago, so that a change today has days to count.
  const from = dayOf(now - 12 * DAY);
  const anchor = Number(from.slice(8));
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
        asking: [
          {
            id: "a1",
            name: "Rosalba Quennerstedt",
            email: `rosalba@${at}`,
            at: now - 5 * HOUR,
            note: "The invitation had run out.",
          },
        ],
        plan: {
          plan: "terrace",
          period: "month",
          seats: 10,
          status: "active",
          from,
          to: periodAfter(from, "month", anchor),
          anchor,
          credit: 0,
          missing: null,
          coming: null,
        },
        payment: {
          kind: "card",
          brand: "visa",
          last4: "4242",
          expires: `${new Date(now).getUTCFullYear() + 2}-08`,
        },
        billTo: {
          company: "Quillet Yard Ltd",
          address: "9 Quillet Lane\nBristol BS2 0XX\nUnited Kingdom",
          taxNumber: "",
          email: `bills@${at}`,
        },
        bills: sampleBills(now),
        payments: [],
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
