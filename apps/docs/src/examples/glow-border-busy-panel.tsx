"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  GlowBorder,
} from "glowyx-ui";
import { useState } from "react";

export default function GlowBorderBusyPanel() {
  const [busy, setBusy] = useState(true);

  return (
    <Card className="relative w-full max-w-sm">
      <CardHeader>
        <CardTitle>Yearly report</CardTitle>
        <CardDescription>Twelve months of sales, by region and by product.</CardDescription>
      </CardHeader>
      <CardContent role="status" className="text-sm">
        {busy ? "Reading the figures…" : "Not started"}
      </CardContent>
      <CardFooter>
        <Button variant="outline" onClick={() => setBusy(!busy)}>
          {busy ? "Stop" : "Make the report"}
        </Button>
      </CardFooter>
      <GlowBorder motion="turn" active={busy} halo={0.5} />
    </Card>
  );
}
