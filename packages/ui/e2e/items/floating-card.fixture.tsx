import {
  Button,
  FloatingCard,
  FloatingCardActions,
  FloatingCardClose,
  FloatingCardDescription,
  FloatingCardMedia,
  FloatingCardTitle,
  useEdgeInset,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Bar() {
  const ref = useEdgeInset("bottom");
  return (
    <div
      ref={ref}
      data-testid="bar"
      style={{ position: "fixed", insetInline: 0, bottom: 0, height: 56, background: "gray" }}
    />
  );
}

const lines = Array.from({ length: 60 }, (_, i) => `Line ${i + 1} of the page`);

createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <input aria-label="Search" />
    {lines.map((line) => (
      <p key={line}>
        <a href="#top">{line}</a>
      </p>
    ))}
    <Bar />
    <FloatingCard defaultOpen>
      <FloatingCardMedia data-testid="media">
        <div style={{ background: "teal" }} />
      </FloatingCardMedia>
      <FloatingCardTitle>Routes are on the map</FloatingCardTitle>
      <FloatingCardDescription>
        Plan the day's deliveries and send each driver the way to go.
      </FloatingCardDescription>
      <FloatingCardActions>
        <Button size="sm">Plan a route</Button>
      </FloatingCardActions>
      <FloatingCardClose />
    </FloatingCard>
  </>,
);
