"use client";

import { cn } from "cn";
import { buttonVariants, IconButton, useEdgeInset, useMediaQuery } from "glowyx-ui";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { pages, site } from "@/content/pages";
import { tillWords } from "@/content/till-words";
import { money } from "@/content/words";
import { useTill } from "./till";

const words = tillWords.slip;

/** Where the sums stand on the page itself, or nothing is bought any more. */
const without = [pages.cart, pages.orders, pages.terms, pages.privacy];

/**
 * The slip in the corner. From the first thing on it says what it will come to in the end, with the parcel and the tax of
 * the country, and when it is at the door: so nobody has to go to the till to find out. On a small screen it would stand
 * in the way, and the button in the header has the number.
 */
export function TillSlip() {
  const { known, count, country, sums, arrival, failed, setOpen } = useTill();
  const [wanted, setWanted] = useState<"open" | "folded">();
  const path = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${usePathname()}`;
  const isWide = useMediaQuery("(min-width: 64rem)");
  // It stands beside the page there. Where it stands on it, it begins as one line.
  const isBeside = useMediaQuery("(min-width: 110rem)");
  const isFolded = wanted ? wanted === "folded" : !isBeside;
  const isThere =
    known && count > 0 && isWide && !without.some(({ href }) => path.startsWith(href));
  // What takes the focus below it scrolls up until it can be seen.
  const slip = useEdgeInset("bottom", { active: isThere });
  if (!isThere) return null;

  const { currency } = country;
  const total = money(sums.total, currency);
  const toTill = (
    <a href={pages.checkout.href} className={buttonVariants({ size: "sm" })}>
      {words.pay}
    </a>
  );
  const sum = (
    <p className="m-0 flex grow justify-between gap-x-3 font-bold text-base tabular-nums">
      <span>{words.total}</span>
      <span>{total}</span>
    </p>
  );
  return (
    <aside
      ref={slip}
      aria-label={words.title}
      className="slip fixed end-6 bottom-0 z-30 max-w-[calc(100vw-3rem)] drop-shadow-lg print:hidden"
    >
      <div
        className={cn(
          "slip-edge relative flex bg-(--slip) px-5 pt-4 text-(--on-slip) text-sm forced-colors:border",
          isFolded
            ? "flex-wrap items-center gap-x-4 gap-y-2 pe-14 pb-3"
            : "w-68 flex-col gap-1 pb-4",
        )}
      >
        {/* One button for both, so that the focus stays on it. */}
        <IconButton
          size="sm"
          variant="ghost"
          aria-expanded={!isFolded}
          label={isFolded ? words.unfold : words.fold}
          className="absolute end-3 top-4 text-(--on-slip)"
          onClick={() => setWanted(isFolded ? "open" : "folded")}
        >
          {isFolded ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </IconButton>
        {isFolded ? (
          <>
            {sum}
            {toTill}
          </>
        ) : (
          <>
            <p className="m-0 pe-10 font-bold font-sign text-base/8">{site.name}</p>
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums *:m-0">
              <dt>{words.goods(count)}</dt>
              <dd className="text-end">{money(sums.goods, currency)}</dd>
              {sums.savings.map(({ code, saving }) => (
                <Pair
                  key={code}
                  term={tillWords.code(code)}
                  value={Number(saving) > 0 ? `−${money(saving, currency)}` : ""}
                />
              ))}
              <Pair
                term={words.parcel}
                value={
                  Number(sums.delivery) > 0 ? money(sums.delivery ?? "0", currency) : words.free
                }
              />
            </dl>
            <div className="border-(--on-slip)/40 border-t border-dashed pt-2">{sum}</div>
            <p className="m-0 text-xs">
              {words.tax(sums.tax, currency)}
              {arrival && (
                <>
                  <br />
                  {words.arrives(arrival.first, arrival.last)}
                </>
              )}
              {sums.untilFree && (
                <>
                  <br />
                  {words.missing(sums.untilFree, currency)}
                </>
              )}
            </p>
            {failed && <p className="m-0 text-xs">{words.old}</p>}
            <div className="mt-2 flex items-center justify-between gap-2">
              <button
                type="button"
                className="cursor-pointer rounded-sm font-medium underline underline-offset-4 outline-offset-2"
                onClick={() => setOpen(true)}
              >
                {words.look}
              </button>
              {toTill}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

const Pair = ({ term, value }: { term: string; value: string }) => (
  <>
    <dt>{term}</dt>
    <dd className="text-end">{value}</dd>
  </>
);
