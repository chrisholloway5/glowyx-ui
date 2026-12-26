import { AdjacencyMatrix } from "glowyx-ui";

const areas = ["Account", "Catalogue", "Checkout", "Content", "Reports"];

// Eighty parts that mostly use their own area, and a few that everything uses.
const parts = Array.from({ length: 80 }, (_, i) => ({
  id: `${areas[Math.floor(i / 16)]}-${(i % 16) + 1}`,
  group: areas[Math.floor(i / 16)],
}));

const uses = parts.flatMap(({ id, group }, i) =>
  parts.flatMap((other, j) => {
    const chance = (i * 37 + j * 59 + i * j * 13) % 100;
    const likely = other.group === group ? 38 : j % 16 === 0 ? 45 : 4;
    return i !== j && chance < likely
      ? [{ source: id, target: other.id, value: 1 + (chance % 9) }]
      : [];
  }),
);

export default function AdjacencyMatrixLarge() {
  return (
    <AdjacencyMatrix
      nodes={parts}
      links={uses}
      label="Which part uses which"
      locale="en-US"
      className="w-full"
    />
  );
}
