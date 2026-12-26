"use client";

import { Badge, Card, CardContent, Masonry, Slider } from "glowyx-ui";
import { useState } from "react";

const tasks = [
  { title: "Oil the gate", tags: ["Garden"] },
  { title: "Order firewood before the price goes up in October", tags: ["House", "Autumn"] },
  { title: "Ask Ravi about the ladder", tags: ["Neighbours"] },
  {
    title: "Paint the shutters on the north side. Two coats, and take them down first",
    tags: ["House", "Paint", "Two days"],
  },
  { title: "Move the hives", tags: ["Garden", "Bees"] },
  { title: "Find out what the noise in the attic is", tags: ["House"] },
  { title: "Sharpen the shears", tags: ["Garden", "Tools"] },
];

export default function MasonryByWidth() {
  const [room, setRoom] = useState(100);
  return (
    <div className="flex w-full flex-col gap-6">
      <Slider
        aria-label="Room for the cards"
        className="max-w-xs"
        min={40}
        max={100}
        value={room}
        onValueChange={(value) => setRoom(value as number)}
      />
      <div style={{ width: `${room}%` }}>
        <Masonry items={tasks} getKey={({ title }) => title} minItemWidth="11rem" gap={3}>
          {({ title, tags }) => (
            <Card>
              <CardContent className="flex flex-col gap-3">
                <p>{title}</p>
                <div className="flex flex-wrap gap-1">
                  {tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </Masonry>
      </div>
    </div>
  );
}
