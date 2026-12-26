import type { Metadata } from "next";
import { NotFound } from "@/components/not-found";
import { text } from "@/components/not-found-page/not-found-page-data";

export const metadata: Metadata = { title: text.title };

export default function WrongAddress() {
  return (
    <main id="main" className="flex-1">
      <NotFound />
    </main>
  );
}
