"use client";

import { Button, TagGroup } from "glowyx-ui";
import { useState } from "react";

const invited = [
  { value: "ines", label: "Ines Moreau" },
  { value: "tomasz", label: "Tomasz Zieliński" },
  { value: "priya", label: "Priya Nair" },
  { value: "owen", label: "Owen Clarke" },
];

export default function TagRemovable() {
  const [people, setPeople] = useState(invited);

  return (
    <div className="flex flex-col items-start gap-4">
      <TagGroup
        label="People invited"
        items={people}
        onRemove={(value) => setPeople(people.filter((person) => person.value !== value))}
        empty="Nobody is invited yet."
      />
      <Button variant="outline" size="sm" onClick={() => setPeople(invited)}>
        Start again
      </Button>
    </div>
  );
}
