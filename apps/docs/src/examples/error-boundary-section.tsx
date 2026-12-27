"use client";

import { Button, Card, CardContent, CardHeader, CardTitle, ErrorBoundary } from "glowyx-ui";
import { useState } from "react";

/** Stands in for a chart of yours that can't draw what it was given. */
function Visitors({ rows }: { rows: { day: string; count: number }[] | null }) {
  // With null this throws, as code does.
  const total = (rows as { count: number }[]).reduce((sum, { count }) => sum + count, 0);
  return (
    <p className="font-semibold text-3xl tabular-nums" suppressHydrationWarning>
      {total.toLocaleString("en-GB")}
    </p>
  );
}

const good = [
  { day: "Monday", count: 812 },
  { day: "Tuesday", count: 954 },
];

export default function ErrorBoundarySection() {
  const [rows, setRows] = useState<typeof good | null>(good);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Visitors</CardTitle>
          </CardHeader>
          <CardContent>
            <ErrorBoundary onReset={() => setRows(good)}>
              <Visitors rows={rows} />
            </ErrorBoundary>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-semibold text-3xl tabular-nums">46</p>
          </CardContent>
        </Card>
      </div>
      <Button className="self-center" variant="outline" onClick={() => setRows(null)}>
        Break the first card
      </Button>
    </div>
  );
}
