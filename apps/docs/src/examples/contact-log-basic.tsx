"use client";

import { ContactLog } from "glowyx-ui";

const kinds = [
  { id: "call", label: "Call" },
  { id: "visit", label: "Visit" },
  { id: "mail", label: "Mail" },
];
const people = [
  { id: "ana", name: "Ana Ruiz", role: "Owner" },
  { id: "ben", name: "Ben Ode", role: "Buyer" },
];

export default function ContactLogBasic() {
  return (
    <ContactLog
      className="w-full max-w-md"
      kinds={kinds}
      people={people}
      locale="en-US"
      onSave={async () => {
        await new Promise((done) => setTimeout(done, 600));
      }}
    />
  );
}
