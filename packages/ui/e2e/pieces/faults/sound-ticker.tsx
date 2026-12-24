import { useEffect, useState } from "react";

const lines = ["Ships on Monday", "Free returns", "Open until eight"];

/** One line shows, and the others wait their turn. It stands still for people who ask for that. */
export default function SoundTicker() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setAt((at) => (at + 1) % lines.length), 3000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="h-6 overflow-hidden">
      <ul
        className="transition-transform duration-500"
        style={{ transform: `translateY(${at * -1.5}rem)` }}
      >
        {lines.map((line) => (
          <li key={line} className="h-6">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
