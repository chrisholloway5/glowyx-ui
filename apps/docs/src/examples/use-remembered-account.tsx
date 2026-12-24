"use client";

import { Label, type RememberedStore, Spinner, Switch, useRemembered } from "glowyx-ui";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Stands in for your server. In an app, get and set call fetch.
const saved = new Map<string, string>();
const account: RememberedStore = {
  get: async (key) => {
    await wait(1000);
    return saved.get(key);
  },
  set: async (key, text) => {
    await wait(300);
    if (text === null) saved.delete(key);
    else saved.set(key, text);
  },
};

export default function UseRememberedAccount() {
  const { value, setValue, known } = useRemembered("example-weekly-summary", {
    defaultValue: false,
    store: account,
  });
  return (
    <div className="flex min-h-10 items-center gap-3">
      <Label>
        <Switch checked={value} onCheckedChange={setValue} disabled={!known} /> Send me a weekly
        summary
      </Label>
      {known ? null : <Spinner label="Reading your settings" />}
    </div>
  );
}
