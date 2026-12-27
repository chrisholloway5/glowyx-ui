import {
  Section,
  SectionDescription,
  SectionEyebrow,
  SectionHeader,
  SectionTitle,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sectionParts from "../content/items/section-parts.ts";

export default function SectionPartsVariant({
  tone,
  align,
  spacing,
}: CombinationOf<typeof sectionParts>) {
  return (
    <div className="w-72 max-w-full overflow-hidden rounded-lg">
      <Section tone={tone} spacing={spacing} headingLevel={3}>
        <SectionHeader align={align}>
          <SectionEyebrow>Rotas</SectionEyebrow>
          <SectionTitle size="sm">Plan the week</SectionTitle>
          <SectionDescription>Write it once.</SectionDescription>
        </SectionHeader>
      </Section>
    </div>
  );
}
