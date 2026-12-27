import { drawings } from "@/content/drawings";

export interface DrawingProps {
  /** Its name in content/drawings.tsx. */
  name: string;
  /** What it shows, for those who don't see it. */
  alt: string;
}

/** A line drawing of the handbook. Its words stand over it as text, so they are as large on a phone as on a wide screen. */
export function Drawing({ name, alt }: DrawingProps) {
  const draw = drawings[name];
  if (!draw) throw new Error(`content/drawings.tsx has no drawing "${name}"`);
  const { width, height, labels, lines } = draw();
  return (
    <div role="img" aria-label={alt} className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="drawing">
        {lines}
      </svg>
      {labels.map(({ x, y, text }) => (
        <span
          key={`${x} ${text}`}
          className="absolute -translate-1/2 whitespace-nowrap bg-background px-1 font-mono text-[clamp(0.6875rem,2.6vw,0.8125rem)] text-muted-foreground leading-none"
          style={{ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%` }}
        >
          <bdi>{text}</bdi>
        </span>
      ))}
    </div>
  );
}
