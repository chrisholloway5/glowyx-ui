import { useEffect, useState } from "react";

/** The value once it has stood still for a moment, for what is slow to draw and needn't follow a drag. */
export function useSettled<T>(value: T, after = 150): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), after);
    return () => clearTimeout(timer);
  }, [value, after]);
  return settled;
}
