"use client";

import { Field, FieldLabel, Repeater, RepeaterItem, Textarea } from "glowyx-ui";

const steps = [
  "Put 500 g of flour, 10 g of salt and 7 g of yeast in a bowl.",
  "Add 320 ml of warm water and knead the dough for ten minutes.",
  "Cover it and let it rise for an hour.",
];

export default function RepeaterSorted() {
  return (
    <Repeater
      order="handle"
      name="steps"
      itemLabel="Step"
      addLabel="Add a step"
      createItem={() => ""}
      defaultValue={steps}
      className="max-w-md"
    >
      {(step, { name }) => (
        <RepeaterItem>
          <Field name={name()}>
            <FieldLabel className="sr-only">What to do</FieldLabel>
            <Textarea rows={2} defaultValue={step} />
          </Field>
        </RepeaterItem>
      )}
    </Repeater>
  );
}
