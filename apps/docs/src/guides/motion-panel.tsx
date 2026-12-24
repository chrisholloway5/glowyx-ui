import { Hero } from "../snippets/page-motion-hero";

/** The two files that Motion prints, at work. Its button is the one setting of this site. */
export function MotionPanel() {
  return (
    <div className="flex flex-col gap-3">
      <div id="motion-panel" className="overflow-hidden rounded-lg border border-border">
        {/* The printed code can't say this: without script its button would do nothing. */}
        <noscript>
          <style>{"#motion-panel button{display:none}"}</style>
        </noscript>
        <Hero />
      </div>
      <p className="hidden text-muted-foreground text-sm motion-reduce:block">
        Your system asks for less motion, so this stays still.
      </p>
    </div>
  );
}
