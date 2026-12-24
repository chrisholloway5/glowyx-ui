import { Reactions } from "glowyx-ui";

export default function ReactionsSummary() {
  return (
    <Reactions
      variant="summary"
      label="Reactions to the photo"
      items={[
        { id: "love", count: 18, people: ["Mia Lindqvist", "Jonas Weber"] },
        { id: "wow", count: 9, people: ["Priya Nair"] },
        { id: "like", count: 5, mine: true },
        { id: "laugh", count: 1, people: ["Ben Okoro"] },
      ]}
    />
  );
}
