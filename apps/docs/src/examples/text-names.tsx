import { Text } from "glowyx-ui";

const people = [
  { name: "Mara Lindqvist", files: 12 },
  { name: "\u05e0\u05d5\u05e2\u05d4 \u05dc\u05d5\u05d9", files: 3 },
  { name: "\u0633\u0627\u0631\u0629 \u062d\u062f\u0627\u062f", files: 28 },
];

export default function TextNames() {
  return (
    <ul className="grid gap-2">
      {people.map(({ name, files }) => (
        <li key={name}>
          <Text render={<span />} weight="medium" isolate>
            {name}
          </Text>{" "}
          {files} files
        </li>
      ))}
    </ul>
  );
}
