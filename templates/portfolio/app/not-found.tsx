import type { Metadata } from "next";
import { NotFound } from "@/components/not-found";
import { text } from "@/components/not-found-page/not-found-page-data";

export const metadata: Metadata = { title: text.title };

export default function WrongAddress() {
  // Without the glow behind the picture: this site has none.
  return <NotFound width="xl" className="[--glow-1:transparent]" />;
}
