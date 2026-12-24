"use client";

import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Label,
  SkeletonFit,
  Switch,
} from "glowyx-ui";
import { useState } from "react";

interface Review {
  name: string;
  initials: string;
  role: string;
  text: string;
}

// Words about as long as the real ones: they give the shapes their size, and nobody sees or hears them.
const sample: Review = {
  name: "Sample Name",
  initials: "SN",
  role: "Role in the team",
  text: "Two or three sentences stand here while the review is on its way. They are about as long as most reviews are.",
};

const review: Review = {
  name: "Ada Lovelace",
  initials: "AL",
  role: "Works on the engine",
  text: "The new export saves me an hour each week. I would like to choose the columns myself, and to keep that choice.",
};

function ReviewCard({ name, initials, role, text }: Review) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div>
            <CardTitle>{name}</CardTitle>
            <CardDescription>{role}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p>{text}</p>
      </CardContent>
      <CardFooter>
        <Button size="sm">Reply</Button>
        <Badge variant="secondary">Export</Badge>
      </CardFooter>
    </Card>
  );
}

export default function SkeletonLayoutsFit() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="w-full max-w-sm space-y-4">
      <Label>
        <Switch checked={loading} onCheckedChange={setLoading} />
        Loading
      </Label>
      <section aria-label="Latest review" aria-busy={loading}>
        <SkeletonFit loading={loading}>
          <ReviewCard {...(loading ? sample : review)} />
        </SkeletonFit>
      </section>
    </div>
  );
}
