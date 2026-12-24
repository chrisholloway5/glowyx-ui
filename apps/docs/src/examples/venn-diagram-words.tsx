import { VennDiagram } from "glowyx-ui";

export default function VennDiagramWords() {
  return (
    <VennDiagram
      sets={[
        { id: "designer", label: "Designers" },
        { id: "developer", label: "Developers" },
      ]}
      overlaps={[{ sets: ["designer", "developer"], label: "What both know" }]}
      proportional={false}
      items={{
        designer: ["Typography", "Research", "Drawing", "Colour"],
        "designer&developer": ["Layout", "Motion", "Prototypes"],
        developer: ["Databases", "Testing", "Security", "Networks"],
      }}
      itemsHeader="Skills"
      label="Skills of designers and developers"
      size="lg"
      className="w-full max-w-xl"
    />
  );
}
