"use client";

import { BarsLoader, Button, Card, CardContent } from "glowyx-ui";
import { useEffect, useState } from "react";

export default function BarsLoaderLate() {
  // The time your request takes.
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(0), wait);
    return () => clearTimeout(timer);
  }, [wait]);
  return (
    <Card className="w-full max-w-sm">
      <CardContent className="flex flex-col gap-4">
        <div className="flex h-16 items-center justify-center">
          {wait ? (
            <BarsLoader label="Loading the figures" delay={400} className="text-primary" />
          ) : (
            <p>
              <strong className="text-2xl tabular-nums">1,284</strong> orders this week
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setWait(300)}>
            Quick answer
          </Button>
          <Button variant="outline" onClick={() => setWait(3000)}>
            Slow answer
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
