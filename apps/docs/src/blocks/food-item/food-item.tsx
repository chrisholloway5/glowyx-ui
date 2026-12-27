import { cn } from "cn";
import {
  formatMoney,
  Link,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { ArrowLeftIcon } from "lucide-react";
import {
  type FoodDish,
  currency as ourCurrency,
  dish as ourDish,
  labels as ourLabels,
  locale as ourLocale,
  menu as ourMenu,
} from "./food-item-data";
import { FoodItemForm, type FoodItemFormOptions } from "./food-item-form";

export interface FoodItemProps
  extends Omit<SectionProps, "title" | "children">,
    FoodItemFormOptions {
  dish?: FoodDish;
  /** The way back to all dishes, or `null` for none. */
  menu?: { label: string; href: string } | null;
}

/** One dish on a page of its own: what it is, what is in it, and how somebody would like it. */
export function FoodItem({
  dish = ourDish,
  menu = ourMenu,
  value,
  onAdd,
  onRemove,
  closed,
  most,
  noteLength,
  phone,
  allergens,
  currency = ourCurrency,
  locale = ourLocale,
  labels,
  ...props
}: FoodItemProps) {
  const words = { ...ourLabels, ...labels };
  const price = formatMoney(dish.price, { currency, locale });
  const grows = dish.groups?.some(({ options }) => options.some(({ price = 0 }) => Number(price)));
  return (
    <Section {...props}>
      <div
        className={cn(
          "mx-auto grid w-full min-w-0 grid-cols-1 gap-6",
          dish.picture ? "max-w-5xl @4xl/section:grid-cols-2 @4xl/section:gap-12" : "max-w-xl",
        )}
      >
        {dish.picture && (
          // Beside the choices it stays in sight, as far as the window is high enough for it.
          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl *:size-full *:object-cover @4xl/section:sticky @4xl/section:top-[calc(var(--glowyx-inset-top,0px)+1.5rem)] @4xl/section:aspect-square [&_img]:size-full [&_img]:object-cover">
            {dish.picture}
          </div>
        )}
        <div className="grid min-w-0 grid-cols-1 content-start gap-6">
          <SectionHeader className="mb-0">
            {menu && (
              <Link
                href={menu.href}
                standalone
                className="inline-flex min-h-6 items-center gap-1.5 self-start text-sm"
              >
                <ArrowLeftIcon aria-hidden="true" className="size-4 shrink-0 rtl:-scale-x-100" />
                {menu.label}
              </Link>
            )}
            <SectionTitle>{dish.name}</SectionTitle>
            <SectionDescription>{dish.description}</SectionDescription>
            <p suppressHydrationWarning className="m-0 mt-1 font-medium text-lg tabular-nums">
              {grows ? words.from(price) : price}
            </p>
          </SectionHeader>
          <FoodItemForm
            dish={dish}
            value={value}
            onAdd={onAdd}
            onRemove={onRemove}
            closed={closed}
            most={most}
            noteLength={noteLength}
            phone={phone}
            allergens={allergens}
            currency={currency}
            locale={locale}
            labels={labels}
          />
        </div>
      </div>
    </Section>
  );
}
