"use client";

import { type ComponentType, type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStill } from "./motion";

/** Long enough that a pointer on its way across the list starts nothing. */
const REST = 120;
/** What a scene is laid out in, in rem. The plate draws it smaller, as it does its picture. */
const WIDTH = 36;
/** A background has words of its own on it, which need more room. */
const FILLED = 40;

/** Which piece plays, and the plate of its picture. */
interface Playing {
  id: string;
  plate: HTMLElement;
}

/** The plate under the pointer or beside the link with the focus, if its piece moves by itself. */
function playingAt(target: EventTarget | null): Playing | undefined {
  const tile = (target as Element | null)?.closest<HTMLElement>("[data-piece]");
  const plate = tile?.querySelector<HTMLElement>("[data-plays]");
  const id = tile?.dataset.piece;
  return id && plate ? { id, plate } : undefined;
}

/** The piece itself over its picture, once its code is here. It is a picture still: the link says what it is. */
function Scene({ id, plate }: Playing) {
  const [scene, setScene] = useState<{ Piece: ComponentType; fills: boolean }>();
  useEffect(() => {
    let gone = false;
    import("../generated/plays")
      .then(async ({ scenes }) => {
        const own = scenes[id];
        const loaded = await own?.load();
        if (own && loaded && !gone) setScene({ Piece: loaded.default, fills: own.fills });
      })
      // The picture stays.
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [id]);
  if (!scene) return null;
  const { Piece, fills } = scene;
  const width = fills ? FILLED : WIDTH;
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  return createPortal(
    <div
      aria-hidden="true"
      inert
      data-scene={id}
      data-fills={fills ? "" : undefined}
      className="scene"
      style={{ width: `${width}rem`, scale: (plate.clientWidth + 1) / (width * rem) }}
    >
      <Piece />
    </div>,
    plate,
  );
}

/**
 * Lets the pieces of a list that move by themselves do so while the mouse rests on them, or their link
 * has the focus: what an effect does no picture can show. Nothing of them is fetched before that, and
 * nothing moves for whoever wants it still. A finger has the pictures, and the page behind them.
 */
export function PlayOnPoint({ children }: { children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState<Playing>();
  const still = useStill();

  useEffect(() => {
    const element = list.current;
    if (!element || still) return;
    let resting: ReturnType<typeof setTimeout>;
    let asked: string | undefined;
    const go = (next: Playing | undefined) => {
      if (next?.id === asked) return;
      asked = next?.id;
      clearTimeout(resting);
      setPlaying(undefined);
      if (next) resting = setTimeout(() => setPlaying(next), REST);
    };
    const onOver = (event: PointerEvent) => {
      if (event.pointerType === "mouse") go(playingAt(event.target));
    };
    const onFocus = ({ target }: FocusEvent) => {
      if ((target as Element).matches(":focus-visible")) go(playingAt(target));
    };
    const stop = () => go(undefined);
    element.addEventListener("pointerover", onOver);
    element.addEventListener("pointerleave", stop);
    element.addEventListener("focusin", onFocus);
    element.addEventListener("focusout", stop);
    return () => {
      stop();
      element.removeEventListener("pointerover", onOver);
      element.removeEventListener("pointerleave", stop);
      element.removeEventListener("focusin", onFocus);
      element.removeEventListener("focusout", stop);
    };
  }, [still]);

  return (
    <div ref={list} className="contents">
      {children}
      {playing ? <Scene key={playing.id} {...playing} /> : null}
    </div>
  );
}
