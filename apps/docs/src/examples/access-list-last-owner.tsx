"use client";

import { AccessList } from "glowyx-ui";

const rights = [
  { id: "view", label: "Can view" },
  { id: "edit", label: "Can edit" },
  { id: "own", label: "Owner", hint: "Also who gets in" },
];

export default function AccessListLastOwner() {
  return (
    <AccessList
      entries={[
        { id: "ana", kind: "person", name: "Ana Silva", right: "own" },
        { id: "lea", kind: "person", name: "Lea Novak", right: "own", pending: true },
      ]}
      rights={rights}
      owner="own"
      self="ana"
      onRightChange={() => Promise.reject(new Error("This is only an example"))}
      onRemove={() => {}}
    />
  );
}
