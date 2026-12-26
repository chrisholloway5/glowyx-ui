"use client";

import { type ReactNode, useLayoutEffect, useRef, useSyncExternalStore } from "react";

export interface ByAddressProps {
  /** The words after the "?" that show something else than the page begins with, such as "booking". */
  names: readonly string[];
  children: ReactNode;
}

const never = () => () => {};

/**
 * A page comes from the server as it is without anything after its address. Opened by the link of a booking, it
 * would show the empty form for a moment, as if that booking were lost. This keeps its place empty until the right
 * part is there, and for eight seconds at the most.
 */
export function ByAddress({ names, children }: ByAddressProps) {
  const room = useRef<HTMLDivElement>(null);
  const isFromServer = useSyncExternalStore(
    never,
    () => false,
    () => true,
  );
  useLayoutEffect(() => {
    if (!isFromServer) room.current?.style.removeProperty("visibility");
  }, [isFromServer]);
  const wait = `(function(room){
    var asked = new URLSearchParams(location.search);
    if (!${JSON.stringify(names)}.some(function(name){ return asked.has(name) })) return;
    room.style.visibility = "hidden";
    setTimeout(function(){ room.style.visibility = "" }, 8000);
  })(document.currentScript.parentElement)`;
  return (
    <div ref={room} suppressHydrationWarning>
      {isFromServer && (
        // biome-ignore lint/security/noDangerouslySetInnerHtml: our own lines, with names from our own code
        <script dangerouslySetInnerHTML={{ __html: wait }} />
      )}
      {children}
    </div>
  );
}
