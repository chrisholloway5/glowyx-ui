import { BookingDesk } from "@/components/booking-desk";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.book);

export default function Book() {
  return <BookingDesk />;
}
