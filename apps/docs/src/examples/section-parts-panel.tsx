import {
  Button,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionPanel,
  SectionTitle,
} from "glowyx-ui";

export default function SectionPartsPanel() {
  return (
    <Section>
      <SectionPanel tone="primary" size="lg" bleed>
        <SectionHeader align="center">
          <SectionTitle>Plan next week before lunch</SectionTitle>
          <SectionDescription>
            Bring your team's names. The first rota takes about ten minutes.
          </SectionDescription>
          <SectionActions stretch>
            <Button size="lg">Start a rota</Button>
            <Button size="lg" variant="outline">
              See a finished week
            </Button>
          </SectionActions>
        </SectionHeader>
      </SectionPanel>
    </Section>
  );
}
