import { useEffect, useRef } from "react";

/**
 * A bar that goes while somebody looks at it, as a film's does after three seconds. In it is a thumb that
 * only shows under a pointer: nobody sees it in ordinary colours either, so forced colours don't lose it.
 */
export default function SoundGoing() {
  const bar = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!thumb.current || matchMedia("(forced-colors: active)").matches) return;
    // The check has taken its first picture, and takes the thumb away for the second.
    const watcher = new MutationObserver(() => {
      if (bar.current) bar.current.style.visibility = "hidden";
    });
    watcher.observe(thumb.current, { attributeFilter: ["data-hide"] });
    return () => watcher.disconnect();
  }, []);
  return (
    <div className="h-20 w-72 border">
      <div ref={bar} className="flex h-12 items-center gap-4 bg-foreground px-4 text-background">
        <span
          ref={thumb}
          className="relative size-6 before:absolute before:inset-0 before:scale-0 before:rounded-full before:bg-primary group-hover:before:scale-100"
        />
        <span>1:23</span>
      </div>
    </div>
  );
}
