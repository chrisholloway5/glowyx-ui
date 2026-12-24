import { Link, NextLink, PreviousLink, PreviousNext, Stack } from "glowyx-ui";

export default function PreviousNextArticleEnd() {
  return (
    <Stack gap={6} className="w-full max-w-2xl" render={<footer />}>
      <Stack
        direction="row"
        wrap
        gap={4}
        rowGap={1}
        justify="between"
        className="text-muted-foreground text-sm"
      >
        <Link href="#edit" variant="quiet" tone="muted" standalone>
          Edit this page
        </Link>
        <p className="py-1">
          Last changed on <time dateTime="2026-11-03">3 November 2026</time>
        </p>
      </Stack>
      <PreviousNext size="sm" shortcuts>
        <PreviousLink href="#routes" title="Routes" section="Basics" />
        <NextLink
          href="#loading"
          title="Loading data before a page shows"
          section="Going further"
        />
      </PreviousNext>
    </Stack>
  );
}
