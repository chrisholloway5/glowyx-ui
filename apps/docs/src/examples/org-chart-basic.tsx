"use client";

import { OrgChart, OrgChartNode } from "glowyx-ui";

// As a database has them: everybody names the one above.
const people = [
  { id: 1, name: "Ana Silva", role: "Managing director", lead: null },
  { id: 2, name: "Tom Baker", role: "Head of design", lead: 1 },
  { id: 3, name: "Mei Tanaka", role: "Head of engineering", lead: 1 },
  { id: 4, name: "Omar Haddad", role: "Head of sales", lead: 1 },
  { id: 5, name: "Lea Fischer", role: "Product designer", lead: 2 },
  { id: 6, name: "Noah Clarke", role: "Researcher", lead: 2 },
  { id: 7, name: "Ivy Chen", role: "Web", lead: 3 },
  { id: 8, name: "Sam Okafor", role: "Phones", lead: 3 },
  { id: 9, name: "Ruth Levy", role: "Servers", lead: 3 },
  { id: 10, name: "Ben Ito", role: "North", lead: 4 },
  { id: 11, name: "Carla Rossi", role: "South", lead: 4 },
];

export default function OrgChartBasic() {
  return (
    <OrgChart
      label="Company"
      nodes={people}
      getId={(person) => person.id}
      getParentId={(person) => person.lead}
      getLabel={(person) => person.name}
      defaultExpanded={["1", "3"]}
    >
      {(person) => <OrgChartNode description={person.role} />}
    </OrgChart>
  );
}
