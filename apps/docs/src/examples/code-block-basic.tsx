import { CodeBlock } from "glowyx-ui";

const code = `import { Card } from "./card";

/** A bed of the garden, and what grows in it. */
export function Bed({ name, crops }: { name: string; crops: string[] }) {
  return (
    <Card title={name}>
      {crops.length === 0 ? "Nothing yet" : crops.join(", ")}
    </Card>
  );
}
`;

export default function CodeBlockBasic() {
  return <CodeBlock code={code} language="tsx" title="bed.tsx" className="w-full max-w-xl" />;
}
