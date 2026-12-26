import { cn } from "cn";
import {
  buttonVariants,
  formatDate,
  type InstantLike,
  MoneyProvider,
  Price,
  ProductCard,
  ProductCardBody,
  ProductCardFooter,
  ProductCardMedia,
  ProductCardTitle,
  productPrice,
  ScrollRow,
  ScrollRowItem,
  ScrollRowViewport,
  Section,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
  ShopPicture,
  type TimeZoneId,
  toWallTime,
} from "glowyx-ui";
import type { ReactNode } from "react";
import {
  type Campaign,
  campaigns as ourCampaigns,
  currency as ourCurrency,
  fallback as ourFallback,
  labels as ourLabels,
  locale as ourLocale,
  now as ourNow,
  path as ourPath,
  timeZone as ourTimeZone,
  text,
} from "./shop-campaign-data";

export interface ShopCampaignProps extends Omit<SectionProps, "title" | "children"> {
  /** The picture beside the words and some goods, the words on the picture, or two campaigns side by side. */
  look?: "beside" | "over" | "pair";
  /** The first that runs is drawn, and with `look="pair"` the first two. */
  campaigns?: readonly Campaign[];
  /** What stands there when none runs. `null` leaves the section out. */
  fallback?: Campaign | null;
  /** Above two campaigns. */
  title?: ReactNode;
  /** The moment by which it is decided what runs. Default: the clock of the server that draws it. */
  now?: InstantLike | undefined;
  /** Where the shop's days begin and end. */
  timeZone?: TimeZoneId;
  path?: string;
  currency?: string;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** Both days belong to it: a sale "until 31 January" is still on in the evening of that day. */
const runsOn = (day: string, { from, until }: Campaign) =>
  (!from || day >= from) && (!until || day <= until);

/** A season or a sale: a picture, a sentence, its terms and its last day, and some of the goods. */
export function ShopCampaign({
  look = "beside",
  campaigns = ourCampaigns,
  fallback = ourFallback,
  title = text.title,
  now = ourNow,
  timeZone = ourTimeZone,
  path = ourPath,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 2,
  ...props
}: ShopCampaignProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const today = toWallTime(now ?? Date.now(), timeZone).slice(0, 10);
  const running = campaigns.filter((one) => runsOn(today, one));
  const shown = running.length > 0 ? running : fallback ? [fallback] : [];
  const [first] = shown;
  if (!first) return null;
  const isPair = look === "pair" && shown.length > 1;

  const words = (one: Campaign) => {
    const { kicker, description, terms, action, until } = one;
    const lastDay = until && labels.lastDay(formatDate(until, { locale, dateStyle: "long" }));
    return (
      <>
        {(kicker || lastDay) && (
          <p className="m-0 flex flex-wrap gap-x-4 gap-y-1 font-medium text-sm">
            {kicker && <span className="min-w-0 text-primary">{kicker}</span>}
            {lastDay && <span className="min-w-0 text-muted-foreground">{lastDay}</span>}
          </p>
        )}
        {isPair ? (
          <SectionItemTitle size="lg" className="mt-3 text-balance">
            {one.title}
          </SectionItemTitle>
        ) : (
          <SectionTitle className="mt-3">{one.title}</SectionTitle>
        )}
        <p className="mt-4 mb-0 max-w-prose text-pretty text-muted-foreground">{description}</p>
        <a
          href={action.href}
          className={cn(
            buttonVariants({ size: "lg" }),
            "mt-6 h-auto min-h-11 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere px-[min(1.5rem,5cqw)] py-2 text-center @max-sm:w-full",
          )}
        >
          <span className="min-w-0">{action.label}</span>
        </a>
        {terms && <p className="mt-4 mb-0 max-w-prose text-muted-foreground text-sm">{terms}</p>}
      </>
    );
  };

  if (isPair) {
    return (
      <Section headingLevel={headingLevel} {...props}>
        <SectionTitle size="sm">{title}</SectionTitle>
        <ul className="m-0 mt-8 grid list-none grid-cols-1 gap-x-8 gap-y-14 p-0 @3xl:grid-cols-2">
          {shown.slice(0, 2).map((one, at) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: two may lead to one page, and nothing in them has a state.
            <li key={at} className="min-w-0">
              <div className="aspect-3/2 overflow-hidden rounded-xl bg-muted *:size-full *:object-cover">
                {one.picture}
              </div>
              <div className="mt-6">{words(one)}</div>
            </li>
          ))}
        </ul>
      </Section>
    );
  }

