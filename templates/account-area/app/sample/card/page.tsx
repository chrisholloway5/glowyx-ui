import type { Metadata } from "next";
import { CardPage } from "@/stand-in/card-page";

export const metadata: Metadata = {
  title: "The page of the payment service",
  description: "Stands in for the page on which a payment service takes the number of a card.",
  robots: { index: false },
};

/** Your payment service has this page. Delete it with the folder stand-in. */
export default function SampleCardPage() {
  return <CardPage />;
}
