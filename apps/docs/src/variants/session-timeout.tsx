import { Button, SessionTimeout } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type sessionTimeout from "../content/items/session-timeout.ts";

const left = { warning: 120_000, "last-minute": 40_000, expired: 0 };
const names = { warning: "Two minutes left", "last-minute": "Last minute", expired: "Expired" };
const session = 60 * 60 * 1000;

/** The button that opens it: the warnings of a whole table can't be open at once. */
export default function SessionTimeoutVariant({
  timer,
  state,
}: CombinationOf<typeof sessionTimeout>) {
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const renew = () => Date.now() + session;
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setExpiresAt(Date.now() + left[state]);
        }}
      >
        {names[state]}, {timer}
      </Button>
      <SessionTimeout
        timer={timer}
        expiresAt={expiresAt}
        onExtend={renew}
        onSignIn={renew}
        onSignOut={() => {}}
        channel={null}
      />
    </>
  );
}
