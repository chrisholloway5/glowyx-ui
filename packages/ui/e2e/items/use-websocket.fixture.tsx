import { useWebSocket } from "glowyx-ui";
import { useState } from "react";

/** Connects to the address after `#`, and shows all that it hears. */
export function Page() {
  const [address, setAddress] = useState<string | null>(null);
  const [heard, setHeard] = useState<string[]>([]);
  const add = (line: string) => setHeard((all) => [...all, line]);
  const { status, send, reconnect } = useWebSocket(address, {
    protocols: ["glowyx.v1"],
    onMessage: (data) => add(String(data)),
    onOpen: (_, isReturn) => {
      send("I am Ada");
      add(isReturn ? "open again" : "open");
    },
    onClose: ({ code }) => add(`closed with ${code}`),
    retry: { delay: 300, jitter: 0 },
    queue: 2,
  });
  return (
    <>
      <button type="button" onClick={() => setAddress(location.hash.slice(1))}>
        Connect
      </button>
      <button type="button" onClick={() => send("a question")}>
        Ask
      </button>
      <button type="button" onClick={reconnect}>
        Again
      </button>
      <output>{status}</output>
      <ul>
        {heard.map((line, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the lines are only added to.
          <li key={at}>{line}</li>
        ))}
      </ul>
    </>
  );
}
