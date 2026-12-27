"use client";

import { Button, ConnectionNotice, useWebSocket } from "glowyx-ui";
import { useState } from "react";

/** Stands in for the server that this page doesn't have. Your app leaves `create` out. */
let cut = () => {};
function create() {
  const socket = {
    readyState: 0,
    onopen: (_: Event) => {},
    onmessage: (_: MessageEvent) => {},
    onclose: (_: CloseEvent) => {},
    send: (text: string) => {
      const data = `Answer to "${text}"`;
      setTimeout(() => socket.onmessage(new MessageEvent("message", { data })), 300);
    },
    close: () => {},
  };
  setTimeout(() => {
    socket.readyState = 1;
    socket.onopen(new Event("open"));
  }, 800);
  cut = () => socket.onclose(new CloseEvent("close", { code: 1006 }));
  return socket as unknown as WebSocket;
}

/** The first try is no news. */
const notices = {
  idle: "online",
  connecting: "online",
  open: "online",
  waiting: "unreachable",
  reconnecting: "reconnecting",
  closed: "unreachable",
} as const;

export default function UseWebSocketBasic() {
  const [lines, setLines] = useState<string[]>([]);
  const add = (line: string) => setLines((all) => [...all, line].slice(-4));
  const { status, retryAt, send, reconnect } = useWebSocket("wss://example.com/chat", {
    onMessage: (data) => add(String(data)),
    // Something may have been missed: ask your server for it here.
    onOpen: (_, isReturn) => add(isReturn ? "Back again" : "Connected"),
    retry: { delay: 5000, jitter: 0 },
    queue: 10,
    create,
  });

  return (
    // Stands for a page: contain-layout keeps the notice in here instead of in the window.
    <div className="flex h-72 w-full flex-col items-center justify-end gap-4 overflow-hidden rounded-lg border border-border p-4 contain-layout">
      <ConnectionNotice status={notices[status]} retryAt={retryAt} onRetry={reconnect} />
      <ul aria-label="Messages" className="text-sm">
        {lines.map((line, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the lines have nothing of their own to go by, and are only text.
          <li key={at}>{line}</li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => send("How are you?")}>Send a question</Button>
        <Button variant="outline" onClick={() => cut()}>
          Cut the line
        </Button>
      </div>
    </div>
  );
}
