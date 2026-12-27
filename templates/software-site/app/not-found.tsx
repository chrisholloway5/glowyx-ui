import type { Metadata } from "next";
import { NotFound } from "@/components/not-found";
import { text } from "@/components/not-found-page/not-found-page-data";

export const metadata: Metadata = { title: text.title };

/** A function of its own: Next.js hands `params` to a page, which have no place on an element. */
export default function WrongAddress() {
  return <NotFound />;
}
