"use client";

import { Lightbox, LightboxContent, type LightboxProps } from "glowyx-ui";
import { labels } from "@/content/words";

/** The pictures of a work, large and one after the other. Some of its words are functions, which a server can't hand over. */
export function LargePictures({ children, ...props }: LightboxProps) {
  return (
    <Lightbox {...props}>
      {children}
      <LightboxContent labels={labels.pictures} />
    </Lightbox>
  );
}
