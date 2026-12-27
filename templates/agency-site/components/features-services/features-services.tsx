import { cn } from "cn";
import {
  Badge,
  buttonVariants,
  formatMoney,
  Link,
  LinkArea,
  LinkOverlay,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import { type ReactNode, useId } from "react";
import {
  contact as ourContact,
  currency as ourCurrency,
  labels as ourLabels,
  locale as ourLocale,
  other as ourOther,
  services as ourServices,
  type Service,
  text,
} from "./features-services-data";

export interface FeaturesServicesProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** The button at the end of the title's line. */
  contact?: { label: string; href: string } | null;
  services?: readonly Service[];
  /** The line below the last row, for whoever found nothing. */
  other?: { text: string; label: string; href: string } | null;
  currency?: string;
  locale?: string;
  labels?: Partial<typeof ourLabels>;
}

/** What a business offers, a wide row each: the name in large letters, what it is, and what it costs. */
export function FeaturesServices({
  title = text.title,
  description = text.description,
  contact = ourContact,
  services = ourServices,
  other = ourOther,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  ...props
}: FeaturesServicesProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const base = useId();
  return (
    <Section {...props}>
      <SectionHeader
        layout="split"
        // On the columns of the rows below: the title over the names, the text over the texts, and the
        // button over the prices.
        className="@5xl/section:grid-cols-[calc(41.667%-1.167rem)_minmax(16rem,1fr)_auto] @5xl/section:gap-x-8"
      >
        <SectionTitle>{title}</SectionTitle>
        {description && (
          <SectionDescription className="@5xl/section:row-end-4!">{description}</SectionDescription>
        )}
        {contact && (
          <SectionActions className="@5xl/section:col-start-3! @5xl/section:row-start-2! @5xl/section:row-end-4! @5xl/section:mt-0!">
            <a
              href={contact.href}
              className={cn(
                buttonVariants({ size: "lg" }),
                // A long label takes two lines there, and leaves the text its room.
                "@5xl/section:wrap-anywhere @5xl/section:h-auto @5xl/section:max-w-full @5xl/section:min-h-(--glowyx-control-lg,--spacing(11)) @5xl/section:whitespace-normal @5xl/section:py-2 @5xl/section:text-center",
              )}
            >
              {contact.label}
            </a>
          </SectionActions>
        )}
      </SectionHeader>
      <ul
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without marks for none
        role="list"
        className="border-foreground border-t"
      >
        {services.map((service) => (
          <Row
            key={service.id}
            service={service}
            priceId={`${base}-${service.id}`}
            currency={currency}
            locale={locale}
            labels={labels}
          />
        ))}
      </ul>
      {other && (
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 border-border border-t pt-6 text-muted-foreground">
          <span className="min-w-0 text-pretty">{other.text}</span>
          <Link href={other.href} standalone className="font-medium">
            {other.label}
          </Link>
        </p>
      )}
    </Section>
  );
}

/**
 * A sum, with the words that a language puts around it in smaller letters. Written on the server: a Price
 * runs in the browser, and a server can't hand it a function such as `labels.from`.
 */
function Sum({
  sum,
  words = (text) => text,
}: {
  sum: string;
  words?: typeof ourLabels.from | undefined;
}) {
  const [before = "", after = ""] = words(sum).split(sum);
  const lesser = "font-normal text-muted-foreground text-sm";
  return (
    <span dir="auto" className="font-semibold text-base">
      {before && <span className={lesser}>{before}</span>}
      <span className="whitespace-nowrap" suppressHydrationWarning>
        {sum}
      </span>
      {after && <span className={lesser}>{after}</span>}
    </span>
  );
}

interface RowProps {
  service: Service;
  priceId: string;
  currency: string;
  locale: string;
  labels: typeof ourLabels;
}

/**
 * The name and the price share a line at every width, since these two are what people look for. On a wide
 * page the text stands between them.
 */
function Row({ service, priceId, currency, locale, labels }: RowProps) {
  const { id, name, text: words, includes = [], price, href } = service;
  const body = (
    <>
      <SectionItemTitle
        size="lg"
        // Where it would have less than nine rem, the price goes to a line of its own.
        className="grow basis-36 text-pretty font-semibold @5xl:col-span-5 @5xl:text-3xl/9"
      >
        {href ? (
          <LinkOverlay
            href={href}
            variant="quiet"
            tone="default"
            aria-describedby={price ? priceId : undefined}
          >
            {name}
          </LinkOverlay>
        ) : (
          name
        )}
      </SectionItemTitle>
      {(price || href) && (
        <p className="flex min-w-0 items-baseline gap-3 font-medium tabular-nums @5xl:justify-end @5xl:text-end @5xl:col-span-3 @5xl:col-start-10 @5xl:row-start-1 @5xl:leading-9">
          {price && (
            <span id={priceId} className="min-w-0">
              {typeof price === "string" ? (
                price
              ) : (
                <Sum
                  words={price.from ? labels.from : undefined}
                  sum={formatMoney(price.amount, { currency, locale, trimZeros: true })}
                />
              )}
            </span>
          )}
          {href && (
            <ArrowRightIcon
              aria-hidden="true"
              className="size-5 shrink-0 self-center text-primary transition-[translate] duration-150 group-hover/row:translate-x-1 motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover/row:-translate-x-1"
            />
          )}
        </p>
      )}
      {(words || includes.length > 0) && (
        <div className="min-w-0 basis-full @5xl:col-span-4 @5xl:col-start-6 @5xl:row-start-1 @5xl:pt-1">
          {words && <p className="max-w-[56ch] text-pretty text-muted-foreground">{words}</p>}
          {includes.length > 0 && (
            <ul
              // biome-ignore lint/a11y/noRedundantRoles: as said above
              role="list"
              className="flex min-w-0 flex-wrap gap-2 not-first:mt-4"
            >
              {includes.map((one) => (
                <li key={one} className="flex min-w-0">
                  <Badge
                    variant="outline"
                    className="wrap-anywhere h-auto max-w-full whitespace-normal"
                  >
                    {one}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
  const row = cn(
    "flex min-w-0 scroll-mt-[calc(max(0px,var(--glowyx-inset-top,0px)-var(--glowyx-kept-top,0px))+1rem)] flex-wrap items-start gap-x-6 gap-y-3 border-border py-7 not-first:border-t @5xl:grid @5xl:grid-cols-12 @5xl:gap-x-8 @5xl:py-10",
  );
  if (!href) {
    return (
      <li id={id} className={row}>
        {body}
      </li>
    );
  }
  return (
    <LinkArea
      render={<li id={id} />}
      className={cn(
        row,
        // The ground lights up a little beyond the words, so that they don't stick to its edge.
        "group/row before:pointer-events-none before:absolute before:-inset-x-4 before:inset-y-0 before:-z-1 before:bg-muted before:opacity-0 before:transition-opacity before:duration-150 hover:before:opacity-100 motion-reduce:before:transition-none",
      )}
    >
      {body}
    </LinkArea>
  );
}
