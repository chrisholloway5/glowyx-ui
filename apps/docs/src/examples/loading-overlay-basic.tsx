"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  LoadingOverlay,
} from "glowyx-ui";
import { useEffect, useState } from "react";

export default function LoadingOverlayBasic() {
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!saving) return;
    // Your request goes here.
    const timer = setTimeout(() => setSaving(false), 2000);
    return () => clearTimeout(timer);
  }, [saving]);
  return (
    <LoadingOverlay loading={saving} label="Saving" doneLabel="Saved" className="w-full max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Weekly summary</CardTitle>
          <CardDescription>Goes to ada@example.com every Monday.</CardDescription>
        </CardHeader>
        <CardContent>It lists what was finished, and what is late.</CardContent>
        <CardFooter>
          <Button onClick={() => setSaving(true)}>Send it on Fridays</Button>
        </CardFooter>
      </Card>
    </LoadingOverlay>
  );
}
