"use client";

import { cn } from "cn";
import {
  type AddressSearch,
  addressField,
  Badge,
  Button,
  BuyBox,
  BuyBoxAction,
  BuyBoxDelivery,
  BuyBoxOptions,
  BuyBoxPrice,
  BuyBoxPromises,
  type BuyBoxProps,
  BuyBoxQuantity,
  BuyBoxRating,
  BuyBoxStock,
  buttonVariants,
  ImageGallery,
  type ImageGalleryItem,
  ImageGalleryStage,
  ImageGalleryThumbnails,
  InlineMessage,
  Link,
  PriceGroup,
  PriceLowest,
  PriceNote,
  PriceUnit,
  productPhotos,
  productPrice,
  SectionTitle,
  type ShopPhoto,
  ShopPicture,
  type ShopProduct,
  type ShopVariant,
  StickyBuyBar,
  useAddressState,
  useBuyBox,
  useSteadyPending,
  VariantOption,
} from "glowyx-ui";
import { type ReactNode, type RefObject, useMemo, useRef, useState } from "react";
import {
  address as ourAddress,
  currency as ourCurrency,
  delivery as ourDelivery,
  guide as ourGuide,
  labels as ourLabels,
  locale as ourLocale,
  most as ourMost,
  note as ourNote,
  now as ourNow,
  product as ourProduct,
  promises as ourPromises,
  successor as ourSuccessor,
  timeZone as ourTimeZone,
  type ProductPageSizes,
} from "./product-page-data";
import type { ProductPageGuide, ProductPageGuideProps } from "./product-page-sizes";

type Labels = typeof ourLabels;
/** Some of the words, also within a group of them. */
type OwnLabels = {
  [Name in keyof Labels]?: Labels[Name] extends string | ((...args: never) => string)
    ? Labels[Name]
    : Partial<Labels[Name]>;
};

/** The words given, over ours. A group of them may be given in part. */
const mergeLabels = (own: OwnLabels = {}): Labels =>
  Object.fromEntries(
    Object.entries(ourLabels).map(([name, ours]) => {
      const given = own[name as keyof Labels];
      if (typeof ours !== "object") return [name, given ?? ours];
      return [name, { ...ours, ...(given as object | undefined) }];
    }),
  ) as Labels;

/** From this number down it says how few are left. */
const FEW = 5;

export interface ProductPageBuyProps
  extends Pick<BuyBoxProps<ShopVariant>, "onAdd" | "onNotify" | "currency"> {
  product?: ShopProduct | undefined;
  /** Where the reviews are. `null` for stars that lead nowhere. */
  reviewsHref?: string | null | undefined;
  /** What the price holds, with a link to what comes on top. */
  note?: typeof ourNote | undefined;
  /** What the sizes measure. `null` leaves the guide out. */
  guide?: ProductPageSizes | null | undefined;
  delivery?: typeof ourDelivery | undefined;
  /** The time on your server, for the time that is left to order. */
  now?: typeof ourNow;
  timeZone?: string | undefined;
  promises?: typeof ourPromises | undefined;
  /** The options that stand in the address. */
  address?: readonly string[] | undefined;
  /** The query of the address as your server has it, so that its page shows the chosen colour. */
  search?: AddressSearch | undefined;
  /** The most of it in one order. */
  most?: number | undefined;
  /** What came after it, when it isn't sold any more. */
  successor?: typeof ourSuccessor | undefined;
  locale?: string | undefined;
  labels?: OwnLabels | undefined;
  children?: ReactNode | undefined;
}

/** "Colour" stands in an address as "colour". */
const nameOf = (option: string) =>
  option
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");

/** Those options as fields of an address. Each begins with the first value that can be bought. */
const fieldsFor = ({ options, variants }: ShopProduct, address: readonly string[]) =>
  Object.fromEntries(
    options.flatMap(({ name, values }) => {
      const all = values.map(({ value }) => value);
      if (!address.includes(name) || all.length < 2) return [];
      const inStock = (value: string) =>
        variants.some((one) => one.options[name] === value && one.available !== false);
      return [[nameOf(name), addressField.choice(all, all.find(inStock) ?? (all[0] as string))]];
    }),
  );

/** The same options as they stand in the address, to see whether it asks for one that there isn't. */
const textsFor = (address: readonly string[]) =>
  Object.fromEntries(address.map((name) => [nameOf(name), addressField.text()]));

/** Whether it was taken of something else than what is chosen. */
const isOfAnother = ({ shows = {} }: ShopPhoto, value: Readonly<Record<string, string>>) =>
  Object.entries(shows).some(([name, shown]) => value[name] && value[name] !== shown);

