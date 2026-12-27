"use client";

import { Button, useWebSocket } from "glowyx-ui";
import { useRef, useState } from "react";

/** Stands in for the server that this page doesn't have. Your app leaves `create` out. */
let cut = () => {};
function create() {
  const socket = {
    readyState: 0,
    onopen: (_: Event) => {},
    onclose: (_: CloseEvent) => {},
    close: () => {},
  };
  setTimeout(() => {
    socket.readyState = 1;
    socket.onopen(new Event("open"));
  }, 500);
  cut = () => socket.onclose(new CloseEvent("close", { code: 1006 }));
  return socket as unknown as WebSocket;
}

const words = {
  idle: "Not connected",
  connecting: "Connecting",
  open: "Connected",
  waiting: "Trying again in a moment",
  reconnecting: "Connecting again",
  closed: "Closed",
};

export default function UseWebSocketToken() {
  const count = useRef(0);
  const [addresses, setAddresses] = useState<string[]>([]);

  const { status } = useWebSocket(
    async () => {
      // In your app: ask your server for a ticket that is good for one connection.
      count.current += 1;
      const address = `wss://example.com/feed?ticket=${count.current}`;
      setAddresses((all) => [...all, address].slice(-3));
      return address;
    },
    { onMessage: () => {}, create },
  );

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      {/* No status region: it would speak at each try. ConnectionNotice says it once. */}
      <p className="font-medium">{words[status]}</p>
      <ol className="text-muted-foreground text-sm">
        {addresses.map((address) => (
          <li key={address}>{address}</li>
        ))}
      </ol>
      <Button variant="outline" onClick={() => cut()}>
        Cut the line
      </Button>
    </div>
  );
}
