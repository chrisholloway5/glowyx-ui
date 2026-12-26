import { CtaBar } from "@/components/cta-bar/cta-bar";
import { FeaturesGrid } from "@/components/features-grid/features-grid";
import { FeaturesSplit } from "@/components/features-split/features-split";
import { PageIntroPlain } from "@/components/page-intro-plain/page-intro-plain";
import { featureContent } from "@/content/feature-pages";
import { type Feature, features } from "@/content/features";
import { freeEvents } from "@/content/prices";
import { featurePages, pages, places } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

type Params = { params: Promise<{ feature: Feature["id"] }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(features).map((feature) => ({ feature }));

export async function generateMetadata({ params }: Params) {
  return metadataOf(featurePages[(await params).feature]);
}

export default async function FeaturePage({ params }: Params) {
  const { feature } = await params;
  const { name, title, description } = features[feature];
  const { parts, small } = featureContent[feature];
  return (
    <>
      <PageIntroPlain
        trail={[{ label: "Home", href: pages.home.href }, { label: name }]}
        title={title}
        description={description}
        action={{ label: "Start a plan", href: places.start }}
      />
      {parts.map(({ link = null, ...part }, index) => (
        <FeaturesSplit
          key={part.title}
          {...part}
          side={index % 2 === 0 ? "end" : "start"}
          action={null}
          secondAction={link}
        />
      ))}
      <FeaturesGrid {...small} />
      <CtaBar
        title="See it with your own evening in it"
        description={`Free for ${freeEvents} events a year. You need an address, and no card.`}
        action={{ label: "Start a plan", href: places.start }}
        secondAction={{ label: "Compare the plans", href: pages.pricing.href }}
      />
    </>
  );
}
