"use client";

import {
  Badge,
  OverflowList,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "glowyx-ui";

const topics = [
  "Ceramics",
  "Glazing",
  "Wood firing",
  "Clay from the river",
  "Kilns",
  "Tools",
  "Ash",
  "Porcelain",
];

export default function OverflowListBasic() {
  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-card p-4 text-card-foreground">
      <h3 className="font-medium">The winter kiln</h3>
      <p className="mt-1 text-muted-foreground text-sm">Three days of fire, one week of waiting.</p>
      <OverflowList
        items={topics}
        render={<ul />}
        aria-label="Topics"
        gap={1.5}
        className="mt-3"
        more={(hidden) => (
          <Popover>
            <PopoverTrigger
              render={<Badge variant="outline" render={<button type="button" />} />}
              aria-label={`${hidden.length} more topics`}
              className="min-h-6 cursor-pointer hover:bg-muted"
            >
              <span dir="ltr">+{hidden.length}</span>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-60">
              <PopoverTitle>More topics</PopoverTitle>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {hidden.map((topic) => (
                  <li key={topic}>
                    <Badge variant="secondary">{topic}</Badge>
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        )}
      >
        {(topic) => <Badge variant="secondary">{topic}</Badge>}
      </OverflowList>
    </div>
  );
}
