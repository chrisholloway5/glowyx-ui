import { SourceItem, Sources, SourcesList, SourcesTrigger } from "glowyx-ui";

/** One more than fits in rows below each other, so all stand in one that scrolls. */
export const Tiles = () => (
  <Sources variant="cards" defaultOpen>
    <SourcesTrigger />
    <SourcesList>
      {["a", "b", "c", "d", "e", "f", "g", "h", "i"].map((site) => (
        <SourceItem
          key={site}
          title={`Page of ${site}`}
          href={`https://${site}.example/page`}
          target="_self"
          quote="Low water comes 50 minutes later each day."
        />
      ))}
    </SourcesList>
  </Sources>
);
