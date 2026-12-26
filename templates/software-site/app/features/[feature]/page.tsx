import { Container, Heading } from "glowyx-ui";
import { CtaCentered } from "@/components/cta-centered/cta-centered";
import { type Feature, features } from "@/content/features";
import { featurePages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

type Params = { params: Promise<{ feature: Feature["id"] }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(features).map((feature) => ({ feature }));

export async function generateMetadata({ params }: Params) {
  return metadataOf(featurePages[(await params).feature]);
}

export default async function FeaturePage({ params }: Params) {
  const { title, description } = features[(await params).feature];
  return (
    <>
      <Container className="grid gap-4 py-24">
        <Heading level={1}>{title}</Heading>
        <p className="text-lg text-muted-foreground">{description}</p>
      </Container>
      <CtaCentered />
    </>
  );
}
