"use client";

import { OrgChart, OrgChartNode } from "glowyx-ui";

const people = [
  { id: "grace", name: "Grace Adeyemi", role: "Head teacher", lead: null },
  { id: "hugo", name: "Hugo Martin", role: "Languages", lead: "grace" },
  { id: "elif", name: "Elif Yilmaz", role: "Sciences", lead: "grace" },
  { id: "jonas", name: "Jonas Berg", role: "French", lead: "hugo" },
  { id: "maya", name: "Maya Patel", role: "Spanish", lead: "hugo", also: "Elif Yilmaz" },
  { id: "open", name: "Physics teacher", role: "From September", lead: "elif", isOpen: true },
  { id: "olga", name: "Olga Novak", role: "Chemistry", lead: "elif" },
];

export default function OrgChartList() {
  return (
    <OrgChart
      label="School"
      layout="list"
      nodes={people}
      getParentId={(person) => person.lead}
      getLabel={(person) => person.name}
      defaultExpanded
      className="max-w-md"
    >
      {(person) => (
        <OrgChartNode
          href={person.isOpen ? "#jobs" : `#${person.id}`}
          description={person.role}
          note={person.also && `Also reports to ${person.also}`}
          vacant={person.isOpen}
        />
      )}
    </OrgChart>
  );
}
