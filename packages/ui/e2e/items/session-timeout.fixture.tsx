import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Input,
  SessionTimeout,
} from "glowyx-ui";
import { useState } from "react";

const HOUR = 60 * 60_000;

/** A field that is being typed in when the warning comes. */
export function Typing() {
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  return (
    <>
      <Button onClick={() => setExpiresAt(Date.now() + 1000)}>Start</Button>
      <Input
        aria-label="Notes"
        onFocus={() => setTimeout(() => setExpiresAt(Date.now() + 60_000), 600)}
      />
      <SessionTimeout expiresAt={expiresAt} onExtend={() => Date.now() + HOUR} channel="typing" />
    </>
  );
}

/** The warning comes over a dialog with something typed in it. */
export function OverDialog() {
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  return (
    <>
      <Dialog onOpenChange={() => setTimeout(() => setExpiresAt(Date.now() + 60_000), 800)}>
        <DialogTrigger>New order</DialogTrigger>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <Input aria-label="Name" />
        </DialogContent>
      </Dialog>
      <SessionTimeout expiresAt={expiresAt} onExtend={() => Date.now() + HOUR} channel="over" />
    </>
  );
}

/** The same session in every tab. */
export function Tabs() {
  const [end] = useState(() => Date.now() + 90_000);
  return <SessionTimeout expiresAt={end} onExtend={() => Date.now() + HOUR} channel="tabs" />;
}

/** It is over in two seconds, and can be signed in to again. */
export function Over() {
  const [end] = useState(() => Date.now() + 2000);
  return (
    <SessionTimeout
      expiresAt={end}
      onExtend={() => Date.now() + HOUR}
      onSignIn={() => Date.now() + HOUR}
      channel="over-soon"
    />
  );
}
