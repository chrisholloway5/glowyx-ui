import { Button, HoverFill } from "glowyx-ui";
import { useEffect, useState } from "react";

const parent = { position: "relative", isolation: "isolate" } as const;

export function Outline() {
  return (
    <main style={{ padding: 40 }}>
      <Button variant="outline" style={{ ...parent, width: 260 }}>
        <HoverFill duration={0.4} />
        Plan a visit
      </Button>
    </main>
  );
}

export function Current() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const look = () => setOn(location.hash === "#rooms");
    addEventListener("hashchange", look);
    return () => removeEventListener("hashchange", look);
  }, []);
  return (
    <main style={{ padding: 40 }}>
      <a
        href="#rooms"
        aria-current={on ? "page" : undefined}
        style={{ ...parent, display: "inline-block", padding: 12 }}
      >
        <HoverFill />
        Rooms
      </a>
    </main>
  );
}
