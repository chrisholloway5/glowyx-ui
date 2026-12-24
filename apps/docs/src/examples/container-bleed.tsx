import { Container, ContainerBleed, Stack } from "glowyx-ui";

/** Stands for a photo: `<img src="…" alt="…" className="h-48 w-full object-cover" />`. */
function Picture() {
  return (
    <div
      role="img"
      aria-label="Terraced fields under a low sun"
      className="h-48 w-full bg-linear-to-b from-chart-1/30 to-chart-2/50"
    />
  );
}

export default function ContainerBleedExample() {
  return (
    <div className="w-full rounded-xl border border-border py-8">
      <Container size="sm" render={<Stack gap={6} render={<article />} />}>
        <h3 className="font-semibold text-2xl">Tea from the north side</h3>
        <p>
          The path to the upper fields starts behind the drying house. It is steep, and the pickers
          walk it twice a day with full baskets.
        </p>
        <ContainerBleed reach="screen">
          <Picture />
        </ContainerBleed>
        <p>
          The leaves up here grow slowly. They get four hours of sun, and the mist does the rest.
        </p>
        <ContainerBleed reach="screen" inset className="bg-muted py-6">
          <p className="font-medium text-lg">A basket holds two kilos. It takes a morning.</p>
        </ContainerBleed>
        <p>By noon the first trays are in the drying house, and the whole valley smells of hay.</p>
      </Container>
    </div>
  );
}
