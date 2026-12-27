import { useFrameMessages } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/** Everything that the page in the frame has said, and a question that is sent before it can listen. */
export function Page() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [heard, setHeard] = useState<string[]>([]);
  const [src, setSrc] = useState("https://pay.example.com/slow");
  const send = useFrameMessages<string, string>({
    frame,
    origin: "https://pay.example.com",
    onMessage: (message) => setHeard((all) => [...all, message]),
  });
  useEffect(() => void send("from an effect"), [send]);
  return (
    <>
      <iframe ref={frame} title="Payment" src={src} />
      <button type="button" onClick={() => send("from a press")}>
        Send
      </button>
      <button type="button" onClick={() => setSrc("https://evil.example.com/")}>
        Elsewhere
      </button>
      <output>{heard.join(", ")}</output>
    </>
  );
}

/** Far below, so that the browser loads it only when it comes near. */
export function Lazy() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [heard, setHeard] = useState("");
  const send = useFrameMessages<string, string>({
    frame,
    origin: "https://pay.example.com",
    onMessage: setHeard,
  });
  return (
    <>
      <button type="button" onClick={() => send("early")}>
        Send
      </button>
      <output>{heard}</output>
      <div style={{ height: 20000 }} />
      <iframe ref={frame} title="Payment" src="https://pay.example.com/" loading="lazy" />
    </>
  );
}
