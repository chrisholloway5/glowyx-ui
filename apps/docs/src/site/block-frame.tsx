"use client";

import { buttonVariants } from "glowyx-ui";
import { Maximize2 } from "lucide-react";
import dynamic from "next/dynamic";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { withBasePath } from "./base-path";
import { CopyInstall, PauseMotion } from "./block-tools";
import { useListQuery } from "./list-query";
import { SiteLink } from "./site-link";
import { SizedFrame } from "./sized-frame";
import { dressFrame } from "./theme/apply";

/** It brings a whole Select along, so it comes once the page is there. Its place is kept. */
const ThemeChoice = dynamic(() => import("./block-theme").then((file) => file.ThemeChoice), {
  ssr: false,
  loading: () => <span data-needs-script="" className="h-8 w-36 sm:w-48" />,
});

const NAMES = ["size"] as const;

/**
 * How high the section in a frame is, in its own pixels, once it has loaded. It only grows, so a
 * section that follows the height of its window stops at the first answer, and nothing below the
 * frame goes up and down with its edge.
 */
function useContentHeight() {
  const [height, setHeight] = useState<number>();
  const observer = useRef<ResizeObserver>(undefined);
  useEffect(() => () => observer.current?.disconnect(), []);
  const watch = useCallback((frame: HTMLIFrameElement) => {
    observer.current?.disconnect();
    const main = frame.contentDocument?.getElementById("content");
    if (!main) return;
    observer.current = new ResizeObserver(() => {
      const now = Math.ceil(main.getBoundingClientRect().height);
      setHeight((before = 0) => Math.max(before, now));
    });
    observer.current.observe(main);
  }, []);
  return [height, watch] as const;
}

/** A section in a frame of a width you choose: the page where it stands alone. */
export function BlockFrame({
  id,
  label,
  command,
  moves,
  themes,
  children,
}: {
  id: string;
  label: string;
  /** Brings the section into an app. */
  command: string;
  /** Whether something in it moves by itself. */
  moves: boolean;
  /** Whether there are themes to choose from. */
  themes: boolean;
  /** Its picture. */
  children?: ReactNode;
}) {
  const fullPage = `/blocks/${id}/`;
  const frame = useRef<HTMLIFrameElement>(null);
  const [{ values }, change] = useListQuery(NAMES);
  const [contentHeight, watchHeight] = useContentHeight();
  return (
    <SizedFrame
      frame={frame}
      src={withBasePath(fullPage)}
      label={label}
      size={values.size}
      onSize={(size) => change({ values: { size } })}
      contentHeight={contentHeight}
      onThere={(loaded) => {
        dressFrame(loaded);
        watchHeight(loaded);
      }}
      tools={
        <>
          {themes ? <ThemeChoice /> : null}
          {moves ? <PauseMotion /> : null}
          <CopyInstall command={command} />
          <SiteLink href={fullPage} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Maximize2 aria-hidden="true" />
            Open alone
          </SiteLink>
        </>
      }
    >
      {children}
    </SizedFrame>
  );
}
