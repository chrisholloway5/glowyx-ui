import {
  Button,
  Link,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionTitle,
} from "glowyx-ui";

const tones = [
  ["default", "The page's own ground"],
  ["default", "A second one shares the space with the first"],
  ["muted", "A quiet band"],
  ["outlined", "Two hairlines"],
  ["inverse", "A dark band, in both modes"],
  ["primary", "The brand's colour"],
] as const;

export default function SectionPartsTones() {
  return (
    <div className="w-full">
      {tones.map(([tone, title]) => (
        <Section key={title} tone={tone} spacing="sm">
          <SectionHeader>
            <SectionTitle size="sm">{title}</SectionTitle>
            <SectionDescription>
              Buttons, links and fields take the colours that go with it, and so does{" "}
              <Link href="#tone">this link</Link>.
            </SectionDescription>
            <SectionActions>
              <Button>Start a rota</Button>
              <Button variant="outline">See a week</Button>
            </SectionActions>
          </SectionHeader>
        </Section>
      ))}
    </div>
  );
}
