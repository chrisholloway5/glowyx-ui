import type { Metadata } from "next";
import { NotFound } from "@/components/not-found";
import { text } from "@/components/not-found-page/not-found-page-data";
import { LampAbove } from "@/components/page-head";

export const metadata: Metadata = { title: text.title };

export default function WrongAddress() {
  return (
    <>
      <LampAbove />
      <NotFound spacing="sm" />
    </>
  );
}
