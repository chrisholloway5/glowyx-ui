import { Basket } from "@/components/basket";
import { ByLetter } from "@/components/by-letter";
import { pages } from "@/content/pages";
import { basketWords } from "@/content/till-words";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.cart);

export default function Cart() {
  return (
    // Without scripts the title stays, and not the grey places of a list that never comes.
    <div className="noscript:[&_[data-slot=cart-body]]:hidden noscript:[&_[data-slot=cart-footer]]:hidden">
      <Basket />
      <div className="hidden px-4 pb-16 lg:px-8 noscript:block">
        <ByLetter className="mx-auto max-w-6xl">
          <p className="mt-0 max-w-prose">{basketWords.plain}</p>
        </ByLetter>
      </div>
    </div>
  );
}
