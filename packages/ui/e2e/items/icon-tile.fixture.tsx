import { IconTile } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const variants = ["soft", "solid", "outline", "glow"] as const;
const tones = ["default", "brand", "info", "success", "warning", "error"] as const;
const sizes = ["sm", "md", "lg", "xl"] as const;

const icon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
  </svg>
);

export function EveryTone() {
  return (
    <div data-testid="tones" style={{ display: "flex", flexWrap: "wrap", gap: 8, width: 400 }}>
      {variants.map((variant) =>
        tones.map((tone) => (
          <IconTile key={variant + tone} variant={variant} tone={tone}>
            {icon}
          </IconTile>
        )),
      )}
    </div>
  );
}

export function EverySize() {
  return (
    <div>
      {sizes.map((size) => (
        <IconTile key={size} size={size} data-testid={size}>
          {icon}
        </IconTile>
      ))}
    </div>
  );
}

export function BesideAWord() {
  return (
    <div style={{ display: "flex", gap: 8, width: 120 }}>
      <IconTile data-testid="beside">{icon}</IconTile>
      <span>Donaudampfschifffahrtsgesellschaft</span>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <EveryTone />
      <EverySize />
      <BesideAWord />
    </div>,
  );
}
