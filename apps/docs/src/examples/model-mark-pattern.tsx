import { ModelMark } from "glowyx-ui";

// All of them are NM, and one maker's models share a tone. The pattern tells them apart.
const models = ["Nova Mini", "Nova Medium", "Nova Max", "Nova Multi"];

export default function ModelMarkPattern() {
  return (
    <ul className="flex flex-wrap gap-6 text-sm">
      {models.map((name) => (
        <li key={name} className="flex w-20 flex-col items-center gap-2 text-center">
          <ModelMark name={name} tone="chart-1" size="lg" pattern />
          {name}
        </li>
      ))}
    </ul>
  );
}
