import { Button, Spinner } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const looks = ["arc", "track", "double", "spokes", "comet"] as const;

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      {looks.map((look) => (
        <Spinner key={look} variant={look} size="lg" data-testid={look} />
      ))}
      <Spinner size="xl" className="size-5" data-testid="own-size" />
      <Spinner delay={60_000} data-testid="late" />
      <Button>
        <Spinner size="xs" decorative data-testid="in-button-arc" />
        <Spinner variant="double" size="md" decorative data-testid="in-button-double" />
        Saving
      </Button>
    </div>,
  );
}
