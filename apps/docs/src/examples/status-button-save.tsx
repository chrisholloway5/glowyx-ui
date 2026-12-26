"use client";

import { StatusButton } from "glowyx-ui";

/** Stands for your request. */
const save = () => new Promise((resolve) => setTimeout(resolve, 1200));

export default function StatusButtonSave() {
  return (
    <StatusButton action={save} pendingLabel="Saving" successLabel="Saved" errorLabel="Try again">
      Save changes
    </StatusButton>
  );
}
