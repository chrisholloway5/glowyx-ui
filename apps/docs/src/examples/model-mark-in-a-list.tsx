"use client";

import {
  Field,
  ModelMark,
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";

const models = ["Nova 3", "Nova 3 Mini", "Atlas", "Harbour Large"];

const Named = ({ name }: { name: string }) => (
  <span className="flex min-w-0 items-center gap-2">
    <ModelMark name={name} tone="auto" size="sm" />
    <span className="truncate">{name}</span>
  </span>
);

export default function ModelMarkInAList() {
  return (
    <Field className="w-full max-w-xs">
      <Select name="model" defaultValue="Nova 3">
        <SelectFieldLabel>Model</SelectFieldLabel>
        <SelectTrigger>
          <SelectValue>{(name: string) => <Named name={name} />}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {models.map((name) => (
            <SelectItem key={name} value={name}>
              <Named name={name} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
