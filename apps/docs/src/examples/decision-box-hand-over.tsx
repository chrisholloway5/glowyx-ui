"use client";

import {
  DecisionBox,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";

const people = [
  { value: "cleo", label: "Cleo Nand" },
  { value: "dov", label: "Dov Harel" },
];

export default function DecisionBoxHandOver() {
  return (
    <DecisionBox
      className="max-w-md"
      subject="the order for new chairs"
      decisions={["yes", "no"]}
      onHandOver={() => Promise.resolve()}
      people={(choose) => (
        <Select items={people} onValueChange={choose}>
          <SelectTrigger aria-label="Colleague">
            <SelectValue placeholder="Pick a colleague" />
          </SelectTrigger>
          <SelectContent>
            {people.map((person) => (
              <SelectItem key={person.value} value={person.value}>
                {person.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}
