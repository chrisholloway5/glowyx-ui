"use client";

import {
  addDays,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  RelativeTime,
  useToday,
} from "glowyx-ui";

export default function RelativeTimeDeadline() {
  const today = useToday();
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Autumn photo prize</CardTitle>
        <CardDescription>Three pictures, one theme: harvest.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-sm [&_dd]:text-end [&_dd]:font-medium [&_dt]:text-muted-foreground">
          <dt>Entries close</dt>
          <dd>
            <RelativeTime value={today && addDays(today, 1)} />
          </dd>
          <dt>Jury meets</dt>
          <dd>
            <RelativeTime value={today && addDays(today, 6)} />
          </dd>
          <dt>Winners are named</dt>
          <dd>
            <RelativeTime value={today && addDays(today, 16)} format="always" />
          </dd>
        </dl>
      </CardContent>
    </Card>
  );
}
