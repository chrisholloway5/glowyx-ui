import type { Metadata } from "next";
import { Frame } from "@/components/frame";
import { NotFound } from "@/components/not-found";
import { text } from "@/components/not-found-page/not-found-page-data";
import { pages } from "@/content/site";

export const metadata: Metadata = { title: text.title };

export default function WrongAddress() {
  return (
    <Frame path={pages.home.href}>
      <NotFound spacing="sm" className="afloat" />
    </Frame>
  );
}
