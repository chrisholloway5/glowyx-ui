import { Badge, LinkArea, LinkOverlay, SeededArt } from "glowyx-ui";

const projects = [
  { id: 4102, name: "Footbridge over the Alda", changed: "Changed on Monday", stage: "Draft" },
  { id: 4117, name: "Library, second floor", changed: "Changed in October", stage: "In review" },
  { id: 4120, name: "School yard", changed: "Changed in August", stage: "Approved" },
  { id: 4133, name: "Boat house", changed: "Changed in June", stage: "Approved" },
];

export default function SeededArtProjectCards() {
  return (
    <div className="@container w-full max-w-2xl">
      <ul className="grid @lg:grid-cols-2 gap-3">
        {projects.map((project) => (
          <LinkArea
            key={project.id}
            render={<li />}
            className="flex items-center gap-4 rounded-xl border border-border bg-card p-3 hover:bg-muted"
          >
            <SeededArt
              seed={project.id}
              variant="facets"
              tone="neutral"
              ratio="square"
              className="w-16 shrink-0 rounded-md"
            />
            <div className="min-w-0 flex-1">
              <LinkOverlay href={`#${project.id}`} className="font-medium text-sm">
                {project.name}
              </LinkOverlay>
              <p className="mb-1.5 text-muted-foreground text-xs">{project.changed}</p>
              <Badge variant="secondary">{project.stage}</Badge>
            </div>
          </LinkArea>
        ))}
      </ul>
    </div>
  );
}
