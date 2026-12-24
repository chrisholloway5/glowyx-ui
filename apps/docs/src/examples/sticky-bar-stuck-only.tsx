import { Button, StickyBar } from "glowyx-ui";

const lines = [
  "The ferry leaves at ten past seven. If you miss it, there is a second one at nine, and a cafe by the pier that opens for exactly those who missed the first.",
  "On the island, walk against the clock. The wind comes from the west, and this way you have it in your back on the long stretch over the dunes.",
  "There is one tap for water, behind the church. It looks broken. Turn it further than you think you should.",
  "The lighthouse can be climbed on Sundays. A hundred and twelve steps, a low door, and then all of the coast at once.",
];

export default function StickyBarStuckOnly() {
  return (
    // Stands for the page. In an app, leave this frame out.
    <section
      aria-label="Article"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, and at first no button is in sight.
      tabIndex={0}
      className="h-80 w-full max-w-md overflow-y-auto rounded-xl border border-border bg-background focus-visible:outline-3 focus-visible:outline-ring"
    >
      <div className="px-5 pt-6">
        <h3 className="font-semibold text-2xl">A day on the island</h3>
        <p className="mt-1 text-muted-foreground text-sm">Four minutes to read</p>
      </div>
      {/* Its place is below the title. It shows once that has gone. */}
      <StickyBar
        stuckOnly
        variant="floating"
        className="mx-3 flex w-auto items-center justify-between gap-3 py-1.5 ps-4 pe-1.5"
      >
        <span className="min-w-0 truncate font-medium text-sm">A day on the island</span>
        <Button size="sm" variant="secondary">
          Save
        </Button>
      </StickyBar>
      <div className="space-y-4 p-5 text-sm leading-6">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </section>
  );
}
