"use client";

import {
  Button,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
  Input,
} from "glowyx-ui";
import { CalendarIcon, KeyRoundIcon, TagIcon } from "lucide-react";
import { type FormEvent, useState } from "react";

const key = "pk_test_7f3a91c04be2d6a85510";

export default function DescriptionListWithActions() {
  const [name, setName] = useState("Garden website");
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setName(String(new FormData(event.currentTarget).get("name")));
    setEditing(false);
    setSaved(true);
  }

  return (
    <DescriptionList layout="side" lines className="max-w-lg" aria-label="Project">
      <DescriptionItem>
        <DescriptionTerm icon={<TagIcon />}>Name</DescriptionTerm>
        <DescriptionValue>
          {editing ? (
            <form className="flex gap-2" onSubmit={save}>
              <Input name="name" aria-label="Name" size="sm" defaultValue={name} autoFocus />
              <Button type="submit" size="sm">
                Save
              </Button>
            </form>
          ) : (
            <span className="flex flex-wrap items-baseline justify-between gap-x-4">
              {name}
              <Button
                variant="link"
                size="sm"
                className="h-6 px-0"
                aria-label="Change name"
                // Back from the field, the focus would otherwise be nowhere.
                autoFocus={saved}
                onClick={() => setEditing(true)}
              >
                Change
              </Button>
            </span>
          )}
        </DescriptionValue>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm icon={<KeyRoundIcon />}>Public key</DescriptionTerm>
        <DescriptionValue copy={key} truncate className="font-mono text-[0.8125rem]">
          {key}
        </DescriptionValue>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm icon={<CalendarIcon />}>Created</DescriptionTerm>
        <DescriptionValue>2 November 2026</DescriptionValue>
      </DescriptionItem>
    </DescriptionList>
  );
}
