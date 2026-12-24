import { useEffect, useState } from "react";

/** Slides on every four seconds, whatever people asked for. */
export default function ReducedMotionCarousel() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((at) => (at + 1) % 3), 4000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div
      className="size-20 bg-primary transition-transform duration-1000"
      style={{ transform: `translateX(${at * 100}px)` }}
    />
  );
}
