"use client";

import { Button, Input, Label, useDraft } from "glowyx-ui";
import { useState } from "react";

export default function UseDraftPrivate() {
  const [values, setValues] = useState({ name: "", password: "" });
  const { found, restore, discard, savedAt } = useDraft({
    key: "example-account",
    values,
    omit: ["password"],
    store: "session",
  });

  return (
    <form className="grid w-full max-w-sm gap-4" onSubmit={(event) => event.preventDefault()}>
      {found && (
        <div role="status" className="flex flex-wrap items-center gap-2 text-sm">
          <span>Go on as {found.values.name || "before"}?</span>
          <Button size="sm" variant="outline" onClick={() => setValues(restore())}>
            Fill in the name
          </Button>
          <Button size="sm" variant="ghost" onClick={discard}>
            No, thanks
          </Button>
        </div>
      )}
      <div className="grid gap-2">
        <Label htmlFor="account-name">User name</Label>
        <Input
          id="account-name"
          autoComplete="username"
          value={values.name}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="account-password">Password</Label>
        <Input
          id="account-password"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={(event) => setValues({ ...values, password: event.target.value })}
        />
      </div>
      <p className="text-muted-foreground text-sm">
        {savedAt === null
          ? "The name is kept until this tab is closed. The password isn't."
          : "The name is kept. The password isn't."}
      </p>
    </form>
  );
}
