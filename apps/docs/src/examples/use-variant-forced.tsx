"use client";

import { Heading, Text, useVariant } from "glowyx-ui";

const headlines = ["Plan your week in a minute", "Never miss a delivery again"] as const;

/** `chosen` comes from your server, which keeps it in a cookie. */
function Hero({ chosen }: { chosen: string }) {
  const headline = useVariant("docs-headline", headlines, { forced: chosen });

  return (
    <div className="flex max-w-sm flex-col gap-2">
      <Heading level={3}>{headline}</Heading>
      <Text tone="muted">These words are in the page that the server sends.</Text>
    </div>
  );
}

export default function UseVariantForced() {
  return <Hero chosen="Never miss a delivery again" />;
}
