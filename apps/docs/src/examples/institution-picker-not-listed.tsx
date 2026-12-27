"use client";

import { Field, FieldLabel, InstitutionPicker } from "glowyx-ui";

const schools = [
  { id: "north", name: "Northfield College", town: "Leeds" },
  { id: "tu", name: "Technical University of Riverton", short: "TU", town: "Riverton" },
  { id: "harbour", name: "Harbour Clinic", town: "Hamburg" },
  { id: "lake", name: "Lakeside School of Art", town: "Zürich" },
];

export default function InstitutionPickerNotListed() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Your institution</FieldLabel>
      <InstitutionPicker
        institutions={schools}
        notListed={
          <a href="#ask" className="underline">
            Ask us to add yours
          </a>
        }
      />
    </Field>
  );
}
