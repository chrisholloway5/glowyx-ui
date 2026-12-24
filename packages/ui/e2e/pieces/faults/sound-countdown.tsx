import { useEffect, useState } from "react";

/** Another text every second is what it is for, and nothing moves. */
export default function SoundCountdown() {
  const [left, setLeft] = useState(605);
  useEffect(() => {
    const timer = setInterval(() => setLeft((left) => left - 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <p className="text-4xl">
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </p>
  );
}
