import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Input,
  SessionTimeout,
  type SessionTimeoutProps,
} from "glowyx-ui";
import { useState } from "react";

const MINUTE = 60_000;

/** A session of ten minutes, which the spec's clock runs through. */
function Session(props: SessionTimeoutProps) {
  const [end] = useState(() => Date.now() + 10 * MINUTE);
  return <SessionTimeout expiresAt={end} onExtend={() => Date.now() + 60 * MINUTE} {...props} />;
}

/** A field that is being typed in when the warning comes. */
export function Typing() {
  return (
    <>
      <Input aria-label="Notes" />
      <Session />
    </>
  );
}

/** The warning comes over a dialog with something typed in it. */
export function OverDialog() {
  return (
    <>
      <Dialog>
        <DialogTrigger>New order</DialogTrigger>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <Input aria-label="Name" />
        </DialogContent>
      </Dialog>
      <Session />
    </>
  );
}

/** It is over in the end, and can be signed in to again. */
export function Over() {
  return <Session onSignIn={() => Date.now() + 60 * MINUTE} />;
}
