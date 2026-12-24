import { useEffect, useState } from "react";

/** Moved by script, so there is no animation to find. */
export default function ReducedMotionScript() {
  const [x, setX] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setX((x) => (x + 7) % 100), 50);
    return () => clearInterval(timer);
  }, []);
  return <div className="size-8 bg-primary" style={{ marginInlineStart: x }} />;
}
