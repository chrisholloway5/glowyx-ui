"use client";

import { AnimatedRefreshIcon, Button } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function AnimatedTransfersRefresh() {
  const [loading, setLoading] = useState(false);
  const [seats, setSeats] = useState(42);

  // Stands in for your request.
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setSeats((left) => Math.max(0, left - 3));
      setLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button variant="outline" onClick={() => setLoading(true)}>
        {/* It turns while the figures load, and stops at the end of a turn. */}
        <AnimatedRefreshIcon
          trigger="none"
          playKey={loading}
          repeat={loading ? "infinite" : 1}
          rest={0}
        />
        Refresh
      </Button>
      <p role="status" className="text-sm">
        {loading ? "Looking again" : `${seats} seats left for Friday`}
      </p>
    </div>
  );
}
