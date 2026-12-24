import { useEffect } from "react";

/** Has nothing to say at first. */
export default function ConsoleLate() {
  useEffect(() => {
    const timer = setTimeout(() => console.error("a late complaint"), 3000);
    return () => clearTimeout(timer);
  }, []);
  return <p>Quiet so far</p>;
}
