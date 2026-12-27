"use client";

import { LogToolbar, LogViewer, useLogBuffer } from "glowyx-ui";
import { useEffect, useRef } from "react";

const messages = [
  "INFO [web] GET /orders 200 in 31 ms",
  "DEBUG [web] cache hit for /orders",
  "WARN [jobs] the queue is 80 % full",
  "INFO [web] GET /cart 200 in 12 ms",
  "ERROR [pay] the payment service didn't answer",
];

export default function LogViewerLive() {
  const { lines, push, dropped } = useLogBuffer({ limit: 500 });
  const count = useRef(0);

  useEffect(() => {
    const add = () => {
      const message = messages[count.current % messages.length];
      push(`${new Date().toISOString()} ${message}`);
      count.current += 1;
    };
    for (let n = 0; n < 30; n += 1) add();
    const timer = setInterval(add, 1500);
    return () => clearInterval(timer);
  }, [push]);

  return (
    <LogViewer
      className="w-full"
      label="Server log"
      lines={lines}
      dropped={dropped}
      live
      height={288}
      locale="en-US"
    >
      <LogToolbar />
    </LogViewer>
  );
}
