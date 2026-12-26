import { CheckboxTree } from "glowyx-ui";

const levels = ["Read", "Write", "Delete", "Approve"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
const areas = Array.from({ length: 6 }, (_, area) => ({
  value: `area-${area}`,
  label: `Area ${area + 1}`,
  children: Array.from({ length: 5 }, (_, part) => ({
    value: `part-${area}-${part}`,
    label: `Part ${area + 1}.${part + 1}`,
  })),
}));

export function Areas() {
  return (
    <form style={{ padding: 16 }}>
      <CheckboxTree
        aria-label="Grid"
        options={areas}
        levels={levels}
        requires={{ write: "read" }}
      />
      <CheckboxTree aria-label="List" options={areas.slice(0, 2)} />
    </form>
  );
}
