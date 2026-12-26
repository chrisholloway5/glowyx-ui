"use client";

import { cn } from "cn";
import { Banner, BannerClose, BannerContent, type BannerProps, rememberedScript } from "glowyx-ui";
import { useSyncExternalStore } from "react";
import {
  type Announcement,
  labels as ourLabels,
  message as ourMessage,
} from "./announcement-line-data";

/**
 * Under this name the browser notes which message was closed. The script leaves it on `<html>` as
 * `data-remembered-announcement-line`, so whoever changes one changes the other.
 */
const key = "announcement-line";
const closedBefore = "[html[data-remembered-announcement-line=true]_&]:hidden";

export interface AnnouncementLineProps
  extends Pick<BannerProps, "tone" | "variant" | "id" | "className" | "style" | "ref"> {
  message?: Announcement | null;
  /** Whether people can close it. Without the button it is always there. */
  closable?: boolean;
  /** For a site whose policy lets no other script in. */
  nonce?: string;
  labels?: Partial<typeof ourLabels>;
}

const never = () => () => {};

/** One sentence and one link above the site's header. Whoever closes it doesn't see it again. */
export function AnnouncementLine({
  message = ourMessage,
  closable = true,
  tone = "brand",
  nonce,
  labels: ownLabels,
  className,
  ...props
}: AnnouncementLineProps) {
  const labels = { ...ourLabels, ...ownLabels };
  // True in the server's HTML and until React has taken it over. From then on the Banner knows.
  const fromServer = useSyncExternalStore(
    never,
    () => false,
    () => true,
  );
  if (!message) return null;
  const { id, text, short, link } = message;

  return (
    <Banner
      tone={tone}
      size="sm"
      align="center"
      label={labels.region}
      {...(closable && { rememberAs: key, version: id })}
      // So it is in the server's HTML, and the page doesn't move down when the script arrives.
      defaultOpen
      className={cn(closable && fromServer && closedBefore, "print:hidden", className)}
      {...props}
    >
      {closable && fromServer && (
        // Runs before the words below are painted, so that a bar that was closed never shows.
        <script
          nonce={nonce}
          suppressHydrationWarning
          // biome-ignore lint/security/noDangerouslySetInnerHtml: rememberedScript lets nothing of the id through that could end the element.
          dangerouslySetInnerHTML={{ __html: rememberedScript([{ key, version: id }]) }}
        />
      )}
      <BannerContent className="wrap-anywhere @max-[40rem]/banner:justify-start @max-[40rem]/banner:text-start">
        {short ? (
          <>
            <span className="@min-[40rem]/banner:hidden">{short}</span>
            <span className="@max-[40rem]/banner:hidden">{text}</span>
          </>
        ) : (
          text
        )}
        {link && (
          <>
            {" "}
            <a
              href={link.href}
              // The room above and below is for the finger, and moves nothing.
              className="rounded-xs py-2.5 font-semibold underline decoration-from-font underline-offset-4 hover:decoration-2 focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-current"
            >
              {link.label}
            </a>
          </>
        )}
      </BannerContent>
      {closable && (
        <BannerClose
          label={labels.close}
          // As high as the bar for the finger, with a ring that stays within it.
          className="before:absolute before:-inset-1 before:content-[''] noscript:hidden"
        />
      )}
    </Banner>
  );
}
