import { Tabs, TabsContent, TabsList, TabsTrigger } from "glowyx-ui";

const files = [
  { name: "greet.ts", code: 'export const greet = (name: string) => "Hello, " + name;' },
  { name: "greet.test.ts", code: 'expect(greet("Ada")).toBe("Hello, Ada");' },
  { name: "index.ts", code: 'export { greet } from "./greet";' },
];

export default function TabsEnclosed() {
  return (
    <Tabs defaultValue="greet.ts" className="w-full max-w-xl">
      <TabsList variant="enclosed" size="sm" aria-label="Files">
        {files.map(({ name }) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      {files.map(({ name, code }) => (
        <TabsContent key={name} value={name}>
          <pre className="whitespace-pre-wrap font-mono text-sm wrap-anywhere">{code}</pre>
        </TabsContent>
      ))}
    </Tabs>
  );
}
