import { ByLetter } from "@/components/by-letter";
import { TillSteps } from "@/components/till-steps";
import { pages } from "@/content/pages";
import { checkoutWords } from "@/content/till-words";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.checkout);

export default function Checkout() {
  const { title, text } = checkoutWords.plain;
  return (
    <>
      <TillSteps />
      <ByLetter className="mx-auto hidden max-w-2xl px-4 py-16 noscript:block">
        <h1 className="mt-0 text-3xl">{title}</h1>
        <p>{text}</p>
      </ByLetter>
    </>
  );
}
