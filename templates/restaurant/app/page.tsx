import { cn } from "cn";
import {
  Backdrop,
  BackdropLayer,
  buttonVariants,
  Link,
  Section,
  SectionHeader,
  SectionTitle,
} from "glowyx-ui";
import { DishLine } from "@/components/dish-line";
import { EveningList } from "@/components/evening-list";
import { Lamp } from "@/components/lamp";
import { LeaderLine } from "@/components/leader-line";
import { OpenNow } from "@/components/opening";
import { Ornament } from "@/components/ornament";
import { RoomPicture } from "@/components/room-picture";
import { SupperCard } from "@/components/supper-card";
import { evenings } from "@/content/evenings";
import { dishes } from "@/content/house";
import { larder } from "@/content/larder";
import { pages, site } from "@/content/site";
import { home } from "@/content/words";
import { metadataOf } from "@/lib/metadata";
import { restaurantData } from "@/lib/restaurant-data";

export const metadata = {
  ...metadataOf(pages.home),
  title: { absolute: `${site.name}: ${pages.home.title}` },
};

export default function Home() {
  const few = home.few.dishes.flatMap((id) => dishes.find((dish) => dish.id === id) ?? []);
  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: search engines read it as it stands, and no text can end it.
        dangerouslySetInnerHTML={{ __html: restaurantData() }}
      />

      <Backdrop
        height="screen"
        className="-mt-20 flex flex-col items-center justify-start px-4 pt-16 pb-[42svh] text-center"
      >
        <BackdropLayer>
          <RoomPicture
            name="table"
            first
            behind
            className="absolute inset-0 size-full object-cover object-[52%_100%]"
          />
        </BackdropLayer>
        <Lamp />
        <h1 className="mt-6 max-w-4xl text-balance text-6xl leading-[0.95] md:text-8xl">
          {home.title}
        </h1>
        <p className="mt-6 max-w-md text-pretty text-base/7 md:text-lg/8">{home.text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={pages.book.href} className={buttonVariants({ size: "lg" })}>
            {home.book}
          </a>
          <a
            href={pages.menu.href}
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "dark:bg-background/40",
            )}
          >
            {home.card}
          </a>
        </div>
        {/* The wall is bright here, so the words bring some shade along. */}
        <OpenNow className="mt-6 rounded-3xl bg-background/70 px-4 py-1.5 text-center" />
      </Backdrop>

      <Section spacing="lg" separate width="md">
        <p className="mx-auto max-w-3xl text-balance text-center font-serif text-3xl/tight md:text-5xl/tight">
          {home.creed}
        </p>
      </Section>

      <Section spacing="sm" width="md">
        <SupperCard className="mx-auto">
          <SectionTitle className="text-center text-4xl md:text-5xl">{home.few.title}</SectionTitle>
          <Ornament className="mt-6 mb-10" />
          <ul className="mx-auto grid max-w-xl gap-7">
            {few.map((dish) => (
              <li key={dish.id}>
                <DishLine dish={dish} />
              </li>
            ))}
          </ul>
          <p className="mt-12 flex flex-wrap justify-center gap-x-8 gap-y-3">
            <Link href={pages.menu.href}>{home.few.all}</Link>
            <Link href={pages.order.href}>{home.few.home}</Link>
          </p>
        </SupperCard>
      </Section>

      <Section spacing="lg" width="xl">
        <RoomPicture name="laid" className="object-cover" />
        <div className="mx-auto mt-10 max-w-xl text-center">
          <SectionTitle className="text-4xl md:text-5xl">{home.table.title}</SectionTitle>
          <p className="mt-4 text-pretty text-muted-foreground">{home.table.text}</p>
          <a href={pages.book.href} className={cn(buttonVariants(), "mt-7")}>
            {home.table.action}
          </a>
        </div>
      </Section>

      <Section spacing="lg" width="sm">
        <SectionHeader align="center">
          <SectionTitle className="text-4xl md:text-5xl">{home.larder.title}</SectionTitle>
          <p className="mt-3 text-balance text-muted-foreground">{home.larder.text}</p>
        </SectionHeader>
        <ul className="grid gap-5">
          {larder.map(({ what, where, way }) => (
            <li key={what}>
              <LeaderLine
                name={<span className="font-serif text-2xl leading-tight">{what}</span>}
                end={way}
              />
              <p className="text-muted-foreground text-sm">{where}</p>
            </li>
          ))}
        </ul>
      </Section>

      {evenings.length > 0 && (
        <Section spacing="lg" width="lg">
          <Ornament className="mb-10" />
          <SectionHeader align="center">
            <SectionTitle className="text-4xl md:text-5xl">{home.evenings.title}</SectionTitle>
          </SectionHeader>
          <EveningList now={new Date().toISOString()} most={3} short />
          <p className="mt-10 text-center">
            <Link href={pages.evenings.href}>{home.evenings.all}</Link>
          </p>
        </Section>
      )}
    </>
  );
}
