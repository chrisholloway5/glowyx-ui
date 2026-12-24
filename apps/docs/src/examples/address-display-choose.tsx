"use client";

import { AddressCard, Button, RadioGroup } from "glowyx-ui";
import { useState } from "react";

export default function AddressDisplayChoose() {
  const [said, setSaid] = useState("");

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <RadioGroup aria-label="Deliver to" defaultValue="home">
        <AddressCard
          value="home"
          title="Home"
          badge="Default"
          from="DE"
          address={{
            name: "Hedwig Lindner",
            line1: "Kastanienallee 12",
            postalCode: "10435",
            city: "Berlin",
            country: "DE",
          }}
          onEdit={() => setSaid("Your form opens here.")}
        />
        <AddressCard
          value="studio"
          title="Studio"
          from="DE"
          address={{
            name: "Hedwig Lindner",
            company: "Lindner Keramik",
            line1: "Hafenstraße",
            postalCode: "04179",
            city: "Leipzig",
            country: "DE",
          }}
          warning="Is the house number missing?"
          onEdit={() => setSaid("Your form opens here.")}
          onRemove={() => setSaid("Ask first, and then remove it.")}
        />
      </RadioGroup>
      <Button variant="outline" className="self-start" onClick={() => setSaid("A new one.")}>
        Add an address
      </Button>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {said}
      </p>
    </div>
  );
}