/** A photograph goes to the gallery as a file. What is drawn needs an address only to be told apart. */
const toItem = (photo: ShopPhoto, at: number, key: string): ImageGalleryItem =>
  photo.src
    ? { src: photo.src, alt: photo.alt }
    : { src: `#${key}-${at}`, alt: photo.alt, picture: <ShopPicture picture={photo} /> };

/** What a sample button does: it takes a moment, as a request would. */
const moment = () => new Promise<void>((resolve) => setTimeout(resolve, 600));

interface BarProps {
  /** The button on the page. The bar comes once that is out of sight. */
  target: RefObject<HTMLDivElement | null>;
  photo: ShopPhoto | undefined;
  labels: Labels;
}

/** The bar at the foot of a phone. It reads the same choice as the page, and so adds the same. */
function Bar({ target, photo, labels }: BarProps) {
  const { product, names } = useBuyBox();
  return (
    <StickyBuyBar
      target={target}
      label={labels.bar(product.name)}
      product={{
        name: product.name,
        detail: names.join(", "),
        image: photo && <ShopPicture picture={photo} alt="" />,
        price: <BuyBoxPrice size="sm" labels={labels.price} />,
      }}
      action={<BuyBoxAction buttonOnly labels={labels.action} />}
    />
  );
}

type GuideProps = Omit<ProductPageGuideProps, "open" | "onOpenChange" | "opener">;

/** The way to the table of sizes. Most people know their size, so the table comes with the first press. */
function Guide(props: GuideProps) {
  const { labels } = props;
  const [Table, setTable] = useState<typeof ProductPageGuide | null>(null);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"rest" | "loading" | "lost">("rest");
  const isSlow = useSteadyPending(state === "loading");
  const opener = useRef<HTMLButtonElement>(null);
  const press = async () => {
    if (Table) return setOpen(true);
    if (state === "loading") return;
    setState("loading");
    try {
      const loaded = await import("./product-page-sizes");
      setTable(() => loaded.ProductPageGuide);
      setState("rest");
      setOpen(true);
    } catch {
      // As without a network. The next press tries again.
      setState("lost");
    }
  };
  return (
    <>
      <Button
        ref={opener}
        variant="link"
        size="sm"
        className="h-6 px-0"
        aria-haspopup="dialog"
        aria-expanded={open}
        loading={isSlow}
        onClick={press}
      >
        {labels.guide}
      </Button>
      <InlineMessage tone="error" live="polite" className="basis-full">
        {state === "lost" ? labels.guideLost : null}
      </InlineMessage>
      {Table && <Table {...props} open={open} onOpenChange={setOpen} opener={opener} />}
    </>
  );
}

