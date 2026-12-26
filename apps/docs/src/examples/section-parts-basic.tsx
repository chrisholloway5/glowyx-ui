import {
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionEyebrow,
  SectionHeader,
  SectionTitle,
} from "glowyx-ui";

export default function SectionPartsBasic() {
  return (
    <Section>
      <SectionHeader>
        <SectionEyebrow>Rotas</SectionEyebrow>
        <SectionTitle>Everybody knows by Thursday when they work next week</SectionTitle>
        <SectionDescription>
          Write the week once. Your team sees it on their phones, and asks for changes there too.
        </SectionDescription>
        <SectionActions>
          <a href="#start" className={buttonVariants()}>
            Start a rota
          </a>
          <a href="#example" className={buttonVariants({ variant: "outline" })}>
            See a finished week
          </a>
        </SectionActions>
      </SectionHeader>
    </Section>
  );
}
