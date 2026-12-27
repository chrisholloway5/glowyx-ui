import {
  type Person,
  PersonCard,
  PersonLinks,
  PersonMedia,
} from "../../src/components/ui/person-parts.js";
import { SamplePortrait } from "../../src/components/ui/sample-portraits.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../src/components/ui/tabs.js";

/** A photo of one colour, so that every part of a scene is known. */
const plain = (color: string, width = 400, height = 500) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="${color}" d="M0 0h${width}v${height}H0z"/></svg>`,
  )}`;

const ines: Person = {
  id: "ines",
  name: "Ines Farrow",
  role: "Head of boats",
  href: "#ines",
  links: [
    { kind: "email", href: "#mail-ines" },
    { kind: "phone", href: "#call-ines" },
  ],
  picture: plain("white", 900, 300),
};
const amara: Person = {
  id: "amara",
  name: "Amara Osei",
  role: "Bookings, the front desk, and everything that nobody else has thought of by ten o'clock",
  href: "#amara",
  links: [{ kind: "email", href: "#mail-amara" }],
};

/** A flat photo, none at all, and a drawing, side by side. */
export function Grid() {
  return (
    <ul
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: 24,
        width: 720,
        padding: 0,
        listStyle: "none",
      }}
    >
      <PersonCard person={ines} render={<li />} data-testid="photo" />
      <PersonCard person={amara} render={<li />} data-testid="none" />
      <PersonCard
        person={{ ...ines, id: "drawn", href: "#drawn", picture: <SamplePortrait seed={5} /> }}
        render={<li />}
        data-testid="drawn"
      />
    </ul>
  );
}

/** White photos under white words: one as it should be, one with far too many words for its box. */
export function Over() {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 24 }}>
      <div style={{ width: 240 }}>
        <PersonCard person={ines} layout="over" data-testid="usual" />
      </div>
      <div style={{ width: 160 }}>
        <PersonCard
          person={{
            ...amara,
            picture: plain("white"),
            text: "She knows which week is free. ".repeat(6),
          }}
          show={["role", "text", "links"]}
          layout="over"
          ratio="1/1"
          data-testid="long"
        />
      </div>
    </div>
  );
}

/** Sizes that a page may give it: a narrow column, a row that shrinks, and a wide one. */
export function Beside() {
  const long = { ...ines, name: "Wolfeschlegelsteinhausenbergerdorff-Farrow" };
  return (
    <div style={{ display: "grid", gap: 32 }}>
      <div style={{ width: 224 }}>
        <PersonCard person={long} layout="start" size="lg" data-testid="narrow" />
      </div>
      <div style={{ display: "flex", gap: 16 }}>
        <PersonCard person={ines} layout="start" size="sm" shape="circle" data-testid="row" />
        <PersonCard person={ines} layout="start" size="sm" data-testid="row-second" />
      </div>
      <PersonCard person={ines} layout="start" size="lg" data-testid="wide" />
    </div>
  );
}

/** Two photos of which the upper left is red: the middle of one is cut out, the other says where to look. */
const cornered = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="300"><path fill="blue" d="M0 0h900v300H0z"/><path fill="red" d="M0 0h200v300H0z"/></svg>',
)}`;
export function Focal() {
  return (
    <div style={{ display: "flex", gap: 24 }}>
      {[undefined, { x: 0, y: 0.5 }].map((focalPoint) => (
        <PersonMedia
          key={String(focalPoint)}
          person={{ ...ines, picture: cornered, focalPoint }}
          ratio="1/1"
          priority
          style={{ width: 160 }}
          data-testid={focalPoint ? "told" : "middle"}
        />
      ))}
    </div>
  );
}

export function InTab() {
  return (
    <Tabs defaultValue="work">
      <TabsList>
        <TabsTrigger value="work">Work</TabsTrigger>
        <TabsTrigger value="team">Team</TabsTrigger>
      </TabsList>
      <TabsContent value="work">Work</TabsContent>
      <TabsContent value="team" keepMounted>
        <div style={{ width: 240 }}>
          <PersonCard person={{ id: "sam", name: "Sam Okafor" }} data-testid="hidden" />
        </div>
      </TabsContent>
    </Tabs>
  );
}

export function Written() {
  return (
    <div style={{ width: 180 }}>
      <PersonLinks
        show="text"
        person={{
          ...ines,
          links: [
            { kind: "email", href: "ines.farrow.head.of.boats@workshop.kelpworth.example" },
            { kind: "phone", href: "+44 20 7946 0018", label: "workshop" },
          ],
        }}
      />
    </div>
  );
}
