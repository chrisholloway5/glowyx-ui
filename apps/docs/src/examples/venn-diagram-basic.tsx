import { VennDiagram } from "glowyx-ui";

export default function VennDiagramBasic() {
  return (
    <VennDiagram
      sets={[
        { id: "mail", label: "Mail", size: 1650 },
        { id: "calendar", label: "Calendar", size: 980 },
      ]}
      overlaps={[{ sets: ["mail", "calendar"], size: 610 }]}
      countHeader="Customers"
      label="Customers of two products"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
