import { ScrollRow, ScrollRowItem, ScrollRowViewport } from "glowyx-ui";

const pictures = [
  { name: "The bay at six in the morning", tone: "from-chart-2/30 to-chart-1/60", wide: true },
  { name: "Nets on the wall", tone: "from-chart-3/30 to-chart-2/60", wide: false },
  { name: "Two boats, one oar", tone: "from-chart-4/30 to-chart-3/60", wide: true },
  { name: "Gull with a sandwich", tone: "from-chart-5/30 to-chart-4/60", wide: false },
  { name: "Rain coming in", tone: "from-chart-1/30 to-chart-5/60", wide: true },
];

export default function ScrollRowBleed() {
  return (
    // Stands for the screen of a phone, with a margin of 1.25rem, which is 5.
    <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-background px-5 py-6">
      <h3 className="font-semibold text-xl">A week by the sea</h3>
      <p className="mt-1 mb-4 text-muted-foreground text-sm">Five pictures out of three hundred.</p>
      <ScrollRow label="Pictures" gap={3} bleed={5} fade={false} arrows="none">
        <ScrollRowViewport>
          {pictures.map(({ name, tone, wide }) => (
            <ScrollRowItem key={name}>
              {/* Stands for <img src="…" alt="…" className="h-44 rounded-lg" /> */}
              <div
                role="img"
                aria-label={name}
                className={`h-44 rounded-lg bg-linear-to-br ${tone} ${wide ? "w-60" : "w-34"}`}
              />
            </ScrollRowItem>
          ))}
        </ScrollRowViewport>
      </ScrollRow>
    </div>
  );
}
