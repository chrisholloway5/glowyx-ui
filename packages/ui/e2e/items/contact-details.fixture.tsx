import {
  ContactDetail,
  ContactDetails,
  type PlaceFacts,
} from "../../src/components/ui/contact-details.js";

const day = [{ start: "09:00", end: "17:00" }];
const place: PlaceFacts = {
  name: "The Copper Ladle",
  kind: "restaurant",
  url: "https://the-copper-ladle.example/",
  phone: "+44 113 496 0123",
  email: "reception@the-copper-ladle.example",
  address: { lines: ["4 Mill Lane"], city: "Leeds", postcode: "LS1 4AB", country: "GB" },
  area: ["Leeds", "Bradford"],
  hours: { timeZone: "Europe/London", week: { 1: day, 2: day, 3: day, 4: day, 5: day } },
};

/** Two, three and four beside each other, in boxes whose width the test sets. */
export function Grids() {
  return (
    <div data-testid="box">
      <ContactDetails place={place} show={["phone", "email"]} layout="grid" id="two" />
      <ContactDetails place={place} show={["phone", "email", "area"]} layout="grid" id="three" />
      <ContactDetails
        place={place}
        show={["phone", "email", "address", "area"]}
        layout="grid"
        id="four"
      />
    </div>
  );
}

/** Everything about one place, in a box whose width the test sets. */
export function Rows() {
  return (
    <div data-testid="box">
      <ContactDetails place={place} locale="en-GB">
        <ContactDetail kind="chat" href="#chat">
          Write to us here
        </ContactDetail>
      </ContactDetails>
    </div>
  );
}

/** What has to fit into a box of any width, which the test sets. */
export function Narrow() {
  return (
    <div data-testid="box">
      <ContactDetails place={place} show={["phone", "email", "address", "area"]} />
    </div>
  );
}

/** With and without icons. */
export function Icons() {
  return (
    <div style={{ display: "grid", gap: 32, width: 320 }}>
      <ContactDetails place={place} show={["phone", "address"]} data-testid="with" />
      <ContactDetails
        place={place}
        show={["phone", "address"]}
        icons={false}
        data-testid="without"
      />
    </div>
  );
}
