import { useEffect, useState } from "react";

const words = "Typed again and again";

/** Only its words change, but letter by letter and without end. */
export default function ReducedMotionTyping() {
  const [length, setLength] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setLength((n) => (n + 1) % (words.length + 1)), 100);
    return () => clearInterval(timer);
  }, []);
  return <p>{words.slice(0, length)}</p>;
}
