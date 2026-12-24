import { useEffect, useState } from "react";

/** Asks for something first, and until it is there a bar covers the line that shows the field's focus. */
export default function SoundLoading() {
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setBusy(false), 1500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="relative w-60 border-b-2 border-input has-[input:focus-visible]:border-ring forced-colors:has-[input:focus-visible]:border-[Highlight]">
      <input
        aria-label="Plants"
        className="h-10 w-full outline-hidden forced-colors:outline-none"
      />
      {busy && (
        <span aria-hidden="true" className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-primary" />
      )}
    </div>
  );
}
