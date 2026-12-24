"use client";

import { Button, useAnnounce, useConfirmPress } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const devices = [
  { name: "Kitchen tablet", seen: "Active now" },
  { name: "Old phone", seen: "Last used in March" },
  { name: "Library computer", seen: "Last used on Monday" },
];

function SignOut({
  device,
  announce,
  onSignOut,
}: {
  device: string;
  announce: (message: string) => void;
  onSignOut: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const { armed, press } = useConfirmPress(ref, { onConfirm: onSignOut });
  useEffect(() => {
    if (armed) announce(`Press again to sign out ${device}`);
  }, [armed, announce, device]);

  return (
    <Button
      ref={ref}
      size="sm"
      variant={armed ? "destructive" : "ghost"}
      className="min-w-28 shrink-0"
      aria-label={armed ? `Press again to sign out ${device}` : `Sign out ${device}`}
      onClick={press}
    >
      {armed ? "Press again" : "Sign out"}
    </Button>
  );
}

export default function UseConfirmPressList() {
  const [signedIn, setSignedIn] = useState(devices);
  const heading = useRef<HTMLHeadingElement>(null);
  const { announce, region } = useAnnounce();

  return (
    <section className="relative w-full max-w-md">
      <h3 ref={heading} tabIndex={-1} className="mb-2 font-medium text-sm focus:outline-hidden">
        Signed in on {signedIn.length === 1 ? "1 device" : `${signedIn.length} devices`}
      </h3>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card text-card-foreground">
        {signedIn.map(({ name, seen }) => (
          <li key={name} className="flex items-center justify-between gap-4 p-3 text-sm">
            <span className="min-w-0">
              <span className="block font-medium">{name}</span>
              <span className="block text-muted-foreground">{seen}</span>
            </span>
            <SignOut
              device={name}
              announce={announce}
              onSignOut={() => {
                setSignedIn(signedIn.filter((device) => device.name !== name));
                announce(`Signed out ${name}`);
                // The button goes with its row, so the focus needs another place.
                heading.current?.focus();
              }}
            />
          </li>
        ))}
        {signedIn.length === 0 && (
          <li className="p-3 text-muted-foreground text-sm">You are signed out everywhere.</li>
        )}
      </ul>
      {region}
    </section>
  );
}
