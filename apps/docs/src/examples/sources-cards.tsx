import { SourceItem, Sources, SourcesList, SourcesTrigger } from "glowyx-ui";

export default function SourcesCards() {
  return (
    <Sources variant="cards" defaultOpen className="w-full">
      <SourcesTrigger />
      <SourcesList>
        <SourceItem
          title="How bees find their way home"
          href="https://journal.example/bees"
          date="2026-03-12"
          quote="They learn the line of the horizon on their first flights, and compare it later."
        />
        <SourceItem
          title="Honey bee"
          href="https://encyclopedia.example/honey-bee"
          quote="A colony has between 20,000 and 80,000 workers in summer."
        />
        <SourceItem
          title="Keeping bees in a town: what neighbours ask"
          href="https://town.example/bees"
          date="2025-06-02"
        />
        <SourceItem title="The waggle dance" href="https://films.example/waggle" used={false} />
      </SourcesList>
    </Sources>
  );
}
