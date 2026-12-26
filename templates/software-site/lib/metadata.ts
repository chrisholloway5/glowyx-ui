import type { Metadata } from "next";
import { type Page, site } from "@/content/site";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The name of the picture for links to a page, which app/share/ draws: "features-board.png". */
export function pictureOf({ href }: Page): string {
  const parts = href.slice(base.length).split("/").filter(Boolean);
  return `${parts.join("-") || "home"}.png`;
}

/** What the head of a page says, for a search engine and for whoever is sent its address. */
export function metadataOf(page: Page): Metadata {
  const { title, description, href } = page;
  const images = [
    { url: `${base}/share/${pictureOf(page)}`, width: 1200, height: 630, alt: title },
  ];
  return {
    title,
    description,
    alternates: { canonical: href },
    openGraph: { type: "website", siteName: site.name, title, description, url: href, images },
    twitter: { card: "summary_large_image" },
  };
}
