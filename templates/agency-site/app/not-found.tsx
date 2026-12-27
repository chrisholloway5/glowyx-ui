import type { Metadata } from "next";
import { Flight } from "@/components/flight";
import { NotFound } from "@/components/not-found";
import { text } from "@/components/not-found-page/not-found-page-data";
import { allPages, menu } from "@/content/site";

export const metadata: Metadata = { title: text.title };

export default function WrongAddress() {
  const linkOf = ({ title, href }: { title: string; href: string }) => ({ title, href });
  return (
    <>
      <NotFound
        width="lg"
        popular={menu().map(linkOf)}
        pages={allPages().map(linkOf)}
        className="[--glow-1:transparent]"
      />
      <Flight from="paper" to="ink" steps={5} />
    </>
  );
}
