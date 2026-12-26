import { Heading } from "glowyx-ui";
import type { Metadata } from "next";
import { CtaCentered } from "@/components/cta-centered/cta-centered";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata: Metadata = {
  ...metadataOf(pages.home),
  title: { absolute: site.name },
};

export default function Home() {
  return (
    <>
      <Heading level={1} className="px-4 pt-16 text-center">
        {pages.home.title}
      </Heading>
      <CtaCentered />
    </>
  );
}
