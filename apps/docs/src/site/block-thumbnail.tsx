"use client";

import { cn } from "cn";
import { type ReactNode, useRef, useState } from "react";
import { withBasePath } from "./base-path";
import { LiveCards, LiveContext, useLive } from "./block-live";
import { type Screen, screens } from "./block-screens";
import { dressFrame } from "./theme/apply";
import { useWidth } from "./use-width";

/** Holds the templates in it to a number of live ones of their own. Without it a page has up to six. */
export function LiveFrames({ most, children }: { most: number; children: ReactNode }) {
  const [cards] = useState(() => new LiveCards(most));
  return <LiveContext value={cards}>{children}</LiveContext>;
}

// Physical sides: left-0. The template shrinks towards its top left corner, whichever way the page reads.

/** The template itself, drawn as small as its box. */
function LiveFrame({ id, screen, onLoad }: { id: string; screen: Screen; onLoad: () => void }) {
  const [box, room] = useWidth<HTMLDivElement>();
  const [loaded, setLoaded] = useState(false);
  const { width, height } = screens[screen];
  return (
    <div ref={box} className="absolute inset-0">
      <iframe
        src={withBasePath(`/blocks/${id}/`)}
        title="Preview"
        tabIndex={-1}
        onLoad={({ currentTarget }) => {
          dressFrame(currentTarget);
          setLoaded(true);
          onLoad();
        }}
        className={cn(
          "absolute top-0 left-0 max-w-none origin-top-left motion-safe:transition-opacity motion-safe:duration-300",
          !(loaded && room) && "opacity-0",
        )}
        style={{ width, height, transform: `scale(${(room ?? width) / width})` }}
      />
    </div>
  );
}

/** The shape of each screen. "auto" is a phone in a narrow window and a desktop in a wide one. */
const shape = {
  desktop: "aspect-1280/800 rounded-lg",
  tablet: "aspect-768/1024 rounded-lg",
  phone: "aspect-360/740 rounded-xl",
  auto: "aspect-1280/800 rounded-lg max-md:aspect-360/740 max-md:rounded-xl",
};

/**
 * A template on a small screen: its picture, and over that the template itself while its card is one
 * of those nearest to the middle of the window (site/block-live.ts). It stands beside the template's
 * name, so it says nothing of its own, and neither Tab nor a screen reader goes into it.
 */
export function BlockThumbnail({
  id,
  screen = "auto",
  still = false,
  className,
  children,
}: {
  id: string;
  screen?: Screen | "auto";
  /** Always the picture alone. */
  still?: boolean;
  className?: string;
  /** Its picture. */
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={box}
      aria-hidden="true"
      inert
      data-template-screen=""
      className={cn(
        "relative w-full overflow-hidden border border-border bg-muted print:break-inside-avoid",
        shape[screen],
        className,
      )}
    >
      {children}
      {still ? null : (
        <WhileNear card={box} id={id} screen={screen === "auto" ? "desktop" : screen} />
      )}
    </div>
  );
}

function WhileNear({
  card,
  ...frame
}: {
  card: React.RefObject<HTMLDivElement | null>;
  id: string;
  screen: Screen;
}) {
  const [live, loaded] = useLive(card);
  return live ? <LiveFrame {...frame} onLoad={loaded} /> : null;
}
