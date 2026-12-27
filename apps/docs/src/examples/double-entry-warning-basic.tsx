"use client";

import { DoubleEntryWarning, Input } from "glowyx-ui";
import { useState } from "react";

const known = [
  { id: "1", title: "Ana Silva", phone: "555 0134" },
  { id: "2", title: "Ben Okoro", phone: "555 0188" },
];

export default function DoubleEntryWarningBasic() {
  const [phone, setPhone] = useState("");
  return (
    <form className="flex w-full max-w-sm flex-col gap-3">
      <Input
        aria-label="Phone number"
        placeholder="555 0134"
        value={phone}
        onValueChange={setPhone}
      />
      <DoubleEntryWarning
        watch={phone.trim()}
        find={async () =>
          known
            .filter((person) => phone.length > 4 && person.phone.startsWith(phone))
            .map(({ id, title }) => ({ id, title, alike: ["same phone number"] }))
        }
      />
    </form>
  );
}