/** The pictures, and beside them all that it takes to buy. */
export function ProductPageBuy({
  product = ourProduct,
  reviewsHref = "#reviews",
  note = ourNote,
  guide = ourGuide,
  delivery = ourDelivery,
  now = ourNow,
  timeZone = ourTimeZone,
  promises = ourPromises,
  address = ourAddress,
  search,
  most = ourMost,
  successor = ourSuccessor,
  onAdd = moment,
  onNotify,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  children,
}: ProductPageBuyProps) {
  const labels = useMemo(() => mergeLabels(ownLabels), [ownLabels]);
  const { name, maker, options, variants, unit, rating } = product;
  const target = useRef<HTMLDivElement>(null);

  // A colour is part of the address, and a size is not: who sends a link sends the coat, not the fit.
  const fields = useMemo(() => fieldsFor(product, address), [product, address]);
  const [inAddress, setAddress] = useAddressState(fields, { initial: search });
  const texts = useMemo(() => textsFor(address), [address]);
  const [asked] = useAddressState(texts, { initial: search });
  const [chosenFor, setChosenFor] = useState<string>();
  const [others, setOthers] = useState<Record<string, string>>({});
  const value: Record<string, string> = { ...others };
  for (const option of options) {
    const chosen = inAddress[nameOf(option.name)];
    if (chosen) value[option.name] = chosen;
  }
  // Said until something is chosen: a page that quietly shows another colour sells the wrong one.
  const isOldLink =
    chosenFor !== product.id &&
    address.some((name) => {
      const text = asked[nameOf(name)];
      const values = options.find((option) => option.name === name)?.values ?? [];
      return text && !values.some((one) => one.value === text);
    });
  const choose = (next: Record<string, string>) => {
    setChosenFor(product.id);
    const isField = (option: string) => Object.hasOwn(fields, nameOf(option));
    const all = Object.entries(next);
    setAddress(
      Object.fromEntries(all.flatMap(([key, one]) => (isField(key) ? [[nameOf(key), one]] : []))),
    );
    setOthers(Object.fromEntries(all.filter(([key]) => !isField(key))));
  };

  const photos = productPhotos(product, value);
  const isOther = photos.some((photo) => isOfAnother(photo, value));
  const { was } = productPrice(product, value);
  const available = variants
    .filter(({ options: one, available }) => {
      const isIt = ([key, wanted]: [string, string]) =>
        key === guide?.option || one[key] === wanted;
      return available !== false && Object.entries(value).every(isIt);
    })
    .map(({ options: one }) => one[guide?.option ?? ""] ?? "");

  return (
    <BuyBox
      // The section round it is the region with the product's name.
      render={<div />}
      aria-label={undefined}
      className="gap-0"
      product={product}
      value={value}
      onValueChange={choose}
      max={most}
      onAdd={onAdd}
      onNotify={onNotify ?? (async () => ({ error: labels.box.sample }))}
      currency={currency}
      locale={locale}
      labels={labels.box}
    >
      {/* The name stands before the pictures at every width. A wide page only sets it beside them. */}
      <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 @2xl/section:grid-cols-2 @2xl/section:grid-rows-[auto_1fr] @4xl/section:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] @4xl/section:gap-x-14">
        <div className="flex min-w-0 flex-col items-start gap-2 @2xl/section:col-start-2">
          {maker && (
            <p className="m-0 max-w-full text-muted-foreground text-sm wrap-anywhere">{maker}</p>
          )}
          <SectionTitle size="sm" className="wrap-anywhere">
            {name}
          </SectionTitle>
          <BuyBoxRating
            size="sm"
            href={reviewsHref ?? undefined}
            aria-label={labels.rating(rating ?? 0, product.reviews)}
          />
          {!successor && (
            <PriceGroup layout="stacked" className="mt-1 max-w-full">
              <BuyBoxPrice labels={labels.price} />
              {unit && (
                <PriceUnit
                  {...{ currency, locale, labels: labels.price }}
                  value={unit.price}
                  unit={unit.unit}
                />
              )}
              {was && (
                <PriceLowest {...{ currency, locale }} value={was} label={labels.price.lowest} />
              )}
              {note && (
                <PriceNote className="wrap-anywhere">
                  {note.text} {note.link && <Link href={note.link.href}>{note.link.label}</Link>}
                </PriceNote>
              )}
            </PriceGroup>
          )}
        </div>
        <ImageGallery
          // It is as high as its picture, so that there is a way to go for it beside a longer column.
          className="@2xl/section:sticky @2xl/section:self-start @2xl/section:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] @2xl/section:col-start-1 @2xl/section:row-span-2 @2xl/section:row-start-1"
          items={photos.map((photo, i) =>
            toItem(photo, i, Object.values(photo.shows ?? {}).join()),
          )}
          label={labels.photos(name)}
          thumbnails="start"
          ratio={4 / 5}
          zoom="lightbox"
          labels={labels.gallery}
        >
          <ImageGalleryThumbnails />
          <ImageGalleryStage>
            {isOther && (
              <Badge variant="secondary" className="h-auto max-w-full shrink whitespace-normal">
                {labels.otherPhoto}
              </Badge>
            )}
          </ImageGalleryStage>
        </ImageGallery>
        <div className="flex min-w-0 flex-col gap-5 @2xl/section:col-start-2">
          {successor ? (
            <div className="flex flex-col items-start gap-3 rounded-lg bg-muted p-5">
              <p className="m-0 font-medium">{labels.gone}</p>
              <a
                href={successor.href}
                className={cn(
                  buttonVariants(),
                  "h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5",
                )}
              >
                <span className="min-w-0">{labels.next(successor.name)}</span>
              </a>
            </div>
          ) : (
            <>
              {isOldLink && <InlineMessage tone="info">{labels.oldLink}</InlineMessage>}
              <BuyBoxOptions
                labels={labels.options}
                stockText={({ stock = 0 }) =>
                  stock > 0 && stock <= FEW ? labels.options.few(stock) : undefined
                }
              >
                {options.map(({ name: option }) => (
                  <VariantOption
                    key={option}
                    name={option}
                    action={
                      guide?.option === option ? (
                        <Guide
                          {...{ guide, name, available, locale, labels }}
                          value={value[option]}
                          onChoose={(size) => choose({ ...value, [option]: size })}
                        />
                      ) : undefined
                    }
                  />
                ))}
              </BuyBoxOptions>
              <BuyBoxQuantity labels={labels.quantity}>
                <BuyBoxStock labels={labels.stock} lowAt={FEW} />
              </BuyBoxQuantity>
              <div ref={target}>
                <BuyBoxAction labels={labels.action} />
              </div>
              {delivery && (
                <BuyBoxDelivery {...delivery} {...{ now, timeZone }} labels={labels.estimate} />
              )}
            </>
          )}
          {promises.length > 0 && !successor && <BuyBoxPromises items={promises} />}
        </div>
      </div>
      {children}
      {!successor && (
        <Bar target={target} photo={isOther ? undefined : photos[0]} labels={labels} />
      )}
    </BuyBox>
  );
}
