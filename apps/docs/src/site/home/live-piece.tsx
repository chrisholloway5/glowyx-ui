"use client";

import { useInView } from "glowyx-ui";
import { type ComponentType, type ReactNode, useEffect, useState } from "react";
import { useStill } from "../motion";
import { useWidth } from "../use-width";

/** The size at which a live piece is laid out. The plate then draws it larger or smaller, as a picture. */
const WIDTH = 320;
const HEIGHT = 200;

const pieces = {
  chart: () => import("./live-chart").then((file) => file.LiveChart),
  light: () => import("./live-light").then((file) => file.LiveLight),
};

/**
 * The picture of a piece, and the piece itself over it once it comes near the window: with its code
 * fetched only then. It is a picture still, for the link around it says what it is.
 */
export function LivePiece({ runs, children }: { runs: keyof typeof pieces; children: ReactNode }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const near = useInView(box, { rootMargin: "200px 0px" });
  const still = useStill();
  const [Piece, setPiece] = useState<ComponentType<{ still: boolean }>>();

  useEffect(() => {
    if (!near || Piece) return;
    let gone = false;
    pieces[runs]().then(
      (loaded) => {
        if (!gone) setPiece(() => loaded);
      },
      // The picture stays.
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [near, runs, Piece]);

  return (
    <div ref={box} className="relative overflow-hidden">
      {children}
      {Piece && width ? (
        <div
          aria-hidden="true"
          inert
          data-live-piece={runs}
          className="absolute start-0 top-0 origin-top-left bg-background"
          style={{ width: WIDTH, height: HEIGHT, transform: `scale(${width / WIDTH})` }}
        >
          <Piece still={still || !near} />
        </div>
      ) : null}
    </div>
  );
}
