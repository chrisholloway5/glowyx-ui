import { ArcDiagram } from "glowyx-ui";

const scenes = [
  ["Ada", "Bruno"],
  ["Ada", "Celia"],
  ["Ada", "The gardener"],
  ["Ada", "Hanna"],
  ["Bruno", "Celia"],
  ["Celia", "Dimitri"],
  ["Celia", "The gardener"],
  ["Dimitri", "Edda"],
  ["Edda", "Fritz"],
  ["Edda", "Hanna"],
  ["Fritz", "The gardener"],
  ["The gardener", "Hanna"],
] as const;

const people = ["Ada", "Bruno", "Celia", "Dimitri", "Edda", "Fritz", "The gardener", "Hanna"];

export default function ArcDiagramBasic() {
  return (
    <ArcDiagram
      nodes={people.map((id) => ({ id }))}
      links={scenes.map(([source, target]) => ({ source, target }))}
      label="Who meets whom in the story"
      indexLabel="Person"
      text={{ linked: "Meets", links: "Meetings" }}
      className="w-full"
    />
  );
}
