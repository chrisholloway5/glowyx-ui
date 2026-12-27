import { type CSSProperties, Fragment } from "react";
import { FeaturesStrip } from "@/components/features-strip/features-strip";
import { Hero } from "@/components/hero";
import { Makers } from "@/components/makers";
import { PaintedName } from "@/components/painted-name";
import { ShopCampaign } from "@/components/shop-campaign/shop-campaign";
import { Wall } from "@/components/wall";
import { WallShelf } from "@/components/wall-shelf";
import { campaigns, fallback } from "@/content/campaigns";
import { articles } from "@/content/goods";
import { walls, wallWords } from "@/content/home";
import { pages, shelfPage, site } from "@/content/pages";
import { departments } from "@/content/shop";
import { articleOf, newSince, toShelf } from "@/lib/goods";
import { metadataOf } from "@/lib/metadata";

export const metadata = {
  ...metadataOf(pages.home),
  title: { absolute: `${site.name}: ${pages.home.title}` },
};

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturesStrip className="bg-card text-card-foreground" />
      {walls.map((row, at) => (
        <Fragment key={row[0]?.of}>
          {at === 2 && <ShopCampaign campaigns={campaigns} fallback={fallback} />}
          <div className="walls-row grid lg:auto-cols-fr lg:grid-flow-col">
            {row.map(({ of, goods }) => {
              const department = departments.find(({ id }) => id === of);
              const page = shelfPage(of);
              if (!department || !page) return null;
              return (
                <Wall key={of} of={of} className="@container min-w-0">
                  <WallShelf
                    products={goods.flatMap((slug) => articleOf(slug) ?? []).map(toShelf)}
                    newSince={newSince}
                    spacing="sm"
                    style={shelfHeight}
                    title={<PaintedName>{department.name}</PaintedName>}
                    description={department.text}
                    more={{
                      label: wallWords.all(
                        articles.filter(({ department }) => department === of).length,
                        department.name,
                      ),
                      href: page.href,
                    }}
                  />
                </Wall>
              );
            })}
          </div>
        </Fragment>
      ))}
      <Makers />
    </>
  );
}

const shelfHeight = { "--glowyx-goods-shelf-height": "clamp(12rem,24vw,19rem)" } as CSSProperties;
