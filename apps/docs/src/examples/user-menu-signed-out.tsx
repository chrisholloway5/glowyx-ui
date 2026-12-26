"use client";

import {
  Button,
  UserMenu,
  UserMenuContent,
  UserMenuHeader,
  UserMenuSignOut,
  UserMenuTrigger,
} from "glowyx-ui";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function UserMenuSignedOut() {
  const [user, setUser] = useState<"in" | "out">("in");
  const button = useRef<HTMLButtonElement>(null);

  const change = (next: "in" | "out") => {
    flushSync(() => setUser(next));
    // The button that had the focus is gone, so the one in its place takes it.
    button.current?.focus();
  };

  const signOut = async () => {
    await wait(1200);
    change("out");
  };

  return (
    <header className="flex w-full max-w-lg items-center justify-between gap-4 rounded-lg border border-border px-4 py-2">
      <span className="font-semibold">Field Notes</span>
      {user === "in" ? (
        <UserMenu name="Ada Berg" email="ada.berg@example.com">
          <UserMenuTrigger ref={button} />
          <UserMenuContent>
            <UserMenuHeader />
            <UserMenuSignOut onSignOut={signOut} />
          </UserMenuContent>
        </UserMenu>
      ) : (
        <Button ref={button} onClick={() => change("in")}>
          Sign in
        </Button>
      )}
    </header>
  );
}
