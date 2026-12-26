import {
  buttonVariants,
  Section,
  SectionActions,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  SectionTitle,
  Text,
} from "glowyx-ui";

const items = [
  { name: "Shifts", text: "Copy last week, then change what is different." },
  { name: "Swaps", text: "Two people agree, and you say yes or no." },
  { name: "Hours", text: "Add up by themselves, breaks taken off." },
];

const Items = () => (
  <ul className="grid list-none gap-8 p-0 @2xl:grid-cols-3">
    {items.map(({ name, text }) => (
      <li key={name} className="border-border border-t pt-4">
        <SectionItemTitle>{name}</SectionItemTitle>
        <Text tone="muted" className="mt-1">
          {text}
        </Text>
      </li>
    ))}
  </ul>
);

export default function SectionPartsHeaders() {
  return (
    <div className="w-full">
      <Section>
        <SectionHeader align="center">
          <SectionTitle>In the middle, for a section that opens something new</SectionTitle>
          <SectionDescription>Three things take most of the work out of a rota.</SectionDescription>
        </SectionHeader>
        <Items />
      </Section>
      <Section>
        <SectionHeader layout="split">
          <SectionTitle>On two sides, for a longer text beside the title</SectionTitle>
          <SectionDescription>
            The title stays short, and the text explains it without pushing the rest down.
          </SectionDescription>
        </SectionHeader>
        <Items />
      </Section>
      <Section>
        <SectionHeader layout="split">
          <SectionTitle size="sm">A quiet title with a link</SectionTitle>
          <SectionActions>
            <a href="#all" className={buttonVariants({ variant: "outline", size: "sm" })}>
              All features
            </a>
          </SectionActions>
        </SectionHeader>
        <Items />
      </Section>
    </div>
  );
}
