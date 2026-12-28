import type { Metadata } from "next";
import { MissingPage } from "../site/missing-page";
import { SiteHeader } from "../site/site-header";

export const metadata: Metadata = {
  title: "Page not found",
  description: "There is no page at this address.",
};

/**
 * The page for any address that isn't there: the export's 404.html, which GitHub Pages serves. Next.js
 * puts it into the data of every page as well, so it is to stay small.
 */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <MissingPage />
    </>
  );
}
