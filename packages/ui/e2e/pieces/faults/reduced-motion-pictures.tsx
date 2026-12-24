import { useEffect, useState } from "react";

/** Shows another picture every three seconds. Nothing slides, so there is no transition to find. */
export default function ReducedMotionPictures() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((at) => at + 1), 3000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div
      role="img"
      aria-label="Holiday"
      className={at % 2 ? "size-20 bg-muted" : "size-20 bg-primary"}
    />
  );
}
