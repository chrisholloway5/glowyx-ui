/** Only the opacity of the second shadow moves. A browser would draw a moving shadow anew for each picture. */
export default function EffectShadowsHover() {
  return (
    <a
      href="#effect-shadows-hover"
      id="effect-shadows-hover"
      className="group relative block w-full max-w-xs rounded-xl border border-border bg-card p-6 text-card-foreground shadow-soft-2 focus-visible:outline-hidden transition-transform duration-300 focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:-translate-y-1"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-xl opacity-0 shadow-soft-5 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
      <span className="block font-medium">Tide tables</span>
      <span className="mt-1 block text-muted-foreground text-sm">
        High water for forty harbours, a year ahead.
      </span>
    </a>
  );
}
