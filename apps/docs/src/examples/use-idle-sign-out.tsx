"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  useDeadline,
  useIdle,
} from "glowyx-ui";
import { useState } from "react";

// Short, to try it. In an app rather 14 and 15 minutes.
const WARN_AFTER = 10_000;
const SIGN_OUT_AFTER = 40_000;

export default function UseIdleSignOut() {
  const [signedIn, setSignedIn] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [deadline, setDeadline] = useState<number | null>(null);
  // The same name, so all tabs of the site count as one.
  const shared = { tabs: "my-account", enabled: signedIn };

  const warned = useIdle(WARN_AFTER, {
    ...shared,
    onIdle: (since) => setDeadline(since + SIGN_OUT_AFTER),
  });
  // A second one, and not the end of the countdown: this one is right after a night asleep, too.
  useIdle(SIGN_OUT_AFTER, {
    ...shared,
    onIdle: () => {
      setSignedIn(false);
      setTimedOut(true);
    },
  });
  const { remaining } = useDeadline(warned ? deadline : null);

  return (
    <div className="flex max-w-sm flex-col items-center gap-3 text-center">
      <p role="status" className="text-sm">
        {signedIn
          ? "You are signed in. Touch nothing for ten seconds."
          : timedOut
            ? "You were signed out, because nobody was here."
            : "You are signed out."}
      </p>
      <Button
        variant={signedIn ? "outline" : "default"}
        onClick={() => {
          setSignedIn(!signedIn);
          setTimedOut(false);
        }}
      >
        {signedIn ? "Sign out" : "Sign in"}
      </Button>
      {/* It closes at any sign of life, in whichever tab. */}
      <AlertDialog open={warned}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you still here?</AlertDialogTitle>
            <AlertDialogDescription>
              We sign you out soon, to keep your account safe. Move the mouse or press a key to
              stay.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <p role="timer" className="font-semibold text-3xl tabular-nums">
            {Math.ceil((remaining ?? 0) / 1000)} s
          </p>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button />}>Stay signed in</AlertDialogClose>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
