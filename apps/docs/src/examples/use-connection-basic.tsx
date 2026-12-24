"use client";

import {
  Button,
  InlineMessage,
  SegmentedControl,
  SegmentedControlItem,
  useConnection,
  useDeadline,
} from "glowyx-ui";
import { useCallback, useRef } from "react";

const networks = { works: "Works", flaky: "Flaky", hotel: "Hotel sign-in" };
type Network = keyof typeof networks;

/** How often a request gets through. In a hotel the browser still says that it is online. */
const chances: Record<Network, number> = { works: 1, flaky: 0.4, hotel: 0 };

export default function UseConnectionBasic() {
  const network = useRef<Network>("works");
  // In your app: ping: "/api/health"
  const ping = useCallback(async () => {
    await new Promise((done) => setTimeout(done, 600));
    return Math.random() < chances[network.current];
  }, []);
  const { status, retryAt, check, report } = useConnection({ ping });
  const { remaining } = useDeadline(retryAt);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-5">
      <SegmentedControl
        aria-label="Network"
        defaultValue="works"
        onValueChange={(value) => {
          network.current = value as Network;
          // As if a request of the page had failed.
          if (value === "works") check();
          else report(false);
        }}
      >
        {Object.entries(networks).map(([value, name]) => (
          <SegmentedControlItem key={value} value={value}>
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <div className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-2">
        <InlineMessage
          live="polite"
          size="md"
          tone={status === "online" ? "success" : status === "checking" ? "loading" : "warning"}
        >
          {status === "online"
            ? "Connected"
            : status === "checking"
              ? "Checking the connection"
              : "Can't reach the server"}
        </InlineMessage>
        {status === "offline" && (
          <>
            <span className="text-muted-foreground text-sm tabular-nums">
              {remaining ? `Next try in ${remaining / 1000} s` : "Trying again"}
            </span>
            <Button variant="outline" size="sm" onClick={check}>
              Try now
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
