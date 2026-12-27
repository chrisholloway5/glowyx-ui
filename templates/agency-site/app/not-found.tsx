import type { Metadata } from "next";
import { NotFound } from "@/components/not-found";
import { text } from "@/components/not-found-page/not-found-page-data";
import { allPages, menu } from "@/content/site";

export const metadata: Metadata = { title: text.title };

export default function WrongAddress() {
  const linkOf = ({ title, href }: { title: string; href: string }) => ({ title, href });
  return <NotFound width="xl" popular={menu().map(linkOf)} pages={allPages().map(linkOf)} />;
}
