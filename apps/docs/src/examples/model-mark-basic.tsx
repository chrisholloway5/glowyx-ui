import { ModelMark } from "glowyx-ui";

const models = ["Nova 3", "Atlas", "Harbour", "Tern Mini", "Pebble"];

export default function ModelMarkBasic() {
  return (
    <ul className="flex flex-col gap-3 text-sm">
      {models.map((name) => (
        <li key={name} className="flex items-center gap-3">
          <ModelMark name={name} tone="auto" />
          {name}
        </li>
      ))}
    </ul>
  );
}
