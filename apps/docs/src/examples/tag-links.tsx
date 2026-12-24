import { hueFor, Tag, TagGroup } from "glowyx-ui";

const topics = ["Bread", "Soups", "Preserving", "Fermenting", "Pasta", "Knife skills"];

export default function TagLinks() {
  return (
    <TagGroup label="Recipes by topic">
      {topics.map((topic) => (
        // hueFor gives a word the same colour on every page.
        <Tag key={topic} href={`#${topic.toLowerCase().replace(" ", "-")}`} tone={hueFor(topic)}>
          {topic}
        </Tag>
      ))}
    </TagGroup>
  );
}
