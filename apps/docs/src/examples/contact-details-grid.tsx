import { ContactDetail, ContactDetails, type PlaceFacts } from "glowyx-ui";

const place: PlaceFacts = {
  name: "Kelpworth Boats",
  kind: "shop",
  url: "https://kelpworth.example/",
  phone: "+44 117 496 0114",
  email: "yard@kelpworth.example",
  address: { lines: ["4 Quayside Row"], city: "Bristol", postcode: "BS1 4ST", country: "GB" },
};

export default function ContactDetailsGrid() {
  return (
    <ContactDetails
      place={place}
      layout="grid"
      from="GB"
      notes={{ phone: "Monday to Friday, 9 to 5", email: "We answer within a day" }}
    >
      <ContactDetail kind="chat" href="#chat" note="Usually within ten minutes">
        Chat with the workshop
      </ContactDetail>
    </ContactDetails>
  );
}