  if (look === "over") {
    return (
      <Section headingLevel={headingLevel} {...props}>
        <div className="relative isolate overflow-hidden rounded-xl bg-card text-card-foreground @3xl:grid @3xl:min-h-120 @3xl:items-center">
          <div className="aspect-square bg-muted *:size-full *:object-cover @3xl:absolute @3xl:inset-y-0 @3xl:end-0 @3xl:-z-20 @3xl:aspect-auto @3xl:w-3/5">
            {first.picture}
          </div>
          {/* The words stand on the plain ground, and the picture begins behind them: any photograph will do. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 hidden bg-[linear-gradient(to_right,var(--card)_48%,transparent_68%)] @3xl:block rtl:bg-[linear-gradient(to_left,var(--card)_48%,transparent_68%)]"
          />
          <div className="min-w-0 p-[min(1.5rem,6cqw)] @3xl:w-[46%] @3xl:p-12 @3xl:pe-0">
            {words(first)}
          </div>
        </div>
      </Section>
    );
  }

  const goods = first.products ?? [];
  const level = Math.min(headingLevel + 1, 6) as 3;
  return (
    <Section headingLevel={headingLevel} {...props}>
      <div className="grid grid-cols-1 overflow-hidden rounded-xl bg-card text-card-foreground @4xl:grid-cols-12">
        <div className="relative aspect-4/3 bg-muted @2xl:aspect-video @4xl:col-span-7 @4xl:aspect-auto">
          <div className="absolute inset-0 *:size-full *:object-cover">{first.picture}</div>
        </div>
        <div className="min-w-0 p-[min(1.5rem,6cqw)] @2xl:p-10 @4xl:col-span-5">
          {words(first)}
          {goods.length > 0 && (
            <MoneyProvider currency={currency} locale={locale}>
              <ScrollRow
                // The section around it is the landmark.
                role="group"
                label={labels.goods}
                previousLabel={labels.previous}
                nextLabel={labels.next}
                respondTo="container"
                itemWidth="max(7.5rem,calc((100% - 2rem)/3))"
                className="mt-8 border-border border-t pt-6"
              >
                <ScrollRowViewport>
                  {goods.map((product) => {
                    const [picture] = product.pictures;
                    const { value, was, from, isSoldOut } = productPrice(product);
                    return (
                      <ScrollRowItem key={product.id}>
                        <ProductCard size="sm">
                          <ProductCardBody>
                            <ProductCardTitle headingLevel={level} href={`${path}${product.slug}`}>
                              {product.name}
                            </ProductCardTitle>
                          </ProductCardBody>
                          <ProductCardFooter>
                            {isSoldOut ? (
                              <p className="m-0 text-muted-foreground text-sm">{labels.soldOut}</p>
                            ) : (
                              <Price
                                value={value}
                                was={was}
                                from={from}
                                size="sm"
                                labels={{ from: labels.from, now: labels.now, was: labels.was }}
                              />
                            )}
                          </ProductCardFooter>
                          <ProductCardMedia ratio={1} dimmed={isSoldOut}>
                            {picture && (
                              <ShopPicture
                                picture={picture}
                                alt=""
                                loading="lazy"
                                className="aspect-auto size-full"
                              />
                            )}
                          </ProductCardMedia>
                        </ProductCard>
                      </ScrollRowItem>
                    );
                  })}
                </ScrollRowViewport>
              </ScrollRow>
            </MoneyProvider>
          )}
        </div>
      </div>
    </Section>
  );
}
